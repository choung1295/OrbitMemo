import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Orbit Memo",
  description: "빠르고 단순한 노트 앱",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" data-theme="sage-green">
      <body>{children}</body>
    </html>
  );
}
