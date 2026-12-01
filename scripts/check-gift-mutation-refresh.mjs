import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function section(startMarker, endMarker, label) {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error("Could not locate " + label);
  return html.slice(start, end);
}

const refreshHelper = section(
  "async function refreshGiftDataAfterMutation",
  "async function giftAction",
  "gift refresh helper"
);
if (!/try\{[\s\S]*?await loadGiftData\(\)/.test(refreshHelper)
  || !/catch\(error\)/.test(refreshHelper)
  || !/Действие выполнено, но список подарков не удалось обновить/.test(refreshHelper)) {
  throw new Error("A refresh failure must be reported separately from a successful gift mutation");
}

const giftAction = section("async function giftAction", "function showGiftShareDialog", "giftAction");
if (!/response\.json\(\)\.catch\(\(\)=>\(\{\}\)\)/.test(giftAction)) {
  throw new Error("giftAction must handle non-JSON API responses");
}
if (!/!response\.ok\|\|data\.ok!==true/.test(giftAction)) {
  throw new Error("giftAction must reject application-level failures, not only HTTP errors");
}
if (!/await refreshGiftDataAfterMutation\(\)/.test(giftAction) || /await loadGiftData\(\);/.test(giftAction)) {
  throw new Error("giftAction must not treat a failed list refresh as a failed mutation");
}

const loadGiftData = section("async function loadGiftData", "let starterMilestonesLoading", "loadGiftData");
if (!/response\.json\(\)\.catch\(\(\)=>\(\{\}\)\)/.test(loadGiftData)
  || !/return false/.test(loadGiftData)
  || !/return true/.test(loadGiftData)) {
  throw new Error("loadGiftData must return an explicit refresh result and tolerate non-JSON responses");
}

const sendForm = section(
  "document.getElementById('giftCreateForm')?.addEventListener('submit'",
  "/* Подарки, которые забрал",
  "gift creation form"
);
if (!/response\.json\(\)\.catch\(\(\)=>\(\{\}\)\)/.test(sendForm)
  || !/data\.ok!==true/.test(sendForm)
  || !/await refreshGiftDataAfterMutation\(\)/.test(sendForm)
  || /await loadGiftData\(\);/.test(sendForm)) {
  throw new Error("Gift creation must validate the API result and keep success distinct from refresh failure");
}

console.log("Gift mutation reliability OK: application-level failures are rejected and post-mutation refresh failures cannot trigger duplicate-send retries.");
