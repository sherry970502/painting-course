"use client";
import { useState } from "react";
import { projectAction } from "@/lib/pollTask";
import { PLATFORMS, DURATIONS, GOALS, TONES, LANGUAGES, audienceLabel, parseBrief } from "@/lib/mockAI";
import AiChat from "./AiChat";
import type { StageProps } from "./types";

const AUDIENCES = ["children", "general", "art_lover", "professional"];
const ASPECTS = [
  { v: "9:16", label: "竖屏 9:16" },
  { v: "16:9", label: "横屏 16:9" },
  { v: "1:1", label: "方形 1:1" },
];

export default function StageConfig({ project, setProject, entry, ips }: StageProps) {
  const saved = project.config ?? {};
  const [platform, setPlatform] = useState(saved.platform ?? "douyin");
  const [aspect, setAspect] = useState(saved.aspect ?? "9:16");
  const [audience, setAudience] = useState(saved.audience ?? "general");
  const [duration, setDuration] = useState(saved.duration ?? "mid");
  const [goal, setGoal] = useState(saved.goal ?? "popularize");
  const [tone, setTone] = useState(saved.tone ?? "light");
  const [language, setLanguage] = useState(saved.language ?? "中文");
  const [ipId, setIpId] = useState(project.ipId ?? "");
  const [focus, setFocus] = useState(saved.focus ?? "");
  const [aiFilled, setAiFilled] = useState<string[]>([]);
  const [echo, setEcho] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function applyBrief(text: string) {
    const { config, understood, filled } = parseBrief(text, ips.map((i) => ({ id: i.id, name: i.name })));
    if (config.platform) setPlatform(config.platform);
    if (config.aspect) setAspect(config.aspect);
    if (config.audience) setAudience(config.audience);
    if (config.duration) setDuration(config.duration);
    if (config.goal) setGoal(config.goal);
    if (config.tone) setTone(config.tone);
    if (config.language) setLanguage(config.language);
    if (config.ipId) setIpId(config.ipId);
    if (config.focus) setFocus(config.focus);
    setAiFilled(filled);
    setEcho(understood);
  }

  async function finish() {
    setBusy(true);
    const { project: p } = await projectAction(project.id, "saveConfig", {
      platform, aspect, audience, duration, goal, tone, language, ipId, focus, brief: echo ? focus : saved.brief,
    });
    setProject(p);
    setBusy(false);
  }

  const filled = (label: string) => aiFilled.includes(label);
  const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
    <div>
      <div className="text-[13px] font-semibold mb-1.5 flex items-center gap-2">
        {label}
        {hint && filled(hint) && <span className="chip chip-on text-[10px] py-0">AI 已填</span>}
      </div>
      {children}
    </div>
  );

  return (
    <div>
      <h2 className="font-serif text-lg mb-0.5">① 需求配置</h2>
      <p className="text-muted text-[13px] mb-3">
        《{entry.name}》这期<b>讲给谁、发到哪、什么调性</b>。可直接用一句话描述，AI 帮你配好。
      </p>

      {/* AI 对话配置 */}
      <div className="card p-3 mb-4" style={{ background: "var(--accent-soft)", borderColor: "var(--accent)" }}>
        <div className="text-[13px] font-semibold mb-2">用一句话告诉 AI 你想要的</div>
        <AiChat
          placeholder="例如：给小朋友做个抖音上的星月夜科普，轻松有趣、短一点"
          examples={["给小朋友做个抖音科普，轻松有趣", "B站深度讲透，专业向", "小红书涨粉向，悬疑好奇风"]}
          onSend={applyBrief}
        />
        {echo && <div className="text-[13px] mt-2.5 bg-paper2 rounded-lg p-2.5">{echo}<span className="text-muted">（已填好下方配置，可再调整）</span></div>}
      </div>

      {/* 配置表单 */}
      <div className="space-y-4">
        <Field label="投放平台" hint="平台">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {Object.entries(PLATFORMS).map(([k, v]) => (
              <button key={k} onClick={() => { setPlatform(k); setAspect(v.aspect); }} className={`card p-3 text-center ${platform === k ? "ring-2" : ""}`} style={platform === k ? { borderColor: "var(--accent)", boxShadow: "0 0 0 2px var(--accent-soft)" } : {}}>
                <div className="text-sm font-semibold">{v.label}</div>
                <div className="text-[11px] text-muted">{v.aspect}</div>
              </button>
            ))}
          </div>
        </Field>

        <div className="grid md:grid-cols-2 gap-6">
          <Field label="画幅">
            <div className="flex gap-2 flex-wrap">
              {ASPECTS.map((a) => <button key={a.v} onClick={() => setAspect(a.v)} className={`chip ${aspect === a.v ? "chip-on" : ""}`}>{a.label}</button>)}
            </div>
          </Field>
          <Field label="时长" hint="时长">
            <div className="flex gap-2 flex-wrap">
              {DURATIONS.map((d) => <button key={d.key} onClick={() => setDuration(d.key)} className={`chip ${duration === d.key ? "chip-on" : ""}`}>{d.label}</button>)}
            </div>
          </Field>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Field label="目标受众" hint="受众">
            <div className="flex gap-2 flex-wrap">
              {AUDIENCES.map((a) => <button key={a} onClick={() => setAudience(a)} className={`chip ${audience === a ? "chip-on" : ""}`}>{audienceLabel(a)}</button>)}
            </div>
          </Field>
          <Field label="语言" hint="语言">
            <div className="flex gap-2 flex-wrap">
              {LANGUAGES.map((l) => <button key={l} onClick={() => setLanguage(l)} className={`chip ${language === l ? "chip-on" : ""}`}>{l}</button>)}
            </div>
          </Field>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Field label="内容目标" hint="目标">
            <div className="flex gap-2 flex-wrap">
              {GOALS.map((g) => <button key={g.key} onClick={() => setGoal(g.key)} className={`chip ${goal === g.key ? "chip-on" : ""}`} title={g.hint}>{g.label}</button>)}
            </div>
            <p className="reason mt-1.5">{GOALS.find((g) => g.key === goal)?.hint}</p>
          </Field>
          <Field label="风格调性" hint="调性">
            <div className="flex gap-2 flex-wrap">
              {TONES.map((t) => <button key={t.key} onClick={() => setTone(t.key)} className={`chip ${tone === t.key ? "chip-on" : ""}`}>{t.label}</button>)}
            </div>
          </Field>
        </div>

        {/* 讲述人 IP（上移到配置层，不绑定剧本类型）*/}
        <Field label="讲述人 IP" hint="讲述人">
          <div className="grid md:grid-cols-3 gap-3">
            {ips.map((ip) => {
              const soon = ip.status === "coming_soon";
              return (
                <button key={ip.id} disabled={soon} onClick={() => setIpId(ip.id)} className={`card p-3 text-left relative ${ipId === ip.id ? "ring-2" : ""} ${soon ? "opacity-50" : ""}`} style={ipId === ip.id ? { borderColor: "var(--accent)", boxShadow: "0 0 0 2px var(--accent-soft)" } : {}}>
                  {soon && <span className="chip absolute top-2 right-2 text-[10px]">暂未开放</span>}
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{ip.avatar}</span>
                    <div className="text-sm font-semibold">{ip.name}</div>
                  </div>
                  {!soon && (
                    <>
                      <p className="text-xs text-muted mt-1.5">{ip.personality}</p>
                      <div className="flex gap-1 flex-wrap mt-1.5">
                        {[...(ip.tags?.性格 ?? []), ...((ip.tags as any)?.语言风格 ?? [])].map((t: string) => <span key={t} className="chip text-[10px] py-0">{t}</span>)}
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>
          <p className="reason mt-1.5">IP 只决定「谁来讲、什么口吻」，不绑定剧本类型——类型由后续 AI 创意决定。</p>
        </Field>
      </div>

      <div className="flex justify-end mt-6">
        <button className="btn btn-primary" onClick={finish} disabled={busy || !ipId}>
          {busy ? "保存中…" : "下一步：AI 筛选知识点 →"}
        </button>
      </div>
    </div>
  );
}
