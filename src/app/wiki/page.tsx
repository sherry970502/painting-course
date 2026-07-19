import { db } from "@/lib/db";
import WikiBrowse from "@/components/WikiBrowse";

export const dynamic = "force-dynamic";

export default async function WikiPage() {
  const entries = await db.entry.findMany({ orderBy: { name: "asc" } });
  const items = entries.map((e) => {
    const meta = e.meta as Record<string, string>;
    return {
      id: e.id,
      kind: e.kind,
      name: e.name,
      cover: e.cover ?? "🖼️",
      movement: e.movement || meta["流派"] || "其他",
      category: e.category,
      author: meta["作者"] ?? "",
      sub: e.kind === "artist" ? meta["生卒"] ?? "" : meta["创作时间"] ?? "",
    };
  });
  return <WikiBrowse items={items} />;
}
