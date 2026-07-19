import { db } from "@/lib/db";
import CreationConsole from "@/components/CreationConsole";

export const dynamic = "force-dynamic";

// 落地页 = 创作台（Claude 式对话面板：自然语言发起 → 走后续流程）
export default async function HomePage() {
  const [entries, ips] = await Promise.all([
    db.entry.findMany({ orderBy: { createdAt: "asc" } }),
    db.iP.findMany({ where: { status: "active" } }),
  ]);
  return (
    <CreationConsole
      items={entries.map((e) => ({
        id: e.id,
        kind: e.kind,
        name: e.name,
        cover: e.cover ?? "🖼️",
        movement: e.movement,
        category: e.category,
        featured: e.featured,
        author: (e.meta as Record<string, string>)["作者"] ?? "",
      }))}
      ips={ips.map((i) => ({ id: i.id, name: i.name }))}
    />
  );
}
