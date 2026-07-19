"use client";
import { useState } from "react";
import type { KnowledgeRec } from "@/lib/mockAI";

type Variant = { id: string; type: string; content: string };
const TYPE_LABEL: Record<string, string> = { ai: "AI 版", expert: "专家版", user: "我的版本" };
const KEY_TAB = "__key__";

export default function KnowledgeArtifact({
  recs, variantsOf, versionSel, onToggleKey, onToggleSelect, onSelectVersion, onSaveEdit, onAddDim,
}: {
  recs: KnowledgeRec[];
  variantsOf: Record<string, Variant[]>;
  versionSel: Record<string, string>;
  onToggleKey: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onSelectVersion: (dimId: string, type: string) => void;
  onSaveEdit: (dimId: string, content: string) => Promise<void>;
  onAddDim: (group: string, title: string, content: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<string>(KEY_TAB);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addTitle, setAddTitle] = useState("");
  const [addContent, setAddContent] = useState("");
  const [busy, setBusy] = useState(false);

  const groups: string[] = [];
  recs.forEach((r) => { if (!groups.includes(r.group)) groups.push(r.group); });
  const activeVar = (id: string): Variant | undefined => {
    const vs = variantsOf[id] ?? [];
    return vs.find((v) => v.type === (versionSel[id] ?? vs[0]?.type)) ?? vs[0];
  };
  const sortKeyFirst = (list: KnowledgeRec[]) => [...list].sort((a, b) => (b.key ? 1 : 0) - (a.key ? 1 : 0));

  async function saveEdit(id: string) { setBusy(true); await onSaveEdit(id, editText); setBusy(false); setEditing(null); }
  async function submitAdd(g: string) {
    if (!addTitle.trim()) return;
    setBusy(true); await onAddDim(g, addTitle, addContent); setBusy(false);
    setAdding(false); setAddTitle(""); setAddContent("");
  }

  const keyItems = sortKeyFirst(recs.filter((r) => r.selected && r.key));
  const inGroup = tab === KEY_TAB ? keyItems : sortKeyFirst(recs.filter((r) => r.group === tab && r.selected));
  const unselInGroup = tab === KEY_TAB ? [] : recs.filter((r) => r.group === tab && !r.selected);

  const Item = ({ r, showGroup }: { r: KnowledgeRec; showGroup?: boolean }) => {
    const vs = variantsOf[r.id] ?? [];
    const av = activeVar(r.id);
    return (
      <div className="card p-3">
        <div className="flex items-center gap-2 mb-1.5">
          <button onClick={() => onToggleKey(r.id)} className={`chip shrink-0 ${r.key ? "chip-warm" : ""}`} title="重点/非重点">{r.key ? "★ 重点" : "非重点"}</button>
          {showGroup && <span className="chip text-[10px] py-0 shrink-0">{r.group}</span>}
          <span className="text-[13px] font-semibold flex-1 truncate">{r.title}</span>
          {editing !== r.id && (
            <>
              <button className="text-[11px] text-accent" onClick={() => { setEditing(r.id); setEditText(av?.content ?? ""); }}>编辑</button>
              <button className="text-[11px] text-inksoft hover:text-bad" onClick={() => onToggleSelect(r.id)}>移除</button>
            </>
          )}
        </div>
        {vs.length > 1 && editing !== r.id && (
          <div className="flex gap-1.5 mb-1.5">
            {vs.map((v) => <button key={v.id} onClick={() => onSelectVersion(r.id, v.type)} className={`chip text-[10px] py-0 ${(versionSel[r.id] ?? vs[0]?.type) === v.type ? "chip-on" : ""}`}>{TYPE_LABEL[v.type] ?? v.type}</button>)}
          </div>
        )}
        {editing === r.id ? (
          <div>
            <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={3} className="w-full text-[13px]" />
            <div className="flex justify-end gap-1.5 mt-1">
              <button className="btn btn-ghost text-[11px] py-1" onClick={() => setEditing(null)}>取消</button>
              <button className="btn btn-primary text-[11px] py-1" disabled={busy} onClick={() => saveEdit(r.id)}>保存我的版本</button>
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-ink leading-relaxed">{av?.content ?? "（暂无内容，点编辑添加）"}</p>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* 横向大类 Tab */}
      <div className="flex gap-1 border-b border-line mb-3 overflow-x-auto">
        <TabBtn active={tab === KEY_TAB} onClick={() => { setTab(KEY_TAB); setAdding(false); setShowMore(false); }} label="★ 重点" count={keyItems.length} />
        {groups.map((g) => (
          <TabBtn key={g} active={tab === g} onClick={() => { setTab(g); setAdding(false); setShowMore(false); }} label={g} count={recs.filter((r) => r.group === g && r.selected).length} />
        ))}
      </div>

      {/* 内容 */}
      {tab === KEY_TAB ? (
        keyItems.length === 0 ? (
          <div className="text-[13px] text-inksoft py-8 text-center">还没有标为重点的维度。到各分类里点「非重点」把它切成「★ 重点」。</div>
        ) : (
          <div className="space-y-2">{keyItems.map((r) => <Item key={r.id} r={r} showGroup />)}</div>
        )
      ) : (
        <div>
          <div className="space-y-2">
            {inGroup.map((r) => <Item key={r.id} r={r} />)}
            {inGroup.length === 0 && <div className="text-[13px] text-inksoft py-4 text-center">这个分类还没选维度。</div>}
          </div>
          <div className="mt-3 flex items-center gap-3 flex-wrap">
            {unselInGroup.length > 0 && (showMore ? (
              <div className="flex gap-1.5 flex-wrap items-center">
                <span className="text-[11px] text-inksoft">加回：</span>
                {unselInGroup.map((r) => <button key={r.id} className="chip" onClick={() => onToggleSelect(r.id)}>+ {r.title}</button>)}
              </div>
            ) : (
              <button className="text-[11px] text-inksoft hover:text-accent" onClick={() => setShowMore(true)}>其它可选维度 {unselInGroup.length} 个</button>
            ))}
            {!adding && <button className="text-[11px] text-accent" onClick={() => setAdding(true)}>+ 添加维度</button>}
          </div>
          {adding && (
            <div className="card p-2.5 mt-2">
              <input value={addTitle} onChange={(e) => setAddTitle(e.target.value)} placeholder="新维度名称，如「与现代生活的关联」" className="w-full text-[12px] mb-1" />
              <textarea value={addContent} onChange={(e) => setAddContent(e.target.value)} rows={2} placeholder="这个维度想讲的内容…" className="w-full text-[12px]" />
              <div className="flex justify-end gap-1.5 mt-1">
                <button className="btn btn-ghost text-[11px] py-1" onClick={() => setAdding(false)}>取消</button>
                <button className="btn btn-primary text-[11px] py-1" disabled={busy || !addTitle.trim()} onClick={() => submitAdd(tab)}>添加</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TabBtn({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button onClick={onClick} className={`px-3 py-1.5 text-[12px] font-semibold -mb-px border-b-2 whitespace-nowrap shrink-0 ${active ? "border-accent text-accent" : "border-transparent text-inksoft hover:text-ink"}`}>
      {label}<span className="text-[10px] font-normal ml-1 text-inksoft">{count}</span>
    </button>
  );
}
