import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  briefDisclosure,
  privacyDetails,
  showMainPrivacyLink,
} from "@/config/privacy";
import { PrivacyFooterLink } from "./privacy-footer-link";

describe("活動頁隱私揭露", () => {
  it("預設開啟且只輸出一個主站隱私權政策連結", () => {
    expect(showMainPrivacyLink).toBe(true);
    render(<PrivacyFooterLink />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link").textContent).toBe("隱私權政策");
  });

  it("明確停用時不輸出任何節點", () => {
    const { container } = render(<PrivacyFooterLink enabled={false} />);
    expect(container.childNodes).toHaveLength(0);
  });

  it("開啟時只輸出主官網隱私權政策連結", () => {
    render(<PrivacyFooterLink enabled={true} />);
    const link = screen.getByRole("link");
    expect(link.textContent).toBe("隱私權政策");
    expect(link).toHaveAttribute(
      "href",
      "https://www.xplorekaleidoscope.com/privacy",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("保留兩句核准的需求整理揭露", () => {
    expect(briefDisclosure).toStrictEqual([
      "活動頁的需求整理工具只在目前頁面整理您輸入的品牌或專案名稱、對象、希望訪客採取的動作與補充說明，並可複製摘要。該頁的郵件連結只開啟您的郵件程式，不會把摘要自動寄出。",
      "本頁的本機整理、複製與 mailto 郵件連結皆不由頁面送出。只有您在自己的郵件程式中確認寄出後，我們才會收到信件。",
    ]);
  });

  it("只保留主官網定稿欄位，生效日留空", () => {
    expect(privacyDetails).toStrictEqual({
      controllerName: "Xplore Kaleidoscope",
      rightsContact: "system.xk2022@gmail.com",
      emailRetention: "來信內容保存至詢價或隱私權申請處理完成後 3 年，期滿後刪除。",
      version: "1.0",
      effectiveDate: null,
      processingRegion:
        "網站由 GitHub Pages 提供、來信由 Gmail 郵件服務處理，可能於境外伺服器處理",
    });
  });
});
