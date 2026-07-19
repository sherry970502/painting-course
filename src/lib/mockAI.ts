// Mock AI 引擎 —— 所有 AI 产出先用确定性假数据生成，日后可替换为真实 Claude API。
// 每个产出都附"为什么这样推荐"的一句话理由（方案铁律 3：黑盒但可解释）。

export type Concept = {
  id: string;
  title: string;
  hook: string; // 一句话卖点
  ipRole: string; // IP 在本创意中的角色
  opening: string; // 开头钩子
  ending: string; // 结尾设计
  outline: string[]; // 故事大纲 3-5 段
  genre: string; // 体裁标签
  reason: string; // 推荐理由
};

const GENRES = ["讲解法", "脱口秀", "推理剧", "番剧", "第一人称独白"];

// 剧本类型库（体裁维度）：选创意时可查看/筛选
export const SCRIPT_GENRES = [
  { label: "讲解法", desc: "干净的知识主线，把最该懂的讲清楚，信息密度高。" },
  { label: "脱口秀", desc: "轻松吐槽，用现代语气降低美术史门槛。" },
  { label: "推理剧", desc: "把画面当命案现场，用悬疑推理带出知识。" },
  { label: "番剧", desc: "连续剧式的角色与剧情，适合系列化。" },
  { label: "第一人称独白", desc: "代入画家或画中人，沉浸式情感叙述。" },
];

// —— 创意生成：基于词条名 + IP + 配置，产出 3~5 个显著不同的概念 ——
export function genConcepts(entryName: string, ipName: string, dims: string[]): Concept[] {
  const seed = entryName + ipName;
  const pick = (arr: string[], i: number) => arr[(seed.length + i) % arr.length];
  const templates: Omit<Concept, "id">[] = [
    {
      title: `${entryName}·一桩颜料里的悬案`,
      hook: "把画面当命案现场，带观众破解画家藏起来的秘密",
      ipRole: `${ipName} 化身艺术侦探，逐帧勘查`,
      opening: "开场一句『这幅画里死了一个人』制造悬念钩子",
      ending: "揭示真相后反转：真正的『尸体』是画家本人的某段人生",
      outline: [
        "抛出反常细节，建立悬念",
        "勘查画面线索：构图、光影、隐藏符号",
        `结合『${dims[0] ?? "创作背景"}』还原案发现场`,
        "推理链收束，指向画家动机",
        "反转结尾，回扣主题",
      ],
      genre: "推理剧",
      reason: "受众偏大众普及时，悬疑外壳能显著拉高完播率",
    },
    {
      title: `${entryName}·如果画中人开口吐槽`,
      hook: "让画里的主角用现代语气吐槽自己被画的那天",
      ipRole: `${ipName} 担任采访者，与画中人一唱一和`,
      opening: "画中人打破第四面墙，直接对镜头抱怨",
      ending: "笑点收束后落回一个真实的美术史知识点",
      outline: [
        "画中人自我介绍 + 吐槽被画经历",
        `借吐槽带出『${dims[1] ?? "画面内容"}』`,
        "采访者追问技法细节，制造反差笑点",
        "情绪转折，回到画作的真实分量",
      ],
      genre: "脱口秀",
      reason: "轻松体裁适合短视频平台冷启动，降低美术史门槛",
    },
    {
      title: `${entryName}·三分钟看懂`,
      hook: "干净利落的知识主线，把最该知道的讲清楚",
      ipRole: `${ipName} 作为知识向导，稳态讲解`,
      opening: "用一个反直觉的事实开场抓注意力",
      ending: "给出一句可转发的金句总结",
      outline: [
        "反直觉事实钩子",
        `主线一：${dims[0] ?? "创作背景"}`,
        `主线二：${dims[1] ?? "画面解读"}`,
        `主线三：${dims[2] ?? "历史地位"}`,
        "金句收尾",
      ],
      genre: "讲解法",
      reason: "专业向/知识密度需求高时最稳，信息覆盖完整",
    },
    {
      title: `${entryName}·画家的一天`,
      hook: "以第一人称代入画家，沉浸式还原创作现场",
      ipRole: `${ipName} 配音画家内心独白`,
      opening: "清晨画室的一束光，独白开场",
      ending: "画作完成的瞬间与今天的我们对视",
      outline: [
        "画室清晨，交代时代背景",
        `落笔过程中带出『${dims[2] ?? "技法与形式"}』`,
        "遭遇一个创作困境（戏剧冲突）",
        "突破困境，作品诞生",
      ],
      genre: "第一人称独白",
      reason: "情感浓度高，适合艺术爱好者与沉浸式偏好受众",
    },
  ];
  const n = 3 + (seed.length % 2); // 3~4 个
  return templates.slice(0, n).map((t, i) => ({
    ...t,
    id: `c_${i}_${Math.abs(hash(seed + i))}`,
    genre: t.genre || pick(GENRES, i),
  }));
}

