export const briefDisclosure = [
  "活動頁的需求整理工具只在目前頁面整理您輸入的品牌或專案名稱、對象、希望訪客採取的動作與補充說明，並可複製摘要。該頁的郵件連結只開啟您的郵件程式，不會把摘要自動寄出。",
  "本頁的本機整理、複製與 mailto 郵件連結皆不由頁面送出。只有您在自己的郵件程式中確認寄出後，我們才會收到信件。",
] as const;

export const privacyDetails = {
  controllerName: "Xplore Kaleidoscope",
  rightsContact: "system.xk2022@gmail.com",
  emailRetention: "來信內容保存至詢價或隱私權申請處理完成後 3 年，期滿後刪除。",
  version: "1.0",
  effectiveDate: null,
  processingRegion:
    "網站由 GitHub Pages 提供、來信由 Gmail 郵件服務處理，可能於境外伺服器處理",
} as const;

// 隱私權政策 1.0 已準備發布，正式推出時須先確認主站隱私頁可開啟，再推出活動頁連結。
export const showMainPrivacyLink: boolean = true;
export const mainPrivacyLink = {
  label: "隱私權政策",
  href: "https://www.xplorekaleidoscope.com/privacy",
} as const;
