import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it, vi } from "vitest";
import { checkFiles, checkNetwork, checkSource, sourceExclusions } from "../../scripts/check-withdrawn-showcases.mjs";
import { campaign, showcases } from "../config/campaign";

const home = "https://showcase.xplorekaleidoscope.com/";
const detail = home + "templates/qiangang-windows/";
const clean = [["index.html", '<a href="' + home + '">XK</a>'], ["page.rsc", detail]];

it("keeps the published case and the overview in order", () => {
  expect(campaign.casePublication.showNamedCases).toBe(true);
  expect(campaign.casePublication.displayLinks).toEqual([detail]);
  expect(showcases.map(({ href }) => href)).toEqual([detail, home]);
  expect(checkFiles(clean)).toEqual([home, detail]);
  const paths = ["", "templates/carpentry/", "templates/qiangang-windows/", "templates/truck-transport/",
    "products/rotaract/", "products/logistics/", "labs/apparel-store/"];
  expect(checkFiles([["page.js", paths.map(path => home + path).join(" ") + " dishonest XK"]])).toHaveLength(7);
  expect(() => checkFiles([["page.js", "XK"]])).toThrow("No Showcase");
});

it.each([
  "honest", "march-tangbao", "hongjia-birdnest", "yupinyuan-bento", "hongjia-brand",
  "yuan-guang-pcb", "consulting-chengce", "longtong-logistics", "guanghai-software",
  "taiyang-logistics", "qingyun-packaging", "esan-interior", "little-me-inventory",
  "little-me-owner-demo", "shengfengyang", "rui-cafe", "little-me-shop",
  "xk-shop-m1-r1-shop", "xk-shop-m1-r1-admin", "三月手工湯包", "宏能興業", "宏家燕窩",
  "Hong Neng", "Rui Café", "Little Me", "MARCH HANDMADE SOUP DUMPLINGS",
])("rejects injected %s", (value) => {
  expect(() => checkFiles([...clean, ["data.txt", value]])).toThrow(value);
});

it.each([
  ["asset.js", "\\u5b8f\\u80fd", "宏能"],
  ["page.html", '<img alt="&#x5b8f;&#23478;">', "宏家"],
  ["ld.json", encodeURIComponent("三月手工湯包"), "三月手工湯包"],
  ["sitemap.xml", home + "unknown/", "unapproved"],
  ["page.css", "url(" + encodeURIComponent(home + "unlisted/") + ")", "unlisted"],
  ["honest-diecut.webp", "", "honest-diecut"],
  ["hongjia-birdnest.webp", "", "hongjia-birdnest"],
  ["march-tangbao.webp", "", "march-tangbao"],
])("reports bad output in %s without polluting the original", (path, value, reason) => {
  expect(() => checkFiles([...clean, [path, value]])).toThrow(reason);
  expect(checkFiles(clean)).toEqual([home, detail]);
});

it.each([404, 302, 500])("fails smoke checks on HTTP %i", async (status) => {
  const get = vi.fn(async () => new Response(null, { status }));
  await expect(checkNetwork([home], get)).rejects.toThrow("HTTP " + status);
});

it("scans the real source tree without a build", () => {
  expect(() => checkSource()).not.toThrow();
  expect(checkSource([["next.config.ts", "export default {}"]])).toEqual([]);
  expect(() => checkSource([["public/march-tangbao.svg", ""]])).toThrow("march-tangbao");
  expect(() => checkSource([["src/link.ts", home + "unknown/"]])).toThrow("unapproved");
});

it.each(["三月手工湯包", "宏能興業", "宏家燕窩", "march-tangbao"])("rejects %s in source", (value) => {
  expect(() => checkSource([["src/probe.ts", value]])).toThrow("withdrawn " + value);
});

it("excludes only the exact negative fixture path", () => {
  const fixture = "src/lib/withdrawn-showcases.test.ts";
  expect(sourceExclusions).toEqual([fixture]);
  expect(checkSource([[fixture, "宏能興業"]])).toEqual([]);
  for (const path of [fixture + ".bak", "public/" + fixture, "src/lib/other.test.ts"]) {
    expect(() => checkSource([[path, "宏能興業"]])).toThrow("withdrawn 宏能興業");
  }
});

it("checks the Pages export immediately after building and before uploading", () => {
  const path = resolve("../.github/workflows/pages.yml");
  const yaml = readFileSync(path, "utf8");
  const steps = yaml.split(/^      - name: /m);
  const build = steps.findIndex(step => step.includes("        run: npm run build:pages\n"));
  expect(build).toBeGreaterThan(0);
  expect(steps[build + 1].trimEnd()).toBe([
    "Check published output for withdrawn showcases",
    "        working-directory: frontend",
    "        run: node scripts/check-withdrawn-showcases.mjs --mode pages",
  ].join("\n"));
  const upload = steps.findIndex(step => step.includes("actions/upload-pages-artifact@"));
  expect(upload).toBeGreaterThan(build + 1);
  expect(yaml).not.toContain("continue-on-error");
});