export type ScriptScene = {
  no: number;
  heading: string;
  lines: string; // 台词/旁白
  covers: string[]; // 覆盖的维度标题
};

export type ScriptVersion = {
  version: number;
  title: string;
  scenes: ScriptScene[];
  createdAt: string;
  note: string; // 本版改动说明
};

// —— 剧本生成 / 迭代 ——
export function genScript(
  concept: Concept,
  dims: string[],
  prevVersion?: ScriptVersion,
  instruction?: string
): ScriptVersion {
  const version = (prevVersion?.version ?? 0) + 1;
  const scenes: ScriptScene[] = concept.outline.map((o, i) => ({
    no: i + 1,
    heading: o,
    lines:
      version === 1
        ? `【${concept.genre}】${o}——由 ${concept.ipRole} 带出。旁白：${o}，这正是理解这幅画的关键。`
        : `【已按反馈调整】${o}。${instruction ? `（应用了修改：${instruction}）` : ""}旁白：${o}。`,
    covers: dims.slice(i % Math.max(dims.length, 1), (i % Math.max(dims.length, 1)) + 2),
  }));
  return {
    version,
    title: concept.title,
    scenes,
    createdAt: new Date().toISOString(),
    note: version === 1 ? "初稿：依据所选创意概念生成" : `v${version}：依据反馈增量修改，未整体重写`,
  };
}

// —— 语音/文字反馈 → 结构化修改意见（ASR 后 LLM 解析，方案 §7.4）——
export function parseFeedback(text: string): {
  target_section: string;
  change_type: string;
  instruction: string;
  understood: string;
} {
  const t = text.trim();
  const change_type = /删|去掉|太长|精简|短/.test(t)
    ? "缩减"
    : /加|增|补|更多|详细/.test(t)
    ? "扩写"
    : /改|换|调整|语气|风格/.test(t)
    ? "改写"
    : "调整";
  const mScene = t.match(/第\s*([一二三四五六七八九十\d]+)\s*[段镜场部分]/);
  const target_section = mScene ? `第${mScene[1]}部分` : "整体";
  return {
    target_section,
    change_type,
    instruction: t,
    understood: `我理解你想${change_type}『${target_section}』：${t}`,
  };
}

// —— 知识点覆盖校验（铁律：表演形式不得丢弃必讲内容）——
export function checkCoverage(script: ScriptVersion, requiredDims: string[]): {
  ok: boolean;
  missing: string[];
} {
  const covered = new Set(script.scenes.flatMap((s) => s.covers));
  const missing = requiredDims.filter((d) => !covered.has(d));
  return { ok: missing.length === 0, missing };
}

// —— 维度推荐（Stage2）——
export function recommendDimensions(
  allDims: { id: string; title: string }[],
  audience: string,
  platform: string
): { id: string; title: string; reason: string; recommended: boolean }[] {
  const n = audience === "children" ? 3 : audience === "professional" ? 5 : 4;
  return allDims.map((d, i) => ({
    ...d,
    recommended: i < n,
    reason:
      i === 0
        ? `${platform}平台的观众最先需要建立背景认知`
        : i < n
        ? `与${audienceLabel(audience)}受众的兴趣点高度匹配`
        : "可选：信息密度已足够，纳入会拉长时长",
  }));
}

// —— 权重推荐（结合平台时长做归一化）——
export function recommendWeights(dimIds: string[], totalSec: number): Record<string, number> {
  const base = Math.floor(100 / dimIds.length);
  const w: Record<string, number> = {};
  dimIds.forEach((id, i) => (w[id] = i === 0 ? base + (100 - base * dimIds.length) : base));
  return w;
}

// —— 服化道方案（Stage4.1）——
export function genCostumeProps(ipName: string) {
  return {
    costume: { desc: `${ipName} 本期造型：学院风外套 + 便携画板，贴合讲解定位`, reason: "造型服务于『可信的知识向导』人设" },
    scene: { desc: "背景：柔光美术馆展厅，纵深感构图", reason: "展厅环境强化沉浸与权威感" },
    props: { desc: "道具：可放大的画作卡片、指示激光笔", reason: "便于逐帧勘查画面细节" },
  };
}

