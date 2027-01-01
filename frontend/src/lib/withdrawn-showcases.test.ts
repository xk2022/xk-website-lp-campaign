import { expect, it, vi } from "vitest";
import { checkFiles, checkNetwork } from "../../scripts/check-withdrawn-showcases.mjs";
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
