"""
Shared helpers for the se-workshop-fme setup, check, solve and cleanup scripts.

Setup copies this file to /opt/harness/fme/. Challenge scripts load it with:

    sys.path.insert(0, "/opt/harness/fme")
    import fme_checks as fme

Checks validate outcomes (a flag definition evaluates as expected on the live app, a metric or
experiment exists, the release gate pipeline killed a bad release), never brittle formatting,
so students who use Harness AI, the visual UI, or the backup YAML all pass cleanly.
"""

import datetime
import json
import os
import subprocess
import sys
import time
import urllib.request

import jinja2
import requests
import yaml

HARNESS_API = os.getenv("FME_HARNESS_API", "https://app.harness.io")
SPLIT_API = "https://api.split.io/internal/api/v2"
ACCOUNT_ID = os.getenv("SE_WORKSHOP_ACCOUNT_ID")
ORG_ID = os.getenv("SE_WORKSHOP_ORG_ID")
PAT = os.getenv("SE_WORKSHOP_PAT")

FME_DIR = os.getenv("FME_DIR", "/opt/harness/fme")
META_PATH = f"{FME_DIR}/meta.json"
SDK_KEY_PATH = f"{FME_DIR}/sdk_key.secret"

FLAG_NAME = "quicksend_redesign"
EXPERIMENT_NAME = "QuickSend_Redesign"
PIPELINE_ID = "quicksend_release_gate"
LOCAL_APP_URL = "http://127.0.0.1:30080"
QUICKSEND_GHCR_IMAGE = "ghcr.io/harness-community/quicksend:0.2.2"

IN_PROGRESS = {
    "Running", "AsyncWaiting", "TaskWaiting", "TimedWaiting", "Queued", "NotStarted",
    "ResourceWaiting", "InterventionWaiting", "ApprovalWaiting", "WaitStepRunning",
    "Paused", "Pausing", "QueuedLicenseLimitReached", "QueuedExecutionConcurrencyReached",
}
PASSED = {"Success", "IgnoreFailed"}

# Three metrics pre-created at sandbox start; the student creates transfer_completion in Lab 3.
PRECREATED_METRICS = [
    {
        "name": "time_to_send",
        "description": "Average seconds from page load to the send tap (transfer_sent). Lower is better.",
        "event_type": "transfer_sent",
        "aggregation": "AVERAGE",
        "format": "SECONDS",
        "is_positive": False,
        "categories": [],
    },
    {
        "name": "transfer_failures",
        "description": "Percent of users who hit a failed transfer (app_error). Guardrail checked by the release gate pipeline.",
        "event_type": "app_error",
        "aggregation": "RATE",
        "format": "PERCENTAGE",
        "is_positive": False,
        "categories": [{"name": "Guardrail metrics"}],
    },
    {
        "name": "send_latency",
        "description": "Average server-side send latency in ms per user (send_latency_ms). Guardrail.",
        "event_type": "send_latency_ms",
        "aggregation": "AVERAGE",
        "format": "MILLISECONDS",
        "is_positive": False,
        "categories": [{"name": "Guardrail metrics"}],
    },
]

COMPLETION_METRIC = {
    "name": "transfer_completion",
    "description": "Percent of users who completed a transfer (transfer_sent fires once per user). Higher is better.",
    "event_type": "transfer_sent",
    "aggregation": "RATE",
    "format": "PERCENTAGE",
    "is_positive": True,
    "categories": [],
}


# ------------------------------------------------------------------------------------------
# Context and error reporting
# ------------------------------------------------------------------------------------------
def agent_var(name):
    """Read an Instruqt agent variable, or None outside Instruqt."""
    try:
        out = subprocess.run(["agent", "variable", "get", name], check=True,
                             capture_output=True, text=True)
        return out.stdout.strip() or None
    except (OSError, subprocess.CalledProcessError):
        return None


def set_agent_var(name, value):
    try:
        subprocess.run(["agent", "variable", "set", name, str(value)], check=True,
                       capture_output=True, text=True)
    except (OSError, subprocess.CalledProcessError) as exc:
        print(f"Warning: could not set agent variable {name}: {exc}")


def project():
    return os.getenv("FME_PROJECT") or agent_var("HARNESS_PRJ_ID")


def fail(message):
    """Report a clear validation message to the student in Instruqt and exit non-zero."""
    try:
        from pyharnessworkshop import utils
        utils.instruqt.raise_lab_failure_message(message)
    except Exception:
        pass
    print(f"Check failed: {message}", file=sys.stderr)
    sys.exit(1)


def save_meta(data):
    os.makedirs(FME_DIR, exist_ok=True)
    current = load_meta()
    current.update(data)
    with open(META_PATH, "w") as f:
        json.dump(current, f, indent=2)