export const SOLUTIONS = [
  { key: "2d", label: "2D 动画", note: "成本低、节奏轻快", sample: "🎞️" },
  { key: "aigc", label: "AIGC 生成", note: "画面新奇、适合想象场景", sample: "✨" },
  { key: "layer", label: "图层叠加", note: "在原画上做局部动效", sample: "🖼️" },
  { key: "camera", label: "镜头式画作解读", note: "推拉摇移，聚焦细节", sample: "🎥" },
  { key: "3d", label: "3D 场景", note: "还原空间、代入感强", sample: "🧊" },
];

// —— 分镜拆分（Stage4.2）——
export type Shot = {
  shot: number;
  desc: string; // 给用户看的自然语言（不暴露 prompt）
  prompt: string; // 仅后台使用
  lines: string;
  duration: number;
  solution: string; // 方案 key
  solutionReason: string;
  status: "pending" | "ok" | "regenerating";
};

export function genStoryboard(script: ScriptVersion, targetSec: number): Shot[] {
  const per = Math.max(4, Math.round(targetSec / Math.max(script.scenes.length, 1)));
  return script.scenes.map((s, i) => {
    const sol = i % 2 === 0 ? "camera" : "aigc";
    return {
      shot: i + 1,
      desc: `画面：${s.heading}。镜头聚焦相关画面元素，配合旁白节奏推进。`,
      prompt: `[hidden] cinematic, art-museum, ${s.heading}, style-locked-to-IP`,
      lines: s.lines,
      duration: per,
      solution: sol,
      solutionReason:
        sol === "camera" ? "本镜以解读原画细节为主，镜头式最省成本又清晰" : "本镜含想象/重构场景，AIGC 表现力更好",
      status: "pending",
    };
  });
}

// 平台 → 推荐时长与画幅
export const PLATFORMS: Record<string, { label: string; sec: number; aspect: string }> = {
  douyin: { label: "抖音", sec: 60, aspect: "9:16" },
  shipinhao: { label: "视频号", sec: 90, aspect: "9:16" },
  youtube: { label: "YouTube", sec: 180, aspect: "16:9" },
  bilibili: { label: "B站", sec: 240, aspect: "16:9" },
};

export function audienceLabel(a: string): string {
  return { children: "儿童", general: "大众普及", art_lover: "艺术爱好者", professional: "专业向" }[a] ?? a;
}

// ===== 需求配置：更丰富的维度 =====
export const GOALS = [
  { key: "popularize", label: "科普涨知识", hint: "信息密度优先" },
  { key: "grow", label: "涨粉引流", hint: "钩子与情绪优先" },
  { key: "brand", label: "品牌调性", hint: "美学与质感优先" },
  { key: "teach", label: "教学讲透", hint: "系统与深度优先" },
  { key: "sell", label: "带货转化", hint: "卖点与行动号召" },
];
export const TONES = [
  { key: "light", label: "轻松幽默" },
  { key: "pro", label: "专业严谨" },
  { key: "suspense", label: "悬疑好奇" },
  { key: "warm", label: "温情治愈" },
  { key: "trendy", label: "潮流网感" },
];
export const DURATIONS = [
  { key: "short", label: "30–60s", sec: 60 },
  { key: "mid", label: "1–3 min", sec: 150 },
  { key: "long", label: "3–6 min", sec: 300 },
];
export const LANGUAGES = ["中文", "英文", "中英双语"];

export function goalLabel(k: string) { return GOALS.find((g) => g.key === k)?.label ?? k; }
export function toneLabel(k: string) { return TONES.find((t) => t.key === k)?.label ?? k; }

export type Brief = {
  platform?: string;
  aspect?: string;
  audience?: string;
  duration?: string;
  goal?: string;
  tone?: string;
  language?: string;
  ipId?: string;
  focus?: string;
};

