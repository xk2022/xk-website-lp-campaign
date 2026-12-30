import { expect, test } from "vitest";
import { metadata } from "./layout";

test("活動頁使用固定的正式網址並維持不索引、不追蹤", () => {
  const url = "https://web.xplorekaleidoscope.com/";
  expect(metadata.alternates).toStrictEqual({ canonical: url });
  expect(metadata.openGraph?.url).toBe(url);
  expect(metadata.robots).toStrictEqual({ index: false, follow: false });
});
