import "./globals.css";

export const metadata = {
  title: "内容监控工具原型",
  description: "多平台内容监控与AI选题分析原型"
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