// 对话 → 结构化配置（模拟 AI 从一句话里理解用户意图并默认填好）
export function parseBrief(text: string, ips: { id: string; name: string }[]): { config: Brief; understood: string; filled: string[] } {
  const t = text;
  const c: Brief = {};
  const filled: string[] = [];
  const set = <K extends keyof Brief>(k: K, v: Brief[K], label: string) => { c[k] = v; filled.push(label); };

  if (/抖音|dou/i.test(t)) set("platform", "douyin", "平台");
  else if (/视频号|微信/.test(t)) set("platform", "shipinhao", "平台");
  else if (/youtube|油管/i.test(t)) set("platform", "youtube", "平台");
  else if (/b\s*站|bili/i.test(t)) set("platform", "bilibili", "平台");
  else set("platform", "douyin", "平台");
  c.aspect = PLATFORMS[c.platform!]?.aspect ?? "9:16";

  if (/小朋友|儿童|孩子|少儿/.test(t)) set("audience", "children", "受众");
  else if (/专业|学术|研究|深度/.test(t)) set("audience", "professional", "受众");
  else if (/爱好者|发烧友/.test(t)) set("audience", "art_lover", "受众");
  else set("audience", "general", "受众");

  if (/涨粉|引流|流量|火/.test(t)) set("goal", "grow", "目标");
  else if (/带货|转化|卖|变现/.test(t)) set("goal", "sell", "目标");
  else if (/品牌|调性|质感/.test(t)) set("goal", "brand", "目标");
  else if (/教学|讲透|系统|课程/.test(t)) set("goal", "teach", "目标");
  else set("goal", "popularize", "目标");

  if (/幽默|搞笑|有趣|轻松|逗/.test(t)) set("tone", "light", "调性");
  else if (/悬疑|好奇|反转|推理/.test(t)) set("tone", "suspense", "调性");
  else if (/温情|治愈|感人|温暖/.test(t)) set("tone", "warm", "调性");
  else if (/潮|网感|梗|年轻/.test(t)) set("tone", "trendy", "调性");
  else if (/专业|严谨|正式/.test(t)) set("tone", "pro", "调性");
  else set("tone", "light", "调性");

  if (/短|快|精简/.test(t)) set("duration", "short", "时长");
  else if (/长|深入|详细|完整/.test(t)) set("duration", "long", "时长");
  else set("duration", "mid", "时长");

  if (/英文|english/i.test(t)) set("language", "英文", "语言");
  else if (/双语/.test(t)) set("language", "中英双语", "语言");
  else set("language", "中文", "语言");

  // IP：按语气匹配一个合适的讲述人
  const wantComedian = /幽默|搞笑|吐槽|逗/.test(t);
  const wantDetective = /悬疑|推理|侦探|反转/.test(t);
  const ip = wantComedian ? ips.find((i) => i.id === "ip_comedian") : wantDetective ? ips.find((i) => i.id === "ip_detective") : ips.find((i) => i.id === "ip_curator");
  if (ip) set("ipId", ip.id, "讲述人");

  c.focus = t.trim();

  const understood = `我理解你要：面向「${audienceLabel(c.audience!)}」、发在「${PLATFORMS[c.platform!]?.label}」、以「${goalLabel(c.goal!)}」为目标、「${toneLabel(c.tone!)}」的调性，约 ${DURATIONS.find((d) => d.key === c.duration)?.label}，由「${ips.find((i) => i.id === c.ipId)?.name ?? "AI 讲述人"}」讲述。`;
  return { config: c, understood, filled };
}

// ===== 知识点：AI 分组预选 + 重点标记 =====
export type KnowledgeRec = { id: string; title: string; group: string; selected: boolean; key: boolean; weight: number; reason: string };

const GROUP_PRIORITY: Record<string, Record<string, number>> = {
  // audience → group → 基础分
  children: { 创作背景: 3, 画面解读: 5, 技法与形式: 1, 象征与寓意: 2, 历史与影响: 2, 趣闻: 4 },
  general: { 创作背景: 4, 画面解读: 5, 技法与形式: 2, 象征与寓意: 3, 历史与影响: 3, 趣闻: 3 },
  art_lover: { 创作背景: 4, 画面解读: 4, 技法与形式: 5, 象征与寓意: 4, 历史与影响: 3, 趣闻: 2 },
  professional: { 创作背景: 4, 画面解读: 4, 技法与形式: 5, 象征与寓意: 5, 历史与影响: 4, 趣闻: 1 },
};

