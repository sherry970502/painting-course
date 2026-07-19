import { NextResponse } from "next/server";
import { db, CURRENT_USER_ID } from "@/lib/db";
import {
  genConcepts,
  genScript,
  parseFeedback,
  checkCoverage,
  genCostumeProps,
  genStoryboard,
  PLATFORMS,
  type ScriptVersion,
  type Shot,
} from "@/lib/mockAI";
import { analyzeRollback, ROLLBACK_STAGE, type PipelineKey } from "@/lib/stateMachine";

// 统一的 Project 动作入口：所有阶段推进 / 回改都走这里，集中管理状态机。
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action, payload } = await req.json();
  const project = await db.project.findUnique({ where: { id }, include: { ip: true } });
  if (!project) return NextResponse.json({ error: "not found" }, { status: 404 });

  const config = (project.config as any) ?? {};
  const creative = (project.creative as any) ?? {};
  const visual = (project.visual as any) ?? {};
  const entry = await db.entry.findUnique({
    where: { id: project.entryId },
    include: { dimensions: { include: { variants: true }, orderBy: { order: "asc" } } },
  });
  const dimTitle = (dimId: string) => entry?.dimensions.find((d) => d.id === dimId)?.title ?? dimId;

  let data: any = {};

  switch (action) {
    // Step 1 需求配置：投放/受众/目标/调性/时长/语言 + 讲述人 IP
    case "saveConfig": {
      const p = payload as Record<string, any>;
      data = {
        config: {
          ...config,
          platform: p.platform,
          aspect: p.aspect,
          audience: p.audience,
          duration: p.duration,
          goal: p.goal,
          tone: p.tone,
          language: p.language,
          focus: p.focus,
          brief: p.brief,
        },
        ipId: p.ipId ?? project.ipId,
        stage: "configured",
      };
      break;
    }

    // Step 2 知识点：AI 依据配置筛选的维度 + 版本 + 权重（调整 WikiBank 后落定）
    case "setKnowledge": {
      const p = payload as {
        dimensions: string[];
        weights: Record<string, number>;
        dimensionVersions: Record<string, string>;
      };
      data = {
        config: { ...config, dimensions: p.dimensions, weights: p.weights, dimensionVersions: p.dimensionVersions },
        stage: "knowledge_set",
      };
      break;
    }

    case "selectIp":
      data = { ipId: payload.ipId };
      break;

    case "genConcepts": {
      const ip = await db.iP.findUnique({ where: { id: project.ipId ?? payload.ipId } });
      const dimTitles: string[] = (config.dimensions ?? []).map(dimTitle);
      const concepts = genConcepts(entry?.name ?? "", ip?.name ?? "IP", dimTitles);
      data = {
        ipId: project.ipId ?? payload.ipId,
        creative: { ...creative, concepts, selectedConceptId: null, scriptVersions: [] },
        stage: "scripting",
      };
      break;
    }

    case "reroll": {
      const ip = await db.iP.findUnique({ where: { id: project.ipId ?? "" } });
      const dimTitles: string[] = (config.dimensions ?? []).map(dimTitle);
      const concepts = genConcepts((entry?.name ?? "") + Date.now(), ip?.name ?? "IP", dimTitles);
      data = { creative: { ...creative, concepts } };
      break;
    }

    case "selectConcept": {
      const concept = (creative.concepts ?? []).find((c: any) => c.id === payload.conceptId);
      const dimTitles: string[] = (config.dimensions ?? []).map(dimTitle);
      const v1 = genScript(concept, dimTitles);
      data = {
        creative: { ...creative, selectedConceptId: payload.conceptId, scriptVersions: [v1] },
      };
      break;
    }

    case "iterateScript": {
      const parsed = parseFeedback(payload.feedback);
      const concept = (creative.concepts ?? []).find((c: any) => c.id === creative.selectedConceptId);
      const versions: ScriptVersion[] = creative.scriptVersions ?? [];
      const prev = versions[versions.length - 1];
      const dimTitles: string[] = (config.dimensions ?? []).map(dimTitle);
      const next = genScript(concept, dimTitles, prev, parsed.understood);
      data = {
        creative: { ...creative, scriptVersions: [...versions, next], lastFeedback: parsed },
      };
      break;
    }

    case "rollbackScriptVersion": {
      const versions: ScriptVersion[] = creative.scriptVersions ?? [];
      const kept = versions.filter((v) => v.version <= payload.version);
      data = { creative: { ...creative, scriptVersions: kept } };
      break;
    }

    case "lockScript": {
      const versions: ScriptVersion[] = creative.scriptVersions ?? [];
      const latest = versions[versions.length - 1];
      const dimTitles: string[] = (config.dimensions ?? []).map(dimTitle);
      const cov = checkCoverage(latest, dimTitles);
      if (!cov.ok)
        return NextResponse.json({ error: "coverage", missing: cov.missing }, { status: 409 });
      // 进入视觉阶段：生成服化道
      const costumeProps = genCostumeProps(project.ip?.name ?? "IP");
      data = { stage: "visual_confirming", visual: { ...visual, costumeProps, storyboard: [] } };
      break;
    }

    case "regenCostume": {
      const cp = genCostumeProps((project.ip?.name ?? "IP") + Math.random().toString(36).slice(2, 5));
      const which = payload.which as "costume" | "scene" | "props";
      data = { visual: { ...visual, costumeProps: { ...visual.costumeProps, [which]: cp[which] } } };
      break;
    }

    case "genStoryboard": {
      const versions: ScriptVersion[] = creative.scriptVersions ?? [];
      const latest = versions[versions.length - 1];
      const targetSec = PLATFORMS[config.platform]?.sec ?? 60;
      const storyboard = genStoryboard(latest, targetSec);
      data = { visual: { ...visual, storyboard } };
      break;
    }

    case "updateShot": {
      const sb: Shot[] = visual.storyboard ?? [];
      const next = sb.map((s) => (s.shot === payload.shot ? { ...s, ...payload.patch } : s));
      data = { visual: { ...visual, storyboard: next } };
      break;
    }

    case "setSolution": {
      const sb: Shot[] = visual.storyboard ?? [];
      const shots: number[] = payload.shots;
      const next = sb.map((s) => (shots.includes(s.shot) ? { ...s, solution: payload.solution } : s));
      data = { visual: { ...visual, storyboard: next } };
      break;
    }

    case "lockStoryboard":
      data = { stage: "storyboard_locked" };
      break;

    case "savePrivate":
      data = {
        stage: "private",
        publish: { visibility: "private", reviewStatus: null, linkedEntryIds: [] },
      };
      await db.notification.create({
        data: {
          userId: CURRENT_USER_ID,
          kind: "render_done",
          title: "成片已保存到「我的成片」",
          body: `《${project.title}》已私有保存，可在我的资产中查看。`,
          link: `/workspace/${project.id}`,
        },
      });
      break;

    case "rollbackTo": {
      const target = payload.pipeline as PipelineKey;
      const impact = analyzeRollback(project.stage, target);
      // 清理下游产物
      const clear: any = {};
      const order: PipelineKey[] = ["config", "knowledge", "script", "visual", "assemble"];
      const tgtIdx = order.indexOf(target);
      if (tgtIdx < order.indexOf("assemble")) clear.output = null;
      if (tgtIdx < order.indexOf("visual")) clear.visual = { costumeProps: null, storyboard: [] };
      if (tgtIdx < order.indexOf("script")) clear.creative = { concepts: [], selectedConceptId: null, scriptVersions: [] };
      if (tgtIdx < order.indexOf("knowledge"))
        clear.config = { platform: config.platform, aspect: config.aspect, audience: config.audience };
      data = { ...clear, stage: ROLLBACK_STAGE[target] };
      await db.project.update({ where: { id }, data });
      return NextResponse.json({ ok: true, impact });
    }

    default:
      return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }

  const updated = await db.project.update({ where: { id }, data, include: { ip: true } });
  return NextResponse.json({ ok: true, project: updated });
}
