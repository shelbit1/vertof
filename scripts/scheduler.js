const cron = require("node-cron");

const BASE_URL = process.env.CRON_BASE_URL || "http://localhost:3000";
const CRON_SECRET = process.env.CRON_SECRET || "";

function tick() {
  const url = new URL("/api/smm-tg/cron", BASE_URL);
  if (CRON_SECRET) url.searchParams.set("secret", CRON_SECRET);
  fetch(url.toString())
    .then((r) => r.json())
    .then((d) => {
      if (d.errors?.length) console.warn("[smm-tg cron]", d.errors);
      if (d.ok > 0) console.log("[smm-tg cron] published", d.ok);
    })
    .catch((e) => console.error("[smm-tg cron]", e.message));
}

cron.schedule("*/15 * * * *", tick, { timezone: "UTC" });
console.log("SMM-TG scheduler: every 15 min, base URL:", BASE_URL);
tick();
