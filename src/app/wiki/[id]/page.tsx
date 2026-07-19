import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import EntryClient from "@/components/EntryClient";

export const dynamic = "force-dynamic";

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await db.entry.findUnique({
    where: { id },
    include: { dimensions: { include: { variants: true }, orderBy: { order: "asc" } } },
  });
  if (!entry) notFound();

  // 按大类(group)分组，组内为小类(维度)
  const order: string[] = [];
  entry.dimensions.forEach((d) => { if (!order.includes(d.group)) order.push(d.group); });
  const groups = order.map((g) => ({
    name: g,
    dims: entry.dimensions
      .filter((d) => d.group === g)
      .map((d) => ({
        id: d.id,
        title: d.title,
        empty: d.variants.length === 0,
        variants: d.variants.map((v) => ({ id: v.id, type: v.variantType, content: v.content, source: v.source })),
      })),
  }));

  return (
    <EntryClient
      entry={{
        id: entry.id,
        kind: entry.kind,
        name: entry.name,
        cover: entry.cover ?? "🖼️",
        movement: entry.movement || (entry.meta as Record<string, string>)["流派"] || "其他",
        meta: entry.meta as Record<string, string>,
      }}
      groups={groups}
    />
  );
}