export function recommendKnowledge(
  dims: { id: string; title: string; group: string; hasContent: boolean }[],
  audience: string,
  goal: string
): { recs: KnowledgeRec[]; summary: string } {
  const prio = GROUP_PRIORITY[audience] ?? GROUP_PRIORITY.general;
  const targetN = audience === "children" ? 6 : audience === "professional" ? 12 : audience === "art_lover" ? 10 : 8;

  const scored = dims.map((d, i) => {
    let s = (prio[d.group] ?? 3) * 10 + ((hash(d.id) % 7) - 3); // 组优先 + 微扰动，保证确定但有差异
    if (!d.hasContent) s -= 8; // 空维度降权（但仍可被补采）
    if (goal === "grow" && (d.group === "画面解读" || d.group === "趣闻")) s += 4; // 涨粉偏钩子
    if (goal === "teach" && (d.group === "技法与形式" || d.group === "象征与寓意")) s += 4;
    return { d, s, i };
  });
  const ranked = [...scored].sort((a, b) => b.s - a.s);
  const selectedIds = new Set(ranked.slice(0, Math.min(targetN, dims.length)).map((x) => x.d.id));

  // 权重：在选中项里按分数归一化到 100，龙头略重
  const sel = scored.filter((x) => selectedIds.has(x.d.id));
  const sum = sel.reduce((a, x) => a + Math.max(x.s, 1), 0) || 1;
  const weightMap: Record<string, number> = {};
  sel.forEach((x) => (weightMap[x.d.id] = Math.max(4, Math.round((Math.max(x.s, 1) / sum) * 100))));

  // 重点：选中项里得分靠前的约 45% 标为「重点」
  const selRanked = ranked.filter((x) => selectedIds.has(x.d.id));
  const keyCount = Math.max(1, Math.ceil(selRanked.length * 0.45));
  const keyIds = new Set(selRanked.slice(0, keyCount).map((x) => x.d.id));

  const recs: KnowledgeRec[] = scored.map((x) => ({
    id: x.d.id,
    title: x.d.title,
    group: x.d.group,
    selected: selectedIds.has(x.d.id),
    key: keyIds.has(x.d.id),
    weight: weightMap[x.d.id] ?? 0,
    reason: selectedIds.has(x.d.id)
      ? `${x.d.group}｜贴合${audienceLabel(audience)}+${goalLabel(goal)}`
      : x.d.hasContent
      ? "可选：信息已足够"
      : "空维度：需补采后再纳入",
  }));

  // 组内出现频次找 top 组
  const groupCount: Record<string, number> = {};
  sel.forEach((x) => (groupCount[x.d.group] = (groupCount[x.d.group] ?? 0) + 1));
  const topGroups = Object.entries(groupCount).sort((a, b) => b[1] - a[1]).slice(0, 2).map((g) => g[0]);
  const summary = `AI 已从 ${dims.length} 个知识点里选了 ${selectedIds.size} 个，主要围绕「${topGroups.join("」「")}」展开，贴合${audienceLabel(audience)} + ${goalLabel(goal)}。`;
  return { recs, summary };
}

// ===== 画布：对话驱动配置 =====
export function summarizeConfig(c: any, ips: { id: string; name: string }[]): string {
  const ip = ips.find((i) => i.id === c.ipId);
  return `面向「${audienceLabel(c.audience)}」、发在「${PLATFORMS[c.platform]?.label ?? c.platform}」(${c.aspect})、目标「${goalLabel(c.goal)}」、调性「${toneLabel(c.tone)}」、约 ${DURATIONS.find((d) => d.key === c.duration)?.label ?? c.duration}、${c.language}，由「${ip?.name ?? "AI 讲述人"}」讲述。`;
}

// "下一步/确认" 意图
export function isAdvanceIntent(t: string): boolean {
  return /下一步|确认|就这样|可以了|没问题|没?错|ok|好了|继续|开始吧|进入|生成吧|走起|定了/i.test(t) && !/不确认|先别|等等|不要/.test(t);
}

