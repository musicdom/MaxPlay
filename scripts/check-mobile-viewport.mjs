import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appRules = [...html.matchAll(/\.app\{[^}]*\}/g)].map((match) => match[0]);

if (!appRules.some((rule) => /min-height:100vh;\s*min-height:100dvh/.test(rule))) {
  throw new Error("The app must keep a 100vh fallback and then use 100dvh on modern mobile browsers");
}

const viewport = html.match(/<meta\s+name="viewport"\s+content="([^"]+)"/i)?.[1] || "";
if (!/viewport-fit=cover/.test(viewport)) {
  throw new Error("The viewport meta tag must preserve safe-area support");
}

const bottomNavRule = html.match(/\.bottom-nav\{[^}]*\}/)?.[0] || "";
const navHeight = bottomNavRule.match(/height:calc\((\d+)px\s*\+\s*env\(safe-area-inset-bottom\)\)/);
if (!navHeight) {
  throw new Error("The fixed bottom navigation must include the device bottom safe area in its height");
}

if (!/padding:[^;}]*calc\([^;}]*env\(safe-area-inset-bottom\)/.test(bottomNavRule)) {
  throw new Error("The bottom navigation content must be padded above the device home indicator");
}

const appContentRule = [...appRules].reverse().find((rule) => /padding-bottom:calc\(\d+px\s*\+\s*env\(safe-area-inset-bottom\)\)/.test(rule));
const appPadding = appContentRule?.match(/padding-bottom:calc\((\d+)px\s*\+\s*env\(safe-area-inset-bottom\)\)/);
if (!appPadding) {
  throw new Error("The app content must reserve space for the bottom navigation and device safe area");
}

const navHeightPx = Number(navHeight[1]);
const appPaddingPx = Number(appPadding[1]);
if (appPaddingPx < navHeightPx + 20) {
  throw new Error(`The app content padding ( ${appPaddingPx}px ) must exceed the fixed navigation height ( ${navHeightPx}px ) by at least 20px`);
}

console.log("Mobile viewport and bottom navigation safe-area clearance OK");
