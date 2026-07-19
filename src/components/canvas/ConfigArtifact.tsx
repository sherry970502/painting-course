"use client";
import { PLATFORMS, DURATIONS, GOALS, TONES, LANGUAGES, audienceLabel } from "@/lib/mockAI";

const AUDIENCES = ["children", "general", "art_lover", "professional"];
const ASPECTS = ["9:16", "16:9", "1:1"];

type IP = { id: string; name: string; avatar: string };

export default function ConfigArtifact({ config, ips, onChange }: { config: any; ips: IP[]; onChange: (c: any) => void }) {
  const set = (k: string, v: any) => onChange({ ...config, [k]: v });
  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="py-2.5 border-b border-line last:border-0">
      <div className="text-[11px] text-inksoft mb-1.5">{label}</div>
      <div className="flex gap-1.5 flex-wrap">{children}</div>
    </div>
  );
  const chip = (on: boolean, onClick: () => void, label: string, key?: string) => (
    <button key={key ?? label} onClick={onClick} className={`chip ${on ? "chip-on" : ""}`}>{label}</button>
  );

  return (
    <div className="px-1">
      <Row label="投放平台">
        {Object.entries(PLATFORMS).map(([k, v]) => chip(config.platform === k, () => onChange({ ...config, platform: k, aspect: v.aspect }), v.label, k))}
      </Row>
      <Row label="画幅">{ASPECTS.map((a) => chip(config.aspect === a, () => set("aspect", a), a, a))}</Row>
      <Row label="时长">{DURATIONS.map((dd) => chip(config.duration === dd.key, () => set("duration", dd.key), dd.label, dd.key))}</Row>
      <Row label="目标受众">{AUDIENCES.map((a) => chip(config.audience === a, () => set("audience", a), audienceLabel(a), a))}</Row>
      <Row label="语言">{LANGUAGES.map((l) => chip(config.language === l, () => set("language", l), l, l))}</Row>
      <Row label="内容目标">{GOALS.map((g) => chip(config.goal === g.key, () => set("goal", g.key), g.label, g.key))}</Row>
      <Row label="风格调性">{TONES.map((tn) => chip(config.tone === tn.key, () => set("tone", tn.key), tn.label, tn.key))}</Row>
      <Row label="讲述人 IP">
        {ips.map((ip) => chip(config.ipId === ip.id, () => set("ipId", ip.id), `${ip.avatar} ${ip.name}`, ip.id))}
      </Row>
    </div>
  );
}
