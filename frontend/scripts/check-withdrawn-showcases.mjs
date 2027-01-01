import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { decodeHTML } from "entities";

const home = "https://showcase.xplorekaleidoscope.com/";
const approved = new Set([
  "", "templates/carpentry/", "templates/qiangang-windows/", "templates/truck-transport/",
  "products/rotaract/", "products/logistics/", "labs/apparel-store/",
].map((path) => home + path));

const hashes = new Set([
  "d8faae99080de0e96b328ac25a912aca905b3c98ba6530d1247a52399dd6599d",
  "d0fb9954b370e56198c968f1588bfa8735b004cddbad32efd5e9d6c4af53972b",
  "35e208c44a01509a3b5ac1c3790c674768d22e11cfc0a9acccafe8a1a5edd95a",
]);

const slugs = [
  "honest-diecut", "honest", "march-tangbao", "hongjia-birdnest", "yupinyuan-bento",
  "hongjia-brand", "yuan-guang-pcb", "consulting-chengce", "longtong-logistics",
  "guanghai-software", "taiyang-logistics", "qingyun-packaging", "esan-interior",
  "little-me-inventory", "little-me-owner-demo", "shengfengyang", "rui-cafe",
  "little-me-shop", "xk-shop-m1-r1-shop", "xk-shop-m1-r1-admin",
  "honest-die-cut", "hong-neng", "march-handmade-soup-dumplings", "hong-jia-bird-nest",
  "honbird", "chengce", "little-me", "rui-café",
];
const english = new RegExp("(?<![a-z0-9])(?:" + slugs.join("|").replaceAll("-", "[-_\\s]+") + ")(?![a-z0-9])", "i");
const chinese = /宏能興業|宏能|三月手工湯包|三月湯包|三月|宏家燕窩|宏家|御品[園园]|元[廣广]|澄策|隆通|[廣广]海|太[陽阳](?:國際|国际)?物流|青[雲云]|一森|[昇升][豐丰][陽阳]|[蕋蕊]咖啡|小[個个]子衣[櫥橱]/;

function decode(text) {
  for (let i = 0; i < 4; i++) {
    const previous = text;
    text = decodeHTML(text)
      .replace(/\\+u(?:\{([\da-f]{1,6})\}|([\da-f]{4}))|\\+x([\da-f]{2})/gi,
        (raw, long, short, byte) => {
          const code = parseInt(long ?? short ?? byte, 16);
          return code <= 0x10ffff ? String.fromCodePoint(code) : raw;
        })
      .replace(/\\+\//g, "/")
      .replace(/(?:%[\da-f]{2})+/gi, (part) => Buffer.from(part.replaceAll("%", ""), "hex").toString());
    if (previous === text) break;
  }
  return text.normalize("NFKC");
}

function scan(files, requireLinks) {
  const links = new Set();
  for (const [path, bytes] of files) {
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (hashes.has(hash)) throw Error(path + ": withdrawn image " + hash);
    for (const input of [path, bytes.toString()]) {
      const text = decode(input);
      const hit = chinese.exec(text) ?? english.exec(text);
      if (hit) throw Error(path + ": withdrawn " + hit[0]);
      for (const [url] of text.matchAll(/(?:\b[a-z][a-z\d+.-]*:)?\/\/showcase\.xplorekaleidoscope\.com(?![\w.-])[^\s<>"'\\\x60)]*/gi)) {
        if (!approved.has(url)) throw Error(path + ": unapproved " + url);
        links.add(url);
      }
    }
  }
  if (requireLinks && !links.size) throw Error("No Showcase URLs found");
  return [...links].sort();
}

export function checkFiles(files) {
  return scan(files, true);
}

const frontend = dirname(dirname(fileURLToPath(import.meta.url)));
export const sourceExclusions = Object.freeze(["src/lib/withdrawn-showcases.test.ts"]);

function* sourceFiles(path, expectedType) {
  const absolute = join(frontend, path);
  const stat = lstatSync(absolute);
  if (stat.isSymbolicLink()) throw Error(path + ": symbolic link");
  if (expectedType === "directory" && !stat.isDirectory()) throw Error(path + ": expected directory");
  if (stat.isDirectory()) {
    if (expectedType === "file") throw Error(path + ": expected file");
    for (const name of readdirSync(absolute)) yield* sourceFiles(path + "/" + name);
  } else {
    if (!stat.isFile()) throw Error(path + ": expected regular file");
    yield [path, readFileSync(absolute)];
  }
}

function* readSource() {
  yield* sourceFiles("src", "directory");
  yield* sourceFiles("public", "directory");
  yield* sourceFiles("next.config.ts", "file");
}

/** @param {Iterable<[string, string | Buffer]>} [files] */
export function checkSource(files = readSource()) {
  const included = Iterator.from(files).filter(([path]) => !sourceExclusions.includes(path));
  return scan(included, false);
}

function* filesIn(dir, skipCache = false) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (skipCache && entry.name === "cache") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* filesIn(path);
    else yield [path, readFileSync(path)];
  }
}

export async function checkNetwork(links, get = fetch) {
  for (const url of links) {
    const response = await get(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(15000) });
    if (response.status !== 200 || response.redirected) throw Error(url + " HTTP " + response.status);
    await response.arrayBuffer();
    console.log("GET 200", url);
  }
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { mode: { type: "string" }, network: { type: "boolean" } } });
  if (!["normal", "pages"].includes(values.mode)) throw Error("Expected --mode normal or --mode pages");
  const files = values.mode === "normal" ? [filesIn(".next", true), filesIn("public")] : [filesIn("out")];
  const links = checkFiles(files.values().flatMap((group) => group));
  console.log(values.mode, links);
  if (values.network) await checkNetwork(links);
}
