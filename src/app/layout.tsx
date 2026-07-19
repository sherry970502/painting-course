import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { db, CURRENT_USER_ID } from "@/lib/db";

export const metadata: Metadata = {
  title: "讲名画 · AI 员工",
  description: "从想讲一幅画到成片发布，全程一个产品内完成",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const unread = await db.notification
    .count({ where: { userId: CURRENT_USER_ID, read: false } })
    .catch(() => 0);

  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full">
        <div className="flex min-h-screen">
          <Sidebar unread={unread} />
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </body>
    </html>
  );
}
