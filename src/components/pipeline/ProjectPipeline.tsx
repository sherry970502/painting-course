"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PIPELINE, pipelineStepOf, STAGE_LABELS, type PipelineKey } from "@/lib/stateMachine";
import { projectAction } from "@/lib/pollTask";
import type { Project, DimLite, IP, Entry, StageProps } from "./types";
import StageConfig from "./StageConfig";
import StageKnowledge from "./StageKnowledge";
import StageScript from "./StageScript";
import StageVisual from "./StageVisual";
import StageAssemble from "./StageAssemble";

export default function ProjectPipeline({
  initialProject,
  entry,
  dims,
  ips,
}: {
  initialProject: Project;
  entry: Entry;
  dims: DimLite[];
  ips: IP[];
}) {
  const router = useRouter();
  const [project, setProject] = useState<Project>(initialProject);
  const [rollback, setRollback] = useState<{ key: PipelineKey; label: string; impact: any } | null>(null);
  const [rolling, setRolling] = useState(false);

  const step = pipelineStepOf(project.stage);

  async function reload() {
    const res = await fetch(`/api/projects/${project.id}`);
    const { project: p } = await res.json();
    setProject(p);
  }

  async function requestRollback(target: PipelineKey, targetIdx: number) {
    if (targetIdx >= step) return; // 只能回退到更早的步骤
    // 预演影响范围（后端计算），先不落地
    const { analyzeRollback } = await import("@/lib/stateMachine");
    const impact = analyzeRollback(project.stage, target);
    setRollback({ key: target, label: PIPELINE[targetIdx].label, impact });
  }

  async function confirmRollback() {
    if (!rollback) return;
    setRolling(true);
    await projectAction(project.id, "rollbackTo", { pipeline: rollback.key });
    setRollback(null);
    // 回退到「需求配置 / 知识点」时，交给服务端重新分流到对话画布
    if (rollback.key === "config" || rollback.key === "knowledge") {
      router.refresh();
      return;
    }
    await reload();
    setRolling(false);
  }

  const stageProps: StageProps = { project, setProject, reload, entry, dims, ips };

  return (
    <div className="max-w-4xl mx-auto px-8 py-8">
      {/* 顶部 */}
      <div className="flex items-center justify-between mb-1">
        <Link href="/workspace" className="text-sm text-inksoft hover:text-accent">← 工作台</Link>
        <span className="chip">{STAGE_LABELS[project.stage] ?? project.stage}</span>
      </div>
      <div className="flex items-center gap-2.5 mb-5">
        <span className="text-2xl">{project.ip?.avatar ?? entry.cover}</span>
        <div>
          <h1 className="font-serif text-lg leading-tight">{project.title}</h1>
          <div className="text-[11px] text-inksoft">
            主题：{entry.name}{project.ip ? ` · IP：${project.ip.name}` : ""}
          </div>
        </div>
      </div>

      {/* 流水线 stepper */}
      <div className="flex items-center mb-6">
        {PIPELINE.map((pl, i) => {
          const done = i < step;
          const current = i === step;
          const clickable = i < step;
          return (
            <div key={pl.key} className="flex items-center flex-1 last:flex-none">
              <button
                onClick={() => clickable && requestRollback(pl.key, i)}
                disabled={!clickable}
                title={clickable ? "点击回到此阶段修改（会提示影响范围）" : ""}
                className={`flex flex-col items-center gap-1 ${clickable ? "cursor-pointer" : "cursor-default"}`}
              >
                <span
                  className="w-8 h-8 rounded-full grid place-items-center text-sm font-bold border-2 transition"
                  style={{
                    background: done ? "var(--accent)" : current ? "var(--paper2)" : "var(--paper2)",
                    color: done ? "#fff" : current ? "var(--accent)" : "var(--ink-soft)",
                    borderColor: done || current ? "var(--accent)" : "var(--line)",
                  }}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span className={`text-[11px] ${current ? "text-accent font-semibold" : "text-inksoft"}`}>{pl.label}</span>
              </button>
              {i < PIPELINE.length - 1 && (
                <div className="flex-1 h-0.5 mx-1 -mt-4" style={{ background: i < step ? "var(--accent)" : "var(--line)" }} />
              )}
            </div>
          );
        })}
      </div>

      {/* 当前阶段面板 */}
      <div>
        {step === 0 && <StageConfig {...stageProps} />}
        {step === 1 && <StageKnowledge {...stageProps} />}
        {step === 2 && <StageScript {...stageProps} />}
        {step === 3 && <StageVisual {...stageProps} />}
        {step === 4 && <StageAssemble {...stageProps} />}
      </div>

      {/* 回改影响提示弹窗（铁律 4：最低凝固层原则）*/}
      {rollback && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setRollback(null)}>
          <div className="card p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-serif text-lg mb-2">回到「{rollback.label}」修改？</h3>
            {rollback.impact.invalidated.length === 0 ? (
              <p className="text-sm text-inksoft">此操作不会影响任何下游产物。</p>
            ) : (
              <>
                <p className="text-sm text-inksoft mb-2">以下下游产物将失效并需要重做：</p>
                <ul className="text-sm space-y-1 mb-3">
                  {rollback.impact.invalidated.map((x: string) => (
                    <li key={x} className="flex gap-2">
                      <span className="text-bad">✕</span> {x}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-warn">预计重做成本约 {rollback.impact.estimateMin} 分钟。</p>
              </>
            )}
            <div className="flex gap-2 justify-end mt-5">
              <button className="btn btn-ghost" onClick={() => setRollback(null)}>取消</button>
              <button className="btn btn-primary" onClick={confirmRollback} disabled={rolling}>
                {rolling ? "处理中…" : "确认回改"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
