import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const match = html.match(/function safeYooMoneyPaymentUrl\([\s\S]*?\n\}/);
if (!match) throw new Error("safeYooMoneyPaymentUrl helper was not found");

const appOrigin = "https://musicdom.github.io";
const appUrl = appOrigin + "/MaxPlay/?payment=success";
const safeYooMoneyPaymentUrl = new Script(`${match[0]}\nsafeYooMoneyPaymentUrl;`, {
  filename: "index.html:safeYooMoneyPaymentUrl"
}).runInNewContext({
  URL,
  window: { location: { origin: appOrigin } }
});

const order = { label: "pd_079aa7346f5346ada763850f3c449419", amount: 100 };
const buildUrl = (overrides = {}) => {
  const params = new URLSearchParams({
    receiver: "410011234567890",
    "quickpay-form": "button",
    targets: "ЛовиДай — подарок",
    paymentType: "AC",
    sum: "100.00",
    label: order.label,
    successURL: appUrl,
    ...overrides
  });
  return "https://yoomoney.ru/quickpay/confirm.xml?" + params.toString();
};

const checks = [
  ["accept valid card payment URL", safeYooMoneyPaymentUrl(buildUrl(), order, "AC") === buildUrl()],
  ["accept valid wallet payment URL", safeYooMoneyPaymentUrl(buildUrl({ paymentType: "PC" }), order, "PC") === buildUrl({ paymentType: "PC" })],
  ["reject non-HTTPS URLs", safeYooMoneyPaymentUrl(buildUrl().replace("https:", "http:"), order, "AC") === null],
  ["reject external hosts", safeYooMoneyPaymentUrl(buildUrl().replace("yoomoney.ru", "evil.example"), order, "AC") === null],
  ["reject lookalike hosts", safeYooMoneyPaymentUrl(buildUrl().replace("yoomoney.ru", "yoomoney.ru.evil.example"), order, "AC") === null],
  ["reject credentials", safeYooMoneyPaymentUrl(buildUrl().replace("https://", "https://user:pass@"), order, "AC") === null],
  ["reject non-standard ports", safeYooMoneyPaymentUrl(buildUrl().replace("yoomoney.ru/", "yoomoney.ru:8443/"), order, "AC") === null],
  ["reject unexpected paths", safeYooMoneyPaymentUrl(buildUrl().replace("/quickpay/confirm.xml", "/other"), order, "AC") === null],
  ["reject unexpected quickpay form", safeYooMoneyPaymentUrl(buildUrl({ "quickpay-form": "shop" }), order, "AC") === null],
  ["reject unsupported payment types", safeYooMoneyPaymentUrl(buildUrl({ paymentType: "SB" }), order, "SB") === null],
  ["reject mismatched order labels", safeYooMoneyPaymentUrl(buildUrl({ label: "pd_00000000000000000000000000000000" }), order, "AC") === null],
  ["reject mismatched amounts", safeYooMoneyPaymentUrl(buildUrl({ sum: "99.00" }), order, "AC") === null],
  ["reject non-canonical amount notation", safeYooMoneyPaymentUrl(buildUrl({ sum: "1e2" }), order, "AC") === null],
  ["reject missing receiver", safeYooMoneyPaymentUrl(buildUrl({ receiver: "" }), order, "AC") === null],
  ["reject non-numeric receiver identifiers", safeYooMoneyPaymentUrl(buildUrl({ receiver: "wallet-example" }), order, "AC") === null],
  ["reject duplicate order labels", safeYooMoneyPaymentUrl(buildUrl() + "&label=" + order.label, order, "AC") === null],
  ["reject external success redirects", safeYooMoneyPaymentUrl(buildUrl({ successURL: "https://evil.example/return" }), order, "AC") === null],
  ["reject non-HTTPS success redirects", safeYooMoneyPaymentUrl(buildUrl({ successURL: "http://musicdom.github.io/return" }), order, "AC") === null],
  ["reject malformed order labels", safeYooMoneyPaymentUrl(buildUrl(), { ...order, label: "not-an-order" }, "AC") === null],
  ["reject invalid order amounts", safeYooMoneyPaymentUrl(buildUrl(), { ...order, amount: 0 }, "AC") === null],
  ["reject missing payment URLs", safeYooMoneyPaymentUrl("", order, "AC") === null],
  ["reject invalid payment URL types", safeYooMoneyPaymentUrl({ href: buildUrl() }, order, "AC") === null],
  ["fall back to a valid wallet URL when card URL is unsafe", (safeYooMoneyPaymentUrl("https://evil.example/", order, "AC") || safeYooMoneyPaymentUrl(buildUrl({ paymentType: "PC" }), order, "PC")) === buildUrl({ paymentType: "PC" })]
];

for (const [name, passed] of checks) {
  console.log(`${passed ? "OK" : "FAIL"}: ${name}`);
}
const failed = checks.filter(([, passed]) => !passed);
if (failed.length) process.exitCode = 1;
else console.log("YooMoney redirect safety checks passed.");