// 自然语言 → 更新配置
export function applyConfigCommand(c: any, text: string, ips: { id: string; name: string }[]): { config: any; changes: string[]; reply: string } {
  const n = { ...c };
  const ch: string[] = [];
  const t = text;

  if (/横屏|横版/.test(t)) { n.aspect = "16:9"; ch.push("画幅→横屏"); }
  else if (/竖屏|竖版/.test(t)) { n.aspect = "9:16"; ch.push("画幅→竖屏"); }
  else if (/方形|正方/.test(t)) { n.aspect = "1:1"; ch.push("画幅→方形"); }

  if (/抖音/.test(t)) { n.platform = "douyin"; ch.push("平台→抖音"); }
  else if (/视频号|微信/.test(t)) { n.platform = "shipinhao"; ch.push("平台→视频号"); }
  else if (/youtube|油管/i.test(t)) { n.platform = "youtube"; ch.push("平台→YouTube"); }
  else if (/b\s*站|bili|哔哩/i.test(t)) { n.platform = "bilibili"; ch.push("平台→B站"); }

  if (/成年|成人|大人|普通|大众/.test(t)) { n.audience = "general"; ch.push("受众→大众普及"); }
  else if (/小朋友|儿童|孩子|少儿/.test(t)) { n.audience = "children"; ch.push("受众→儿童"); }
  else if (/专业|学术|研究|资深/.test(t)) { n.audience = "professional"; ch.push("受众→专业向"); }
  else if (/爱好者|发烧友/.test(t)) { n.audience = "art_lover"; ch.push("受众→艺术爱好者"); }

  if (/短|快|精简|再短/.test(t)) { n.duration = "short"; ch.push("时长→30–60s"); }
  else if (/长|深入|详细|再长|完整/.test(t)) { n.duration = "long"; ch.push("时长→3–6min"); }
  else if (/适中|中等|不长不短/.test(t)) { n.duration = "mid"; ch.push("时长→1–3min"); }

  if (/涨粉|引流|流量/.test(t)) { n.goal = "grow"; ch.push("目标→涨粉引流"); }
  else if (/带货|转化|卖|变现/.test(t)) { n.goal = "sell"; ch.push("目标→带货转化"); }
  else if (/品牌|质感/.test(t)) { n.goal = "brand"; ch.push("目标→品牌调性"); }
  else if (/教学|讲透|系统/.test(t)) { n.goal = "teach"; ch.push("目标→教学讲透"); }
  else if (/科普/.test(t)) { n.goal = "popularize"; ch.push("目标→科普"); }

  if (/幽默|搞笑|轻松|逗趣/.test(t)) { n.tone = "light"; ch.push("调性→轻松幽默"); }
  else if (/悬疑|好奇|反转/.test(t)) { n.tone = "suspense"; ch.push("调性→悬疑好奇"); }
  else if (/温情|治愈|温暖|感人/.test(t)) { n.tone = "warm"; ch.push("调性→温情治愈"); }
  else if (/潮|网感|梗/.test(t)) { n.tone = "trendy"; ch.push("调性→潮流网感"); }
  else if (/专业|严谨|正式/.test(t)) { n.tone = "pro"; ch.push("调性→专业严谨"); }

  if (/英文|english/i.test(t)) { n.language = "英文"; ch.push("语言→英文"); }
  else if (/双语/.test(t)) { n.language = "中英双语"; ch.push("语言→中英双语"); }
  else if (/中文/.test(t)) { n.language = "中文"; ch.push("语言→中文"); }

  // 讲述人 IP
  const named = ips.find((i) => t.includes(i.name) || t.includes(i.name.split("·")[1] ?? "＿"));
  if (named) { n.ipId = named.id; ch.push(`讲述人→${named.name}`); }
  else if (/讲述人|主持|换个人|换个 ?ip/i.test(t)) {
    const pick = /幽默|搞笑|吐槽/.test(t) ? "ip_comedian" : /悬疑|侦探|推理/.test(t) ? "ip_detective" : /温柔|亲和|讲解|馆长/.test(t) ? "ip_curator" : null;
    if (pick) { const ip = ips.find((i) => i.id === pick); if (ip) { n.ipId = ip.id; ch.push(`讲述人→${ip.name}`); } }
  }

  const reply = ch.length ? `好的，已${ch.join("、")}。还要改什么，或说「下一步」。` : `没太理解要改哪里～你可以说「改成竖屏」「受众换成成年人」「换个幽默的讲述人」这类，或说「下一步」继续。`;
  return { config: n, changes: ch, reply };
}

// 对话调整知识点：识别「多讲/少讲 + 某个组」并调整选择与权重
export function applyKnowledgeFeedback(recs: KnowledgeRec[], text: string): { recs: KnowledgeRec[]; note: string } {
  const groups = ["创作背景", "画面解读", "技法与形式", "象征与寓意", "历史与影响", "趣闻", "生平", "风格技法", "作品", "影响"];
  const g = groups.find((x) => text.includes(x) || text.includes(x.slice(0, 2)));
  const more = /多讲|加|增|详细|重点|深入/.test(text);
  const less = /少讲|减|去掉|略|简/.test(text);
  if (!g || (!more && !less)) return { recs, note: "没太理解要调哪一组，试试『多讲一点技法』这种说法。" };
  const next = recs.map((r) => {
    if (r.group !== g) return r;
    if (more) return { ...r, selected: true, key: true };
    return { ...r, key: false };
  });
  return { recs: next, note: `已把「${g}」相关维度设为${more ? "重点" : "非重点"}。` };
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return h;
}
