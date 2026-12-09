# Extra Credit: Fast-Finisher Challenges (FME Workshop)

Finished Lab 4 early? Try these on your live sandbox before time runs out:

### 1. Ship the Fix & Re-Verify Through Your Gate
Right now QuickSend is killed because `ON_ERROR_RATE` is `0.25`. What happens if your pipeline gates a **progressive** rollout (`10%` → `50%` → `100%`) instead of jumping straight to `50/50`?
- Open `quicksend-release-gate` in Pipeline Studio and ask **Ask AI** to add a second rollout stage that promotes `quicksend_redesign` to `100% on` **only** when `metric_check` succeeds (`status == "Succeeded"`).

### 2. Rule-Based & Attribute Targeting
Individual targets (`qa-alice`) are great for QA, while real rollouts target user attributes (`plan == "enterprise"`, `app_version >= "2.4.0"`, `region in ["US", "JP"]`).
- Open `quicksend_redesign` → **Targeting rules** → **Add attribute based targeting rules** and explore operators (`is in segment`, `matches semver`, `is between`, percentage splits within a rule).

### 3. Production Change Governance
Open **FME Settings** → **Projects** → **View** → edit your **`Production-...`** environment:
- Inspect **Require title and comments** on the project settings, and **Require approvals for changes** / **Restrict approval to pipeline** on the Production environment — how regulated teams let developers move fast in Staging while locking down Production flag flips.

### 4. Read the SDK Integration (~40 lines of Node.js)
In Harness, open **Code Repository** → **`quicksend`** → **`src/server.js`** (lines 48–72 and 171–181):
- See how `SplitFactory`, `getTreatmentWithConfig`, `resolveLook` (defensive JSON validation), and `client.track` work in production code with zero database.
