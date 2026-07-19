import { db, CURRENT_USER_ID } from "@/lib/db";
import { notFound } from "next/navigation";
import CanvasWorkspace from "@/components/canvas/CanvasWorkspace";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await db.project.findUnique({ where: { id }, include: { ip: true } });
  if (!project) notFound();

  const [entry, ips] = await Promise.all([
    db.entry.findUnique({
      where: { id: project.entryId },
      include: {
        dimensions: {
          orderBy: { order: "asc" },
          include: {
            variants: {
              where: { OR: [{ ownerUid: null }, { ownerUid: CURRENT_USER_ID }] },
            },
          },
        },
      },
    }),
    db.iP.findMany({ orderBy: { status: "asc" } }),
  ]);

  const dims =
    entry?.dimensions.map((d) => ({
      id: d.id,
      title: d.title,
      group: d.group,
      variants: d.variants.map((v) => ({ id: v.id, type: v.variantType, content: v.content })),
    })) ?? [];

  const plainProject = JSON.parse(JSON.stringify(project));
  const entryLite = { id: entry!.id, name: entry!.name, cover: entry!.cover ?? "🖼️", kind: entry!.kind };
  const ipsLite = ips.map((ip) => ({
    id: ip.id,
    name: ip.name,
    avatar: ip.avatar,
    personality: ip.personality,
    tags: ip.tags as any,
    ttsVoice: ip.ttsVoice,
    sample: ip.sample ?? "",
    status: ip.status,
  }));

  // 全流程走对话画布
  return <CanvasWorkspace initialProject={plainProject} entry={entryLite} dims={dims} ips={ipsLite} />;
}
