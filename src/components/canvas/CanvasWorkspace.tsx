"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PIPELINE, pipelineStepOf } from "@/lib/stateMachine";
import { projectAction, pollTask } from "@/lib/pollTask";
import {
  summarizeConfig, applyConfigCommand, isAdvanceIntent,
  recommendKnowledge, applyKnowledgeFeedback, SOLUTIONS, PLATFORMS, type KnowledgeRec,
} from "@/lib/mockAI";
import ConfigArtifact from "./ConfigArtifact";
import KnowledgeArtifact from "./KnowledgeArtifact";
import ScriptArtifact from "./ScriptArtifact";
import VisualArtifact from "./VisualArtifact";
import AssembleArtifact, { BGMS } from "./AssembleArtifact";
import type { Project, DimLite, IP, Entry } from "../pipeline/types";

type Msg = { role: "user" | "ai"; text: string };
type Phase = "config" | "knowledge" | "script" | "visual" | "assemble";
const CN_NUM: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8 };
const STEP_OF: Record<Phase, number> = { config: 0, knowledge: 1, script: 2, visual: 3, assemble: 4 };

export default function CanvasWorkspace({ initialProject, entry, dims, ips }: { initialProject: Project; entry: Entry; dims: DimLite[]; ips: IP[]; }) {
  const router = useRouter();
  const ipsMini = ips.map((i) => ({ id: i.id, name: i.name }));
  const ipsArt = ips.map((i) => ({ id: i.id, name: i.name, avatar: i.avatar }));
  const dimInputOf = (dd: DimLite[]) => dd.map((d) => ({ id: d.id, title: d.title, group: d.group, hasContent: d.variants.length > 0 }));
  const dimInput = dimInputOf(dims);
  const phaseOfStage = (s: string): Phase => (["config", "knowledge", "script", "visual", "assemble"][pipelineStepOf(s)] ?? "config") as Phase;

  const initConfig = initialProject.config?.platform
    ? initialProject.config
    : { platform: "douyin", aspect: "9:16", audience: "general", duration: "mid", goal: "popularize", tone: "light", language: "中文", ipId: initialProject.ipId ?? ips[0]?.id, focus: "" };

  const [project, setProject] = useState(initialProject);
  const [config, setConfig] = useState<any>(initConfig);
  const [dimData, setDimData] = useState<DimLite[]>(dims);
  const [versionSel, setVersionSel] = useState<Record<string, string>>({});
  const [recs, setRecs] = useState<KnowledgeRec[] | null>(pipelineStepOf(initialProject.stage) >= 1 ? recommendKnowledge(dimInput, initConfig.audience, initConfig.goal).recs : null);
  const [creative, setCreative] = useState<any>(initialProject.creative ?? {});
  const [visual, setVisual] = useState<any>(initialProject.visual ?? {});
  const [output, setOutput] = useState<any>(initialProject.output ?? { bgm: "古典弦乐", subtitle: true });
  const [progress, setProgress] = useState(0);
  const variantsOf = Object.fromEntries(dimData.map((d) => [d.id, d.variants]));

  const [messages, setMessages] = useState<Msg[]>(() => {
    const ph = phaseOfStage(initialProject.stage);
    if (ph === "assemble") return [{ role: "ai", text: "分镜锁定了。选好 BGM/字幕就点「生成成片」，或在这儿说「换成氛围电子」。" }];
    if (ph === "visual") return [{ role: "ai", text: "剧本定稿。服化道和分镜方案在右边——要换造型/场景，或某镜换方案，直接说或点一下，满意就「锁定分镜」。" }];
    if (ph === "script") {
      if (initialProject.creative?.selectedConceptId) return [{ role: "ai", text: "剧本初稿在右边。要改直接说（如「第二场太长」），满意就说「定稿」。" }];
      if (initialProject.creative?.concepts?.length) return [{ role: "ai", text: "我出了几个创意（右边），选一个，或说「换一批」。" }];
      return [{ role: "ai", text: "知识点定了，我来出几个创意…" }];
    }
    if (ph === "knowledge") {
      const { summary } = recommendKnowledge(dimInput, initConfig.audience, initConfig.goal);
      return [{ role: "ai", text: `${summary}\n右边是我选的知识点和内容。要多讲/少讲什么、加维度或改内容都行，满意就说「下一步」。` }];
    }
    return [{ role: "ai", text: `我按你的描述配好了 👉 ${summarizeConfig(initConfig, ipsMini)}\n要改直接说，比如「改成横屏」「换个幽默的讲述人」；满意就说「下一步」。` }];
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  const [activePhase, setActivePhase] = useState<Phase>(phaseOfStage(initialProject.stage));

  const phase = activePhase;
  const reached = pipelineStepOf(project.stage);
  const pushAI = (text: string) => setMessages((m) => [...m, { role: "ai", text }]);
  const scriptDimTitles: string[] = (project.config?.dimensions ?? []).map((id: string) => dimData.find((d) => d.id === id)?.title ?? id);
  const targetSec = PLATFORMS[config.platform]?.sec ?? 60;
  const ttsVoice = project.ip?.ttsVoice ?? ips.find((i) => i.id === project.ipId)?.ttsVoice ?? "默认音色";

  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return; didInit.current = true;
    const ph = phaseOfStage(project.stage);
    if (ph === "script" && (creative.concepts?.length ?? 0) === 0) ensureConcepts();
    if (ph === "visual" && (visual.storyboard?.length ?? 0) === 0) ensureStoryboard(project);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function ensureConcepts() {
    setBusy(true);
    const res = await projectAction(project.id, "genConcepts", { ipId: project.ipId });
    if (res?.project) { setProject(res.project); setCreative(res.project.creative ?? {}); pushAI(`我出了 ${res.project.creative?.concepts?.length ?? 0} 个不同角度的创意，选一个（右边点「选」，或说「第二个」）；都不满意说「换一批」。`); }
    setBusy(false);
  }
  async function ensureStoryboard(p: Project) {
    if ((p.visual?.storyboard?.length ?? 0) > 0) { setVisual(p.visual); return; }
    const res = await projectAction(p.id, "genStoryboard");
    if (res?.project) { setProject(res.project); setVisual(res.project.visual ?? {}); }
  }

  async function commitConfig() {
    const res = await projectAction(project.id, "saveConfig", { ...config });
    if (!res?.project) { pushAI("⚠️ 保存失败，请回「工作台」重新发起。"); return; }
    const { recs: r, summary } = recommendKnowledge(dimInputOf(dimData), config.audience, config.goal);
    setRecs(r); setProject(res.project); setActivePhase("knowledge");
    pushAI(`好，配置定了。${summary}\n右边是我选的知识点和内容。要多讲/少讲、加维度或改内容都行，满意就说「下一步」。`);
  }
  async function commitKnowledge() {
    if (!recs) return;
    const sel = recs.filter((r) => r.selected);
    if (sel.length === 0) { pushAI("至少留一个知识点吧～"); return; }
    const kw = (r: KnowledgeRec) => (r.key ? 2 : 1);
    const totalW = sel.reduce((a, r) => a + kw(r), 0) || 1;
    const weights: Record<string, number> = {};
    sel.forEach((r) => (weights[r.id] = Math.round((kw(r) / totalW) * 100)));
    const res = await projectAction(project.id, "setKnowledge", { dimensions: sel.map((r) => r.id), weights, dimensionVersions: versionSel });
    if (!res?.project) { pushAI("⚠️ 保存失败。"); return; }
    setProject(res.project); setActivePhase("script"); pushAI("知识点定了，我来出几个创意…");
    const gc = await projectAction(project.id, "genConcepts", { ipId: res.project.ipId });
    if (gc?.project) { setProject(gc.project); setCreative(gc.project.creative ?? {}); pushAI(`我出了 ${gc.project.creative?.concepts?.length ?? 0} 个不同角度的创意，选一个（右边），都不满意说「换一批」。`); }
  }
  async function pickConcept(id: string) {
    const res = await projectAction(project.id, "selectConcept", { conceptId: id });
    if (res?.project) { setProject(res.project); setCreative(res.project.creative ?? {}); pushAI("好，按这个创意生成了初稿（右边）。要改直接说，满意就说「定稿」。"); }
  }
  async function reroll() {
    const res = await projectAction(project.id, "reroll");
    if (res?.project) { setProject(res.project); setCreative(res.project.creative ?? {}); pushAI("换了一批创意，再看看右边。"); }
  }
  async function iterate(text: string) {
    const res = await projectAction(project.id, "iterateScript", { feedback: text });
    if (res?.project) { setProject(res.project); setCreative(res.project.creative ?? {}); const u = res.project.creative?.lastFeedback?.understood; pushAI(`${u ? u + " " : ""}已生成新版本，看右边。满意就说「定稿」。`); }
  }
  async function lockScript() {
    const r = await fetch(`/api/projects/${project.id}/action`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "lockScript" }) });
    if (r.status === 409) { const { missing } = await r.json(); pushAI(`还不能定稿，这些必讲知识点还没覆盖：${missing.join("、")}。左边说一句让我补进剧本。`); return; }
    const { project: p } = await r.json();
    if (!p) { pushAI("⚠️ 定稿失败。"); return; }
    setProject(p); setVisual(p.visual ?? {}); setActivePhase("visual");
    pushAI("剧本定稿。我把服化道和分镜方案都排好了，右边看总览——要换造型/场景、某镜换方案，直接说或点一下，满意就「锁定分镜」。");
    await ensureStoryboard(p);
  }
  async function regenCostume(which: string) {
    const res = await projectAction(project.id, "regenCostume", { which });
    if (res?.project) { setProject(res.project); setVisual(res.project.visual ?? {}); pushAI(`已更换${which === "costume" ? "造型" : which === "scene" ? "场景" : "道具"}。`); }
  }
  async function setSolution(shots: number[], solution: string) {
    const res = await projectAction(project.id, "setSolution", { shots, solution });
    if (res?.project) { setProject(res.project); setVisual(res.project.visual ?? {}); }
  }
  async function lockStoryboard() {
    const res = await projectAction(project.id, "lockStoryboard");
    if (!res?.project) { pushAI("⚠️ 锁定失败。"); return; }
    setProject(res.project); setActivePhase("assemble");
    pushAI("分镜锁定。选好 BGM/字幕就点「生成成片」，我来渲染。");
  }
  async function startRender() {
    setProgress(0);
    const res = await fetch(`/api/projects/${project.id}/render`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bgm: output.bgm, subtitle: output.subtitle, ttsVoice }) });
    const { taskId } = await res.json();
    setProject((p) => ({ ...p, stage: "rendering" }));
    await pollTask(taskId, setProgress);
    const pr = await (await fetch(`/api/projects/${project.id}`)).json();
    if (pr.project) { setProject(pr.project); setOutput(pr.project.output ?? output); }
    pushAI("成片渲染完成 🎬 右边预览，满意就点「保存到我的成片」。");
  }
  async function savePrivate() {
    const res = await projectAction(project.id, "savePrivate");
    if (res?.project) { setProject(res.project); pushAI("已保存到「我的成片」🎉 可在「我的资产」查看。"); }
  }

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    setMessages((m) => [...m, { role: "user", text: t }]); setInput(""); setBusy(true);
    try {
      if (phase === "config") {
        if (isAdvanceIntent(t)) await commitConfig();
        else { const { config: c, reply } = applyConfigCommand(config, t, ipsMini); setConfig(c); pushAI(reply); }
      } else if (phase === "knowledge") {
        if (isAdvanceIntent(t)) await commitKnowledge();
        else if (recs) {
          if (/采用推荐|重新推荐|重来|默认/.test(t)) { const { recs: fresh } = recommendKnowledge(dimInputOf(dimData), config.audience, config.goal); setRecs(fresh); pushAI("已恢复为 AI 推荐。"); }
          else { const { recs: next, note } = applyKnowledgeFeedback(recs, t); setRecs(next); pushAI(note); }
        }
      } else if (phase === "script") {
        if (!creative.selectedConceptId) {
          if (/换一批|都不满意|重来/.test(t)) await reroll();
          else {
            const m = t.match(/第?\s*([一二三四五六七八1-8])\s*个?/);
            const idx = m ? (CN_NUM[m[1]] ?? parseInt(m[1])) : NaN;
            const cs = creative.concepts ?? [];
            const pick = !isNaN(idx) && cs[idx - 1] ? cs[idx - 1] : cs.find((c: any) => t.includes(c.title));
            if (pick) await pickConcept(pick.id); else pushAI("点右边一张卡选，或说「第二个」「换一批」。");
          }
        } else {
          if (isAdvanceIntent(t) || /定稿|锁定|完成/.test(t)) await lockScript(); else await iterate(t);
        }
      } else if (phase === "visual") {
        if (isAdvanceIntent(t) || /锁定分?镜/.test(t)) await lockStoryboard();
        else if (/换.*(造型|形象)/.test(t)) await regenCostume("costume");
        else if (/换.*场景/.test(t)) await regenCostume("scene");
        else if (/换.*道具/.test(t)) await regenCostume("props");
        else {
          const m = t.match(/第?\s*([一二三四五六七八1-8])\s*镜/);
          const sol = SOLUTIONS.find((s) => t.includes(s.label) || t.includes(s.label.replace("动画", "")));
          if (m && sol) { const idx = CN_NUM[m[1]] ?? parseInt(m[1]); await setSolution([idx], sol.key); pushAI(`已把第 ${idx} 镜设为「${sol.label}」。`); }
          else pushAI("可以说「换个场景」「第3镜用3D」，或点右边直接调；满意说「锁定分镜」。");
        }
      } else {
        // assemble
        if (project.stage === "storyboard_locked") {
          if (/生成|渲染|开始/.test(t) || isAdvanceIntent(t)) await startRender();
          else { const b = BGMS.find((x) => t.includes(x)); if (b) { setOutput((o: any) => ({ ...o, bgm: b })); pushAI(`BGM 换成「${b}」。`); } else if (/字幕/.test(t)) { setOutput((o: any) => ({ ...o, subtitle: !/关|不要|去掉/.test(t) })); pushAI("字幕设置已更新。"); } else pushAI("说「生成成片」开始渲染，或「换成氛围电子」调 BGM。"); }
        } else if (project.stage === "rendered") {
          if (/保存|私有|完成/.test(t) || isAdvanceIntent(t)) await savePrivate();
          else { const b = BGMS.find((x) => t.includes(x)); if (b) { setOutput((o: any) => ({ ...o, bgm: b })); pushAI(`BGM 换成「${b}」。`); } else pushAI("满意就说「保存到我的成片」。"); }
        } else pushAI("已完成～去「我的资产」看看吧。");
      }
    } finally { setBusy(false); }
  }

  async function onNext() {
    if (busy) return;
    setBusy(true);
    try {
      if (phase === "config") await commitConfig();
      else if (phase === "knowledge") await commitKnowledge();
      else if (phase === "script") await lockScript();
      else if (phase === "visual") await lockStoryboard();
      else if (phase === "assemble") {
        if (project.stage === "storyboard_locked") await startRender();
        else if (project.stage === "rendered") await savePrivate();
        else router.push("/assets");
      }
    } finally { setBusy(false); }
  }

  async function onSaveEdit(dimId: string, content: string) {
    const res = await fetch("/api/variants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dimensionId: dimId, content, audience: config.audience }) });
    const { variant } = await res.json();
    if (!variant) return;
    setDimData((dd) => dd.map((d) => (d.id === dimId ? { ...d, variants: [...d.variants, variant] } : d)));
    setVersionSel((vs) => ({ ...vs, [dimId]: "user" }));
    pushAI(`已保存「${dimData.find((d) => d.id === dimId)?.title}」的我的版本。`);
  }
  async function onAddDim(group: string, title: string, content: string) {
    const res = await fetch(`/api/entries/${entry.id}/dimension`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, group, content }) });
    const { dim } = await res.json();
    if (!dim) return;
    setDimData((dd) => [...dd, dim]);
    setRecs((rs) => [...(rs ?? []), { id: dim.id, title: dim.title, group: dim.group, selected: true, key: false, weight: 10, reason: "你新增的维度" }]);
    setVersionSel((vs) => ({ ...vs, [dim.id]: dim.variants[0]?.type ?? "user" }));
    pushAI(`已新增维度「${dim.title}」并选入本期。`);
  }

  function voice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert("当前浏览器不支持语音识别，请直接输入。"); return; }
    const r = new SR(); r.lang = "zh-CN";
    r.onresult = (e: any) => setInput((x) => x + e.results[0][0].transcript);
    r.onend = () => setRec(false);
    r.start(); setRec(true);
  }

  const selCount = recs?.filter((r) => r.selected).length ?? 0;
  const titles: Record<Phase, string> = { config: "① 需求配置", knowledge: "② 知识点", script: "③ 剧本生产", visual: "④ 视觉分镜", assemble: "⑤ 组装成片" };
  const hint = phase === "config" ? "左边说一句就能改"
    : phase === "knowledge" ? `已选 ${selCount} 个 · 左边说「多讲技法」这类来调`
    : phase === "script" ? (creative.selectedConceptId ? "左边说一句就能改剧本" : "选一个创意，或说「换一批」")
    : phase === "visual" ? "对结果说改：换场景、某镜换方案"
    : "选好 BGM/字幕，生成成片";
  let nextLabel = "下一步 →"; let showNext = true;
  if (phase === "script") { nextLabel = "定稿 →"; showNext = !!creative.selectedConceptId; }
  else if (phase === "visual") nextLabel = "锁定分镜 →";
  else if (phase === "assemble") {
    if (project.stage === "storyboard_locked") nextLabel = "生成成片";
    else if (project.stage === "rendered") nextLabel = "保存到我的成片";
    else if (project.stage === "private") nextLabel = "去我的资产 →";
    else { showNext = false; }
  }
  const placeholder = phase === "config" ? "改配置或说「下一步」…"
    : phase === "knowledge" ? "多讲/少讲什么，或说「下一步」…"
    : phase === "script" ? (creative.selectedConceptId ? "改剧本，或说「定稿」…" : "选创意（如「第二个」），或说「换一批」…")
    : phase === "visual" ? "换场景 / 第3镜用3D / 锁定分镜…"
    : "换 BGM，或说「生成成片」/「保存」…";

  return (
    <div className="h-screen flex flex-col">
      <div className="flex items-center gap-3 px-5 h-12 border-b border-line shrink-0">
        <Link href="/workspace" className="text-[12px] text-inksoft hover:text-accent">← 工作台</Link>
        <span className="text-[13px] font-semibold truncate">{project.title}</span>
        <div className="flex items-center gap-1.5 ml-auto">
          {PIPELINE.map((pl, i) => {
            const clickable = i <= reached;
            return (
              <div key={pl.key} className="flex items-center gap-1.5">
                <button disabled={!clickable} onClick={() => clickable && setActivePhase(pl.key as Phase)}
                  className={`text-[11px] ${i === STEP_OF[phase] ? "text-accent font-semibold" : clickable ? "text-ink hover:text-accent cursor-pointer" : "text-inksoft cursor-default"}`}>
                  {pl.label}
                </button>
                {i < PIPELINE.length - 1 && <span className="text-inksoft text-[10px]">›</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="w-[400px] shrink-0 border-r border-line flex flex-col min-h-0">
          <div className="flex-1 overflow-auto px-4 py-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "text-white" : "card"}`} style={m.role === "user" ? { background: "var(--accent)" } : {}}>{m.text}</div>
              </div>
            ))}
            {busy && <div className="text-[12px] text-inksoft px-1">AI 处理中…</div>}
          </div>
          <div className="border-t border-line p-3">
            <div className="flex gap-2 items-end">
              <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }} rows={2} placeholder={placeholder} className="flex-1 text-[13px] resize-none" />
              <button onClick={voice} className={`chip shrink-0 ${rec ? "chip-on" : ""}`}>{rec ? "🎤…" : "🎤"}</button>
              <button className="btn btn-primary shrink-0" onClick={() => send(input)} disabled={busy || !input.trim()}>发送</button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto min-h-0">
          <div className="max-w-2xl mx-auto px-6 py-5">
            <div className="flex items-center gap-2 mb-3">
              <h2 className="font-serif text-lg">{titles[phase]}</h2>
              <span className="text-[11px] text-inksoft">{hint}</span>
              {showNext && <button className="btn btn-primary text-[12px] py-1.5 ml-auto" disabled={busy} onClick={onNext}>{nextLabel}</button>}
            </div>
            {phase === "config" ? (
              <div className="card p-3"><ConfigArtifact config={config} ips={ipsArt} onChange={setConfig} /></div>
            ) : phase === "knowledge" ? (
              recs ? <KnowledgeArtifact recs={recs} variantsOf={variantsOf} versionSel={versionSel}
                onToggleKey={(id) => setRecs((rs) => rs!.map((r) => (r.id === id ? { ...r, key: !r.key } : r)))}
                onToggleSelect={(id) => setRecs((rs) => rs!.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)))}
                onSelectVersion={(id, type) => setVersionSel((vs) => ({ ...vs, [id]: type }))}
                onSaveEdit={onSaveEdit} onAddDim={onAddDim} /> : null
            ) : phase === "script" ? (
              <ScriptArtifact creative={creative} dimTitles={scriptDimTitles} onPick={pickConcept} onReroll={reroll} busy={busy} />
            ) : phase === "visual" ? (
              <VisualArtifact visual={visual} targetSec={targetSec} busy={busy} onRegenCostume={regenCostume} onSetSolution={setSolution} />
            ) : (
              <AssembleArtifact stage={project.stage} output={output} storyboard={visual.storyboard ?? []} ttsVoice={ttsVoice} progress={progress} busy={busy}
                onBgm={(b) => setOutput((o: any) => ({ ...o, bgm: b }))} onSubtitle={(v) => setOutput((o: any) => ({ ...o, subtitle: v }))} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
