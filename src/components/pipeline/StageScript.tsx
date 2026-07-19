"use client";
import { useState } from "react";
import { projectAction } from "@/lib/pollTask";
import { parseFeedback, checkCoverage, type ScriptVersion } from "@/lib/mockAI";
import type { StageProps } from "./types";

export default function StageScript({ project, setProject, dims, ips }: StageProps) {
  const creative = project.creative ?? {};
  const concepts = creative.concepts ?? [];
  const selectedConceptId = creative.selectedConceptId;
  const versions: ScriptVersion[] = creative.scriptVersions ?? [];

  const [localIp, setLocalIp] = useState(project.ipId ?? "");
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState("");
  const [understood, setUnderstood] = useState<string | null>(null);
  const [viewVer, setViewVer] = useState<number | null>(null);
  const [coverageErr, setCoverageErr] = useState<string[] | null>(null);

  const dimTitles: string[] = (project.config?.dimensions ?? []).map(
    (id: string) => dims.find((d) => d.id === id)?.title ?? id
  );

  async function act(action: string, payload?: any) {
    setBusy(action);
    const r = await projectAction(project.id, action, payload);
    setBusy("");
    return r;
  }

  // —— 3.1: AI 先出创意（IP 已在需求配置层选定，这里不再选 IP）——
  if (concepts.length === 0) {
    return (
      <div>
        <h2 className="font-serif text-lg mb-1">③ 剧本生产</h2>
        <p className="text-muted text-sm mb-4">
          由「{project.ip?.name ?? "AI 讲述人"}」讲述，AI 会先给出几个体裁/角度不同的创意，你再选。
        </p>
        <div className="card p-6 text-center">
          <div className="text-4xl mb-2">{project.ip?.avatar ?? "🎭"}</div>
          <div className="text-sm font-semibold">{project.ip?.name ?? "AI 讲述人"}</div>
          <p className="text-xs text-muted mt-1 mb-4">音色：{project.ip?.ttsVoice ?? "默认"}</p>
          <button
            className="btn btn-primary"
            disabled={busy === "genConcepts"}
            onClick={async () => {
              const { project: p } = await act("genConcepts", { ipId: project.ipId });
              setProject(p);
            }}
          >
            {busy === "genConcepts" ? "AI 生成创意中…" : "✨ 让 AI 生成创意"}
          </button>
        </div>
      </div>
    );
  }

  // —— 3.2: 已有创意，未选定 → 概念卡墙 ——
  if (!selectedConceptId) {
    return (
      <div>
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-serif text-lg">③ 剧本生产 · 选创意</h2>
          <button
            className="btn btn-ghost text-xs py-1.5"
            disabled={busy === "reroll"}
            onClick={async () => {
              const { project: p } = await act("reroll");
              setProject(p);
            }}
          >
            {busy === "reroll" ? "换一批中…" : "🎲 都不满意，换一批"}
          </button>
        </div>
        <p className="text-inksoft text-sm mb-4">从 {concepts.length} 个体裁/角度显著不同的创意里选一个。</p>
        <div className="grid md:grid-cols-2 gap-3">
          {concepts.map((c: any) => (
            <div key={c.id} className="card p-4 flex flex-col">
              <div className="flex items-center gap-2 mb-1">
                <span className="chip">{c.genre}</span>
              </div>
              <h3 className="font-serif text-base">{c.title}</h3>
              <p className="text-sm text-inksoft mt-1">{c.hook}</p>
              <div className="text-xs mt-3 space-y-1">
                <div><b>IP 定位：</b>{c.ipRole}</div>
                <div><b>开头钩子：</b>{c.opening}</div>
                <div><b>结尾设计：</b>{c.ending}</div>
              </div>
              <ol className="text-xs text-inksoft mt-2 list-decimal ml-4 space-y-0.5">
                {c.outline.map((o: string, i: number) => <li key={i}>{o}</li>)}
              </ol>
              <p className="reason mt-2">推荐理由：{c.reason}</p>
              <button
                className="btn btn-primary text-sm mt-3"
                disabled={busy === "selectConcept"}
                onClick={async () => {
                  const { project: p } = await act("selectConcept", { conceptId: c.id });
                  setProject(p);
                }}
              >
                选这个创意 →
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // —— 3.3: 反馈迭代 ——
  const shownVer = viewVer ?? versions[versions.length - 1]?.version;
  const script = versions.find((v) => v.version === shownVer) ?? versions[versions.length - 1];
  const latest = versions[versions.length - 1];
  const coverage = checkCoverage(latest, dimTitles);

  function submitFeedback() {
    const parsed = parseFeedback(feedback);
    setUnderstood(parsed.understood);
  }
  async function confirmFeedback() {
    const { project: p } = await act("iterateScript", { feedback });
    setProject(p);
    setFeedback("");
    setUnderstood(null);
    setViewVer(null);
  }

  async function lock() {
    setCoverageErr(null);
    const res = await fetch(`/api/projects/${project.id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "lockScript" }),
    });
    if (res.status === 409) {
      const { missing } = await res.json();
      setCoverageErr(missing);
      return;
    }
    const { project: p } = await res.json();
    setProject(p);
  }

  return (
    <div>
      <h2 className="font-serif text-lg mb-1">③ 剧本生产 · 反馈迭代</h2>
      <div className="grid md:grid-cols-2 gap-4 mt-3">
        {/* 左：当前剧本 */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="font-semibold text-sm">{script.title}</span>
            {versions.map((v) => (
              <button key={v.version} onClick={() => setViewVer(v.version)} className={`chip ${shownVer === v.version ? "!bg-accentsoft !text-accent !border-accent" : ""}`}>v{v.version}</button>
            ))}
          </div>
          <p className="reason mb-2">{script.note}</p>
          <div className="space-y-2 max-h-[360px] overflow-auto pr-1">
            {script.scenes.map((s) => (
              <div key={s.no} className="text-sm">
                <div className="font-semibold">第{s.no}场 · {s.heading}</div>
                <div className="text-inksoft">{s.lines}</div>
                {s.covers.length > 0 && <div className="text-[11px] text-ok mt-0.5">覆盖：{s.covers.join("、")}</div>}
              </div>
            ))}
          </div>
          {shownVer !== latest.version && (
            <button
              className="btn btn-ghost text-xs mt-3"
              onClick={async () => { const { project: p } = await act("rollbackScriptVersion", { version: shownVer }); setProject(p); setViewVer(null); }}
            >
              ↩ 回滚到 v{shownVer}（丢弃更新的版本）
            </button>
          )}
        </div>

        {/* 右：反馈 + 覆盖校验 */}
        <div className="space-y-3">
          {/* 知识点覆盖清单 */}
          <div className="card p-3">
            <div className="text-sm font-semibold mb-2">知识点覆盖校验</div>
            {dimTitles.map((t) => {
              const ok = latest.scenes.some((s) => s.covers.includes(t));
              return <div key={t} className={`text-sm flex items-center gap-2 ${ok ? "" : "text-bad"}`}>{ok ? "✅" : "⛔"} {t}</div>;
            })}
            {!coverage.ok && <p className="text-xs text-bad mt-1">铁律：表演形式不得丢弃必讲内容。缺失项需补齐才能定稿。</p>}
          </div>

          {/* 反馈框 */}
          <div className="card p-3">
            <div className="text-sm font-semibold mb-2">反馈迭代</div>
            <VoiceInput value={feedback} onChange={setFeedback} />
            {understood ? (
              <div className="mt-2">
                <div className="text-sm bg-accentsoft rounded-lg p-2">🤖 {understood}</div>
                <div className="flex gap-2 justify-end mt-2">
                  <button className="btn btn-ghost text-xs py-1" onClick={() => setUnderstood(null)}>重说</button>
                  <button className="btn btn-primary text-xs py-1" disabled={busy === "iterateScript"} onClick={confirmFeedback}>{busy === "iterateScript" ? "生成中…" : "确认并生成新版本"}</button>
                </div>
              </div>
            ) : (
              <button className="btn btn-primary text-sm mt-2 w-full" disabled={!feedback.trim()} onClick={submitFeedback}>提交反馈</button>
            )}
          </div>

          {coverageErr && (
            <div className="card p-3 text-sm" style={{ borderColor: "var(--bad)" }}>
              <div className="text-bad font-semibold">⛔ 无法定稿：以下必讲维度未被剧本覆盖</div>
              <div className="text-inksoft mt-1">{coverageErr.join("、")}</div>
              <div className="text-xs mt-1">请通过反馈让 AI 把这些内容补进剧本。</div>
            </div>
          )}

          <button className="btn btn-primary w-full" disabled={!coverage.ok || busy !== ""} onClick={lock}>
            ✅ 确认定稿，进入视觉分镜 →
          </button>
        </div>
      </div>
    </div>
  );
}

// 语音反馈：优先用浏览器 Web Speech API，不支持则降级为文字（方案 P0 允许降级）
function VoiceInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [rec, setRec] = useState(false);
  function startVoice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("当前浏览器不支持语音识别，请直接输入文字反馈（MVP 降级）。");
      return;
    }
    const r = new SR();
    r.lang = "zh-CN";
    r.onresult = (e: any) => onChange(value + e.results[0][0].transcript);
    r.onend = () => setRec(false);
    r.start();
    setRec(true);
  }
  return (
    <div>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} placeholder="例如：第二场太长了，精简一点；开头再加个悬念…" className="w-full text-sm" />
      <button type="button" onClick={startVoice} className={`chip mt-1 ${rec ? "!bg-accent !text-white" : ""}`}>
        {rec ? "🎤 聆听中…" : "🎤 语音输入"}
      </button>
    </div>
  );
}