def load_meta():
    try:
        with open(META_PATH) as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def save_sdk_key(key_value):
    os.makedirs(FME_DIR, exist_ok=True)
    fd = os.open(SDK_KEY_PATH, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(key_value)
    os.chmod(SDK_KEY_PATH, 0o600)


def load_sdk_key():
    try:
        with open(SDK_KEY_PATH) as f:
            return f.read().strip()
    except OSError:
        return None


def headers(content_type="application/json"):
    h = {"x-api-key": PAT, "Load-From-Cache": "false"}
    if content_type:
        h["Content-Type"] = content_type
    return h


def fme_scope(prj=None):
    p = prj or project()
    return {
        "accountIdentifier": ACCOUNT_ID,
        "account_id": ACCOUNT_ID,
        "orgIdentifier": ORG_ID,
        "organization_identifier": ORG_ID,
        "projectIdentifier": p,
        "project_identifier": p,
    }


def ng_scope(prj=None):
    return {
        "accountIdentifier": ACCOUNT_ID,
        "orgIdentifier": ORG_ID,
        "projectIdentifier": prj or project(),
    }


def req_retry(method, url, attempts=4, timeout=30, **kwargs):
    """HTTP request with retry on transient network/5xx errors."""
    last_exc = None
    for attempt in range(1, attempts + 1):
        try:
            resp = requests.request(method, url, timeout=timeout, **kwargs)
            if resp.status_code not in (502, 503, 504) or attempt == attempts:
                return resp
        except requests.RequestException as exc:
            last_exc = exc
            if attempt == attempts:
                raise
        time.sleep(2 * attempt)
    raise last_exc


def unwrap_items(body):
    if isinstance(body, list):
        return body
    if isinstance(body, dict):
        for k in ("data", "objects", "items"):
            if isinstance(body.get(k), list):
                return body[k]
    return []


# ------------------------------------------------------------------------------------------
# RBAC: ensure temp user has _fme_administrator alongside _project_admin
# ------------------------------------------------------------------------------------------
def grant_fme_admin(prj=None):
    """Assign _fme_administrator to every USER principal already assigned _project_admin."""
    scope = ng_scope(prj)
    r = req_retry("GET", f"{HARNESS_API}/authz/api/roleassignments",
                  headers=headers(), params={**scope, "pageSize": 50})
    if not r.ok:
        print(f"Warning: could not list role assignments ({r.status_code})")
        return
    items = ((r.json().get("data") or {}).get("content") or [])
    user_principals = []
    already_has_fme = set()
    for item in items:
        ra = item.get("roleAssignment") or {}
        principal = ra.get("principal") or {}
        if principal.get("type") == "USER" and principal.get("identifier"):
            pid = principal["identifier"]
            if ra.get("roleIdentifier") == "_project_admin" and pid not in user_principals:
                user_principals.append(principal)
            if ra.get("roleIdentifier") == "_fme_administrator":
                already_has_fme.add(pid)

    for idx, principal in enumerate(user_principals):
        pid = principal["identifier"]
        if pid in already_has_fme:
            continue
        clean_principal = {
            k: v for k, v in principal.items() if k in ("identifier", "type", "scopeLevel") and v is not None
        }
        body = {
            "identifier": f"fme_admin_{idx}_{int(time.time())}",
            "resourceGroupIdentifier": "_all_project_level_resources",
            "roleIdentifier": "_fme_administrator",
            "principal": clean_principal,
            "disabled": False,
            "managed": False,
        }
        resp = req_retry("POST", f"{HARNESS_API}/authz/api/roleassignments",
                         headers=headers(), params=scope, json=body)
        if resp.ok or resp.status_code == 409:
            print(f"Assigned _fme_administrator to user principal {pid}")
        else:
            print(f"Warning: _fme_administrator assignment returned {resp.status_code}: {resp.text[:200]}")


def owner_candidates():
    """Return candidate FME owners[] entries ({'email': ..., 'type': 'USER'}), preferring permanent users over the un-logged-in temp user."""
    temp_email = (agent_var("HARNESS_USER") or "").strip().lower()
    seen = set()
    permanent = []
    fallback = []

    def add(email, is_temp=False):
        e = (email or "").strip()
        if not e or e.lower() in seen:
            return
        seen.add(e.lower())
        target = fallback if (is_temp or e.lower() == temp_email) else permanent
        target.append({"email": e, "type": "USER"})

    try:
        r = req_retry(
            "GET",
            f"{HARNESS_API}/ng/api/user/currentUser",
            headers=headers(),
            params={"accountIdentifier": ACCOUNT_ID},
        )
        if r.ok:
            add(((r.json().get("data") or {}).get("email") or ""))
    except Exception:
        pass

    try:
        ru = req_retry(
            "GET",
            f"{HARNESS_API}/ng/api/user/users",
            headers=headers(),
            params={**ng_scope(), "pageSize": 25},
        )
        if ru.ok:
            for item in ((ru.json().get("data") or {}).get("content") or []):
                u = item.get("user") or item
                add(u.get("email"))
    except Exception:
        pass

    if temp_email:
        add(temp_email, is_temp=True)
    return permanent + fallback or [{"email": "workshop@harness.io", "type": "USER"}]


def owner_entry():
    meta = load_meta()
    if meta.get("owner_email"):
        return {"email": meta["owner_email"], "type": "USER"}
    cand = owner_candidates()[0]
    save_meta({"owner_email": cand["email"]})
    return cand


# ------------------------------------------------------------------------------------------
# FME Workspace, Environments, Traffic Types & SDK Key
# ------------------------------------------------------------------------------------------
def discover_fme_project(prj=None):
    """Poll until the newly created Harness project appears in FME v4 and Split v2."""
    p = prj or project()
    scope = fme_scope(p)
    ws_id = None
    prod_env = None
    stg_env = None
    user_tt_id = None

    for attempt in range(1, 13):
        r_env = req_retry("GET", f"{HARNESS_API}/fme/api/v4/environments",
                          headers=headers(), params={**scope, "limit": 20, "offset": 0})
        if r_env.ok:
            for e in unwrap_items(r_env.json()):
                if e.get("isProduction"):
                    prod_env = e
                else:
                    stg_env = e

        r_tt = req_retry("GET", f"{HARNESS_API}/fme/api/v4/traffic-types",
                         headers=headers(), params={**scope, "limit": 20, "offset": 0})
        if r_tt.ok:
            for tt in unwrap_items(r_tt.json()):
                if tt.get("name") == "user":
                    user_tt_id = tt.get("id")

        r_ws = req_retry("GET", f"{SPLIT_API}/workspaces",
                         headers=headers(), params={"limit": 50, "offset": 0})
        if r_ws.ok:
            for w in unwrap_items(r_ws.json()):
                if w.get("name") == p:
                    ws_id = w.get("id")
                    break

        if ws_id and prod_env and user_tt_id:
            meta = {
                "project_id": p,
                "ws_id": ws_id,
                "prod_env_id": prod_env["id"],
                "prod_env_name": prod_env["name"],
                "stg_env_id": (stg_env or {}).get("id"),
                "stg_env_name": (stg_env or {}).get("name"),
                "user_tt_id": user_tt_id,
            }
            save_meta(meta)
            return meta
        time.sleep(5)

    raise RuntimeError(f"Timed out waiting for FME workspace/environments for project {p}")


def mint_sdk_key(ws_id, env_id, name="quicksend-server"):
    r = req_retry(
        "POST",
        f"{SPLIT_API}/apiKeys",
        headers=headers(),
        json={
            "name": name,
            "apiKeyType": "server_side",
            "environments": [{"type": "ENVIRONMENT", "id": env_id}],
            "workspace": {"type": "WORKSPACE", "id": ws_id},
        },
    )
    if not r.ok:
        raise RuntimeError(f"Failed to mint FME server-side SDK key ({r.status_code}): {r.text[:250]}")
    body = r.json()
    key_val = body.get("key") or body.get("id")
    if not key_val:
        raise RuntimeError("FME apiKeys response did not contain a key")
    save_sdk_key(key_val)
    return key_val


# ------------------------------------------------------------------------------------------
# Feature Flags & Environment Definitions
# ------------------------------------------------------------------------------------------
def get_flag(flag_name=FLAG_NAME):
    r = req_retry("GET", f"{HARNESS_API}/fme/api/v4/feature-flags/{flag_name}",
                  headers=headers(), params=fme_scope())
    if r.status_code == 404:
        return None
    r.raise_for_status()
    return r.json()


def ensure_flag(flag_name=FLAG_NAME, description=None):
    existing = get_flag(flag_name)
    if existing:
        return existing
    meta = load_meta()
    desc = description or (
        "Controls the QuickSend redesign: off = Classic bank transfer form, "
        "on = QuickSend one-tap transfer with live dynamic config."
    )
    r = req_retry(
        "POST",
        f"{HARNESS_API}/fme/api/v4/feature-flags",
        headers=headers(),
        params=fme_scope(),
        json={
            "name": flag_name,
            "trafficType": "user",
            "description": desc,
            "owners": [owner_entry()],
        },
    )
    if not r.ok and meta.get("ws_id"):
        r = req_retry(
            "POST",
            f"{SPLIT_API}/splits/ws/{meta['ws_id']}/trafficTypes/user",
            headers=headers(),
            json={"name": flag_name, "description": desc},
        )
    if not r.ok and r.status_code != 409:
        raise RuntimeError(f"Could not create flag {flag_name} ({r.status_code}): {r.text[:300]}")
    return get_flag(flag_name)


def get_flag_def(flag_name=FLAG_NAME, env_id=None):
    meta = load_meta()
    eid = env_id or meta.get("prod_env_id")
    r = req_retry(
        "GET",
        f"{HARNESS_API}/fme/api/v4/feature-flag-definitions/{flag_name}",
        headers=headers(),
        params={**fme_scope(), "environment_id": eid},
    )
    if r.status_code == 404:
        return None
    if r.ok:
        return r.json()
    # Fallback to Split v2
    if meta.get("ws_id"):
        r2 = req_retry("GET", f"{SPLIT_API}/splits/ws/{meta['ws_id']}/{flag_name}/environments/{eid}",
                       headers=headers())
        if r2.status_code == 404:
            return None
        r2.raise_for_status()
        return r2.json()
    r.raise_for_status()


def is_flag_killed(defn):
    if not defn:
        return False
    if "isKilled" in defn:
        return bool(defn["isKilled"])
    return bool(defn.get("killed"))


def upsert_flag_def(
    flag_name=FLAG_NAME,
    env_id=None,
    on_keys=None,
    on_config='{"accent":"#00ADE4","cta":"Send"}',
    on_pct=0,
):
    """Create or update the environment definition for quicksend_redesign via Split v2."""
    ensure_flag(flag_name)
    meta = load_meta()
    ws_id = meta["ws_id"]
    eid = env_id or meta["prod_env_id"]
    off_pct = max(0, 100 - int(on_pct))

    on_treatment = {
        "name": "on",
        "description": "QuickSend one-tap redesign",
    }
    if on_config is not None:
        on_treatment["configurations"] = on_config
    if on_keys:
        on_treatment["keys"] = list(on_keys)

    payload = {
        "treatments": [
            on_treatment,
            {"name": "off", "description": "Classic multi-step transfer form"},
        ],
        "defaultTreatment": "off",
        "baselineTreatment": "off",
        "trafficAllocation": 100,
        "rules": [],
        "defaultRule": [
            {"treatment": "on", "size": int(on_pct)},
            {"treatment": "off", "size": off_pct},
        ],
    }

    existing = get_flag_def(flag_name, eid)
    if not existing:
        r = req_retry(
            "POST",
            f"{HARNESS_API}/fme/api/v4/feature-flag-definitions/{flag_name}",
            headers=headers(),
            params={**fme_scope(), "environment_id": eid},
            json=payload,
        )
        if r.ok:
            return r.json()
    method = "PUT" if existing else "POST"
    url = f"{SPLIT_API}/splits/ws/{ws_id}/{flag_name}/environments/{eid}"
    r = req_retry(method, url, headers=headers(), json=payload)
    if not r.ok:
        raise RuntimeError(f"{method} flag definition failed ({r.status_code}): {r.text[:300]}")
    return r.json()


def kill_flag(flag_name=FLAG_NAME, env_id=None):
    meta = load_meta()
    eid = env_id or meta["prod_env_id"]
    r = req_retry(
        "POST",
        f"{HARNESS_API}/fme/api/v4/feature-flag-definitions/{flag_name}/kill",
        headers=headers(),
        params={**fme_scope(), "environment_id": eid},
        json={},
    )
    if not r.ok and meta.get("ws_id"):
        r = req_retry("PUT", f"{SPLIT_API}/splits/ws/{meta['ws_id']}/{flag_name}/environments/{eid}/kill",
                      headers=headers())
    if not r.ok:
        raise RuntimeError(f"Kill flag failed ({r.status_code}): {r.text[:250]}")


def restore_flag(flag_name=FLAG_NAME, env_id=None):
    meta = load_meta()
    eid = env_id or meta["prod_env_id"]
    defn = get_flag_def(flag_name, eid)
    if defn and not is_flag_killed(defn):
        return
    r = req_retry(
        "POST",
        f"{HARNESS_API}/fme/api/v4/feature-flag-definitions/{flag_name}/restore",
        headers=headers(),
        params={**fme_scope(), "environment_id": eid},
        json={},
    )
    if not r.ok and meta.get("ws_id"):
        r = req_retry("PUT", f"{SPLIT_API}/splits/ws/{meta['ws_id']}/{flag_name}/environments/{eid}/restore",
                      headers=headers())
    if not r.ok:
        raise RuntimeError(f"Restore flag failed ({r.status_code}): {r.text[:250]}")


# ------------------------------------------------------------------------------------------
# Metrics & Experiments
# ------------------------------------------------------------------------------------------
def list_metrics(retries=12):
    """List metrics in the current FME project, retrying while a brand-new workspace syncs."""
    last_resp = None
    for attempt in range(1, retries + 1):
        r = req_retry("GET", f"{HARNESS_API}/fme/api/v4/metrics",
                      headers=headers(), params={**fme_scope(), "limit": 20, "offset": 0})
        if r.ok:
            return unwrap_items(r.json())
        last_resp = r
        # A freshly created project can return 400 ("Invalid request") or 404 for a few seconds
        # while the FME Metrics service syncs the new workspace. Try canonical v4 params too.
        r2 = req_retry(
            "GET",
            f"{HARNESS_API}/fme/api/v4/metrics",
            headers=headers(),
            params={
                "account_id": ACCOUNT_ID,
                "organization_identifier": ORG_ID,
                "project_identifier": project(),
                "limit": 20,
                "offset": 0,
            },
        )
        if r2.ok:
            return unwrap_items(r2.json())
        last_resp = r2
        if attempt < retries:
            time.sleep(5)
    raise RuntimeError(
        f"list_metrics failed ({last_resp.status_code}): {last_resp.text[:400]}"
    )


def get_metric_by_name(name):
    for m in list_metrics():
        if m.get("name") == name:
            return m
    return None


def ensure_metric(spec):
    existing = get_metric_by_name(spec["name"])
    if existing:
        return existing
    cands = owner_candidates()
    last_r = None
    for attempt in range(1, 7):
        for cand in cands:
            body = {
                "name": spec["name"],
                "description": spec["description"],
                "trafficType": "user",
                "aggregation": spec["aggregation"],
                "format": spec["format"],
                "isPositive": spec["is_positive"],
                "spread": "PER",
                "owners": [cand],
                "baseEventTypes": [
                    {"eventTypeId": spec["event_type"]}
                ],
            }
            r = req_retry("POST", f"{HARNESS_API}/fme/api/v4/metrics",
                          headers=headers(), params=fme_scope(), json=body)
            last_r = r
            if r.ok or r.status_code == 409:
                save_meta({"owner_email": cand["email"]})
                found = get_metric_by_name(spec["name"])
                if found:
                    return found
                data = r.json()
                return data.get("entity") or data
        # Retry briefly if the brand-new workspace is still syncing into FME's Metrics service
        time.sleep(5)
    raise RuntimeError(f"Failed creating metric {spec['name']} ({last_r.status_code}): {last_r.text[:600]}")


def ensure_precreated_metrics():
    return [ensure_metric(m) for m in PRECREATED_METRICS]


def ensure_completion_metric():
    return ensure_metric(COMPLETION_METRIC)


def list_experiments(flag_name=FLAG_NAME):
    r = req_retry(
        "GET",
        f"{HARNESS_API}/fme/api/v4/experiments",
        headers=headers(),
        params={
            **fme_scope(),
            "parent_type": "feature_flag",
            "parent_name": flag_name,
            "limit": 50,
            "offset": 0,
        },
    )
    if r.status_code == 404:
        return []
    r.raise_for_status()
    return unwrap_items(r.json())


def ensure_experiment(name=EXPERIMENT_NAME, flag_name=FLAG_NAME):
    exps = list_experiments(flag_name)
    for exp in exps:
        if exp.get("status") != "ARCHIVED":
            return exp

    meta = load_meta()
    env_id = meta["prod_env_id"]
    ensure_flag(flag_name)
    key_m = ensure_completion_metric()
    sup_ms = ensure_precreated_metrics()

    now = datetime.datetime.now(datetime.timezone.utc)
    start_dt = now - datetime.timedelta(hours=1)
    end_dt = now + datetime.timedelta(days=14)
    start_iso = start_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    end_iso = end_dt.strftime("%Y-%m-%dT%H:%M:%SZ")

    payload = {
        "name": name,
        "description": "Classic transfer form (off) vs QuickSend one-tap redesign (on). Task: send $20 to Alex Kim.",
        "hypothesis": "QuickSend gets more users to complete a transfer, faster, without increasing failed transfers.",
        "parent": {
            "type": "FEATURE_FLAG",
            "name": flag_name,
        },
        "baselineTreatment": "off",
        "comparisonTreatments": ["on"],
        "startAt": start_iso,
        "endAt": end_iso,
        "keyMetrics": [key_m["id"]],
        "supportingMetrics": [m["id"] for m in sup_ms],
        "owners": [owner_entry()],
    }
    r = req_retry(
        "POST",
        f"{HARNESS_API}/fme/api/v4/experiments",
        headers=headers(),
        params={**fme_scope(), "environment_id": env_id},
        json=payload,
    )
    if not r.ok and r.status_code != 409:
        raise RuntimeError(f"Failed creating experiment {name} ({r.status_code}): {r.text[:350]}")
    exps = list_experiments(flag_name)
    return exps[0] if exps else r.json()


# ------------------------------------------------------------------------------------------
# QuickSend K8s & Local App Helpers
# ------------------------------------------------------------------------------------------
def ghcr_image_is_public(image=QUICKSEND_GHCR_IMAGE):
    """Return True if GHCR serves an anonymous pull token + manifest for the QuickSend image."""
    try:
        repo_part, tag = image.removeprefix("ghcr.io/").split(":", 1)
        tok_url = f"https://ghcr.io/token?scope=repository:{repo_part}:pull"
        with urllib.request.urlopen(tok_url, timeout=8) as r:
            tok = json.loads(r.read())["token"]
        req = urllib.request.Request(
            f"https://ghcr.io/v2/{repo_part}/manifests/{tag}",
            headers={
                "Authorization": f"Bearer {tok}",
                "Accept": (
                    "application/vnd.oci.image.index.v1+json, "
                    "application/vnd.oci.image.manifest.v1+json, "
                    "application/vnd.docker.distribution.manifest.v2+json, "
                    "application/vnd.docker.distribution.manifest.list.v2+json"
                ),
            },
        )
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status == 200
    except Exception:
        return False


def wait_for_app_health(timeout_sec=180):
    deadline = time.time() + timeout_sec
    last_err = None
    while time.time() < deadline:
        try:
            r = requests.get(f"{LOCAL_APP_URL}/health", timeout=5)
            if r.status_code == 200 and (r.json() or {}).get("fmeReady"):
                return True
            last_err = f"HTTP {r.status_code}: {r.text[:120]}"
        except Exception as exc:
            last_err = str(exc)
        time.sleep(3)
    raise RuntimeError(f"QuickSend did not report healthy on {LOCAL_APP_URL}/health: {last_err}")


def wait_for_flow_treatment(user, expected_treatment, timeout_sec=45):
    """Wait up to timeout_sec for QuickSend's streaming FME SDK to reflect a flag change."""
    deadline = time.time() + timeout_sec
    last = None
    while time.time() < deadline:
        try:
            r = requests.get(f"{LOCAL_APP_URL}/api/flow", params={"user": user}, timeout=5)
            if r.ok:
                last = r.json()
                if last.get("treatment") == expected_treatment:
                    return last
        except Exception:
            pass
        time.sleep(2)
    return last


def app_results():
    r = requests.get(f"{LOCAL_APP_URL}/api/results", timeout=10)
    r.raise_for_status()
    return r.json()


def simulate_traffic(users=60, duration=8, reset=False, prefix=""):
    wait_for_app_health(timeout_sec=60)
    params = {"users": users, "duration": duration, "reset": "1" if reset else "0"}
    if prefix:
        params["prefix"] = prefix
    r = requests.post(
        f"{LOCAL_APP_URL}/api/simulate",
        params=params,
        timeout=max(60, int(duration) + 45),
    )
    r.raise_for_status()
    return r.json()


def set_app_error_rate(rate, namespace=None):
    ns = namespace or project()
    subprocess.run(
        ["kubectl", "set", "env", "deployment/quicksend", f"ON_ERROR_RATE={rate}", "-n", ns],
        check=True,
    )
    subprocess.run(
        ["kubectl", "rollout", "status", "deployment/quicksend", "-n", ns, "--timeout=180s"],
        check=True,
    )
    wait_for_app_health(timeout_sec=90)


# ------------------------------------------------------------------------------------------
# Harness Pipeline Helpers
# ------------------------------------------------------------------------------------------
def render_pipeline_yaml(solved=False):
    meta = load_meta()
    p = meta.get("project_id") or project()
    tpl_path = f"{FME_DIR}/yaml_spec/quicksend-release-gate.yaml.template"
    with open(tpl_path) as f:
        tpl = jinja2.Template(f.read())
    return tpl.render(
        org_id=ORG_ID,
        project_id=p,
        delegate_selector=f"{p}-delegate",
        fme_env_id=meta["prod_env_id"],
        namespace=p,
        solved=solved,
    )


def get_pipeline(pipeline_id=PIPELINE_ID):
    r = req_retry(
        "GET",
        f"{HARNESS_API}/pipeline/api/pipelines/{pipeline_id}",
        headers=headers(),
        params=ng_scope(),
    )
    if r.status_code == 404:
        return None
    r.raise_for_status()
    return (r.json().get("data") or {}).get("yamlPipeline")


def upsert_pipeline(yaml_text, pipeline_id=PIPELINE_ID):
    existing = get_pipeline(pipeline_id)
    method = "PUT" if existing else "POST"
    path = f"/pipeline/api/pipelines/v2/{pipeline_id}" if existing else "/pipeline/api/pipelines/v2"
    r = req_retry(
        method,
        f"{HARNESS_API}{path}",
        headers=headers("application/yaml"),
        params=ng_scope(),
        data=yaml_text,
    )
    if not r.ok:
        raise RuntimeError(f"Failed to {method} pipeline {pipeline_id} ({r.status_code}): {r.text[:350]}")
    return r.json()


def pin_delegate(pipeline_id=PIPELINE_ID):
    """Ensure <project>-delegate stays pinned at pipeline level even if Ask AI rewrote stages."""
    raw = get_pipeline(pipeline_id)
    if not raw:
        return
    doc = yaml.safe_load(raw) or {}
    pipe = doc.get("pipeline")
    if not isinstance(pipe, dict):
        return
    sel = f"{project()}-delegate"
    if pipe.get("delegateSelectors") != [sel]:
        pipe["delegateSelectors"] = [sel]
        upsert_pipeline(yaml.safe_dump(doc, sort_keys=False), pipeline_id)


def collect_step_types(node):
    """Recursively collect all step `type` strings inside a parsed pipeline dict."""
    found = set()
    if isinstance(node, dict):
        if "step" in node and isinstance(node["step"], dict) and node["step"].get("type"):
            found.add(node["step"]["type"])
        for v in node.values():
            found |= collect_step_types(v)
    elif isinstance(node, list):
        for item in node:
            found |= collect_step_types(item)
    return found


def run_pipeline_and_wait(pipeline_id=PIPELINE_ID, timeout_sec=1800):
    r = req_retry(
        "POST",
        f"{HARNESS_API}/pipeline/api/pipeline/execute/{pipeline_id}",
        headers=headers("application/yaml"),
        params=ng_scope(),
        data="",
    )
    if not r.ok:
        raise RuntimeError(f"Could not start pipeline {pipeline_id} ({r.status_code}): {r.text[:300]}")
    plan_id = ((r.json().get("data") or {}).get("planExecution") or {}).get("uuid")
    if not plan_id:
        raise RuntimeError(f"No planExecution uuid returned when starting {pipeline_id}")

    print(f"Started pipeline {pipeline_id}: execution {plan_id}")
    deadline = time.time() + timeout_sec
    ticks = 0
    while time.time() < deadline:
        rs = req_retry(
            "GET",
            f"{HARNESS_API}/pipeline/api/pipelines/execution/v2/{plan_id}",
            headers=headers(),
            params={**ng_scope(), "renderFullBottomGraph": "true"},
        )
        if rs.ok:
            rdata = rs.json().get("data") or {}
            summary = rdata.get("pipelineExecutionSummary") or {}
            status = summary.get("status")
            if status in PASSED:
                print(f"Pipeline execution {plan_id} finished: {status}")
                node_map = (rdata.get("executionGraph") or {}).get("nodeMap") or {}
                for node in node_map.values():
                    ident = node.get("identifier")
                    if ident in ("metric_check", "kill_flag"):
                        mc = (node.get("outcomes") or {}).get("metricCheck")
                        print(f"  step {ident}: status={node.get('status')} metricCheck={json.dumps(mc)}")
                        if ident == "metric_check":
                            try:
                                import io
                                import urllib.parse
                                import zipfile
                                lks = (((node.get("executableResponses") or [{}])[0].get("async") or {}).get("logKeys") or [])
                                for lk in lks[:1]:
                                    q = urllib.parse.urlencode({"accountID": ACCOUNT_ID, "prefix": lk})
                                    lr = req_retry("POST", f"{HARNESS_API}/gateway/log-service/blob/download?{q}", headers=headers())
                                    if lr.ok and (lr.json() or {}).get("link"):
                                        zr = requests.get(lr.json()["link"], timeout=20)
                                        if zr.ok:
                                            zf = zipfile.ZipFile(io.BytesIO(zr.content))
                                            for nm in zf.namelist():
                                                txt = zf.read(nm).decode("utf-8", errors="replace")
                                                print(f"  metric_check step log:\n{txt[-2500:]}")
                            except Exception as lexc:
                                print(f"  metric_check log fetch note: {lexc}")
                try:
                    fdef = get_flag_def(FLAG_NAME) or {}
                    meta = load_meta()
                    split_def = {}
                    if meta.get("ws_id") and meta.get("prod_env_id"):
                        rsd = req_retry(
                            "GET",
                            f"{SPLIT_API}/splits/ws/{meta['ws_id']}/{FLAG_NAME}/environments/{meta['prod_env_id']}",
                            headers=headers(),
                        )
                        if rsd.ok:
                            split_def = rsd.json()
                    app_fi = requests.get(f"{LOCAL_APP_URL}/api/flag-info", timeout=5).json()
                    print(
                        f"  flag diag: impressions={fdef.get('impressions')} "
                        f"split_changeNumber={split_def.get('changeNumber')} app_flagInfo={app_fi}"
                    )
                    qlogs = subprocess.run(
                        ["kubectl", "logs", "deployment/quicksend", "-n", project(), "--tail=35"],
                        capture_output=True, text=True, timeout=10,
                    ).stdout.strip()
                    if qlogs:
                        print(f"  quicksend pod logs:\n{qlogs[-1200:]}")
                except Exception as exc:
                    print(f"  diag note: {exc}")
                return summary
            if status and status not in IN_PROGRESS:
                raise RuntimeError(f"Pipeline execution {plan_id} ended with status {status}")
            ticks += 1
            if ticks % 6 == 0:
                print(f"  pipeline {plan_id} still {status}...")
        time.sleep(10)
    raise RuntimeError(f"Timed out waiting for pipeline execution {plan_id}")


def list_recent_executions(pipeline_id=PIPELINE_ID, size=10):
    r = req_retry(
        "POST",
        f"{HARNESS_API}/pipeline/api/pipelines/execution/summary",
        headers=headers(),
        params={**ng_scope(), "pipelineIdentifier": pipeline_id, "page": 0, "size": size},
        json={"filterType": "PipelineExecution"},
    )
    if not r.ok:
        return []
    return ((r.json().get("data") or {}).get("content") or [])


# ------------------------------------------------------------------------------------------
# Full FME Resource Cleanup (must run BEFORE delete_harness_project)
# ------------------------------------------------------------------------------------------
def cleanup_fme_project(prj=None):
    """Delete experiments, flag definitions, flags, segments, metrics and SDK keys."""
    p = prj or project()
    if not p or not PAT:
        return
    scope = fme_scope(p)
    meta = load_meta()

    # 1. Revoke server-side SDK key if recorded
    sdk_key = load_sdk_key()
    if sdk_key:
        try:
            requests.delete(f"{SPLIT_API}/apiKeys/{sdk_key}", headers=headers(), timeout=20)
        except Exception as exc:
            print(f"Cleanup warning (SDK key): {exc}")

    # 2. Discover workspace & environments
    ws_id = meta.get("ws_id")
    if not ws_id:
        try:
            r_ws = requests.get(f"{SPLIT_API}/workspaces", headers=headers(), params={"limit": 50}, timeout=20)
            if r_ws.ok:
                for w in unwrap_items(r_ws.json()):
                    if w.get("name") == p:
                        ws_id = w.get("id")
                        break
        except Exception:
            pass

    envs = []
    try:
        r_envs = requests.get(f"{HARNESS_API}/fme/api/v4/environments",
                              headers=headers(), params={**scope, "limit": 20, "offset": 0}, timeout=20)
        if r_envs.ok:
            envs = unwrap_items(r_envs.json())
    except Exception:
        pass

    # 3. Delete experiments, flag definitions across all environments, then flags
    try:
        r_flags = requests.get(f"{HARNESS_API}/fme/api/v4/feature-flags",
                               headers=headers(), params={**scope, "limit": 50, "offset": 0}, timeout=20)
        flags = unwrap_items(r_flags.json()) if r_flags.ok else []
        for ff in flags:
            fname = ff.get("name")
            if not fname:
                continue
            r_exp = requests.get(
                f"{HARNESS_API}/fme/api/v4/experiments",
                headers=headers(),
                params={**scope, "parent_type": "feature_flag", "parent_name": fname, "limit": 50, "offset": 0},
                timeout=20,
            )
            if r_exp.ok:
                for exp in unwrap_items(r_exp.json()):
                    if exp.get("id"):
                        requests.delete(f"{HARNESS_API}/fme/api/v4/experiments/{exp['id']}",
                                        headers=headers(), params=scope, timeout=20)
            for env in envs:
                eid = env.get("id")
                if eid:
                    requests.delete(
                        f"{HARNESS_API}/fme/api/v4/feature-flag-definitions/{fname}",
                        headers=headers(),
                        params={**scope, "environment_id": eid},
                        timeout=20,
                    )
            requests.delete(f"{HARNESS_API}/fme/api/v4/feature-flags/{fname}",
                            headers=headers(), params=scope, json={}, timeout=20)
    except Exception as exc:
        print(f"Cleanup warning (flags/experiments): {exc}")

    # 4. Delete metrics
    try:
        r_m = requests.get(f"{HARNESS_API}/fme/api/v4/metrics",
                           headers=headers(), params={**scope, "limit": 100, "offset": 0}, timeout=20)
        if r_m.ok:
            for m in unwrap_items(r_m.json()):
                if m.get("id"):
                    requests.delete(f"{HARNESS_API}/fme/api/v4/metrics/{m['id']}",
                                    headers=headers(), params=scope, timeout=20)
    except Exception as exc:
        print(f"Cleanup warning (metrics): {exc}")
