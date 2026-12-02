// Screenshots of the sda-showcase app for the deck, with the pod strip staged.
// Run the app locally first (see the deck README), then:
//   node se-workshop-sda/slides/tools/app-screens.mjs <ticker-url> <billboard-url>
// /version is stubbed so the strip shows a 3-pod dev deployment instead of your laptop.
import { chromium } from "playwright-chromium";

const [ticker = "http://localhost:18081", billboard = "http://localhost:18082"] = process.argv.slice(2);
const out = new URL("../public/img/", import.meta.url).pathname;
const stable = ["showcase-6d8f9c7b5-2xkqp", "showcase-6d8f9c7b5-h7m4n", "showcase-6d8f9c7b5-wz9rt"];
const canary = "showcase-canary-5b7c4d9f8-q3lvd";
const pod = (hostname, version, build, healthy = true) =>
  ({ hostname, version, build: String(build), healthy, environment: "dev", flavor: "ticker" });

async function shoot(url, file, script, { waitMs = 4000 } = {}) {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  let n = 0;
  await page.route("**/version", (route) => {
    const body = script(n++);
    route.fulfill({ contentType: "application/json", body: JSON.stringify(body) });
  });
  await page.goto(url);
  await page.waitForTimeout(waitMs);
  await page.screenshot({ path: out + file });
  await browser.close();
  console.log("wrote", file);
}

// A healthy 3-pod rollout of 1.2.0, build 7
await shoot(ticker, "app-ticker.png", (n) => pod(stable[n % 3], "1.2.0", 7));
await shoot(billboard, "app-billboard.png", (n) => ({ ...pod(stable[n % 3], "1.1.0", 5), flavor: "billboard" }));
// The bad canary: 1.3.0 answers from one pod (unhealthy), then disappears and the page rolls back
await shoot(ticker, "app-rollback.png", (n) => {
  if (n < 3) return pod(stable[n % 3], "1.2.0", 7);
  if (n < 7) return n % 2 ? pod(canary, "1.3.0", 8, false) : pod(stable[n % 3], "1.2.0", 7);
  return pod(stable[n % 3], "1.2.0", 7);
}, { waitMs: 14500 });
