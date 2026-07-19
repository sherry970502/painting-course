# 讲名画 · AI 员工（MVP）

把分散在多个平台的「讲名画」内容生产线，重构为**一个面向用户的一体化 AI 员工产品**。
用户从"想讲一幅画"到"拿到成片并私有保存"，全程在一个产品内、一块对话画布上完成，随时断点续做。

> 本仓库是方案的 **P0 MVP · 单人闭环** 实现。所有 AI 能力（配置理解 / 知识点筛选 / 创意 / 剧本迭代 / 分镜 / 渲染）当前为 **确定性 Mock**（`src/lib/mockAI.ts` 纯函数），交互流程、状态机、回改影响追踪均为真实实现，日后可无缝替换为真实 Claude API。

## 快速开始

```bash
npm install
npm run setup     # 建库 + 灌入示范数据（27 条词条：11 位艺术家 + 16 幅名画，跨 8 流派/6 类型）
npm run dev       # http://localhost:3000
```

需要重置数据：`npm run seed`（会清空所有项目，谨慎在有在制项目时执行）

## 技术栈

- **Next.js 16**（App Router）+ React 19 + TypeScript
- **Tailwind v4**，淡紫简洁 SaaS 风格
- **Prisma 6 + SQLite**（`prisma/dev.db`，本地文件，不入库）
- 无需任何 API Key

## 核心交互：对话驱动的创作画布

不是表单流水线，而是 **Claude Artifacts 式的「左对话 + 右产出物」画布**——一个 Project 从创作台的一句话开始，一路用自然语言驱动，直到成片：

1. **创作台**（落地页 `/`）：Claude 式对话面板，输入一句话（如"给小朋友讲讲梵高的星月夜，抖音，轻松有趣"），AI 识别画作 + 解析配置，直接建项目、进画布。认不出画名则给精选/浏览兜底。
2. **① 需求配置**：右侧是平台/画幅/时长/受众/语言/目标/调性/讲述人 IP 的产出物卡片，左侧对话直接改（"改成横屏""换个幽默的讲述人"），说「下一步」确认。
3. **② 知识点**：AI 按配置从维基词条里筛出该讲的维度，按大类做**横向 Tab**（含「★ 重点」汇总 Tab，重点自动置顶），点开就是具体内容——可编辑存**私人版本**、可**新增维度**、可用"多讲技法""少讲历史"调整**重点/非重点**（不是精细权重滑杆）。
4. **③ 剧本生产**：AI 先出 3-5 个体裁各异的创意，顶部有**剧本类型库**（讲解法/脱口秀/推理剧/番剧/独白）可查看说明并筛选；选定后对话式反馈迭代（"第二场太长，精简一点"），带**版本管理**与**知识点覆盖校验**，说「定稿」锁定。
5. **④ 视觉分镜**：结果导向——直接展示服化道总览与整版分镜（不逐项点"通过"），每镜可换技术方案（2D/AIGC/图层叠加/镜头式/3D），说「锁定分镜」进入组装。
6. **⑤ 组装成片**：设置 BGM/字幕/音色 → 生成 → 渲染进度 → 预览（播放器+分镜时间轴）→ 保存到「我的成片」（MVP 仅私有）。

全程遵循：**回改最低凝固层原则**（点已完成步骤会提示下游产物失效范围与预计成本，确认后才清理重做）、**私人版本隔离**（编辑内容写入个人命名空间，不影响主词条库）。

## 信息架构

- **创作台**（`/`）：自然语言发起 + 合集卡片浏览（精选/按类型/按流派钻取）兜底
- **维基百科**（`/wiki`）：纯查阅型索引——画作看图网格、艺术家看头像网格，流派/类型作为筛选标签；词条详情页是大图 + 学习目标（大类侧栏 → 小类联动 → 内容 + 独立 AI 补采按钮）
- **我的工作台**（`/workspace`）：项目列表 + 断点续做
- **我的资产**（`/assets`）：我的成片 / 我的私人词条版本 / IP 收藏（预留）
- **通知中心**（`/notifications`）：异步任务（补采/渲染）完成推送

## 方案对应关系

| 方案要点 | 实现位置 |
|---|---|
| 状态机（选画→配置→知识点→剧本→视觉→组装）| `src/lib/stateMachine.ts` |
| 对话驱动的产出物画布 | `src/components/canvas/CanvasWorkspace.tsx` + 五个 `*Artifact.tsx` |
| 回改遵循最低凝固层原则 | `analyzeRollback()` + 回改确认弹窗 + `rollbackTo` 动作清理下游产物 |
| 黑盒但可解释 | 每个 AI 产出旁的 `.reason` 一句话理由 |
| 私人版本隔离 | `Variant(variantType, ownerUid)`，`/api/variants` 只写用户命名空间 |
| 维度新增（本期专属） | `/api/entries/[id]/dimension` |
| 统一异步任务队列 | `Task` 模型 + `/api/tasks/[id]` 轮询推进 + 通知 |
| Prompt 与用户描述分离 | storyboard 的 `desc`（给用户）与 `prompt`（仅后台）分字段 |
| 自然语言配置/反馈解析 | `parseBrief()` / `applyConfigCommand()` / `applyKnowledgeFeedback()` / `parseFeedback()` |
| 知识点覆盖校验 | `checkCoverage()`，定稿前拦截缺失维度 |
| 剧本类型库 | `SCRIPT_GENRES`（`src/lib/mockAI.ts`），`ScriptArtifact.tsx` 内可查看/筛选 |
| 数据模型 | `prisma/schema.prisma` |

## 目录

```
src/
  lib/                  db / stateMachine / mockAI / completeness / pollTask
  app/                  创作台(/) / wiki / workspace / assets / notifications + api 路由
  components/           Sidebar / CreationConsole / ProductionPicker / WikiBrowse / EntryClient
  components/canvas/    CanvasWorkspace + 五个 *Artifact 产出物面板（画布核心）
  components/pipeline/  旧表单式面板（已停用，保留供参考）
prisma/                 schema + seed（27 条词条示范数据）
```

## 目前 Mock、后续接真的地方

- **文本类 AI**（配置理解/知识点筛选/创意/剧本/分镜/反馈解析）：`src/lib/mockAI.ts` 为纯函数，替换为 Claude API 调用即可，接口形状不变。
- **视频渲染**：`/api/projects/[id]/render` 目前产出占位 `mock://rendered.mp4`，可接真实渲染管线（如 HyperFrames）。
- **AI 联网补采**：`/api/entries/[id]/enrich` 目前直接写入一条 AI 版变体，可接真实"搜索→抽取→结构化"Agent。

## 分期（对应产品方案 §6）

- ✅ **P0（本仓库）**：单人闭环，对话驱动全流程，成片仅私有保存
- ⬜ **P1**：广场发布闭环（先审后发 + 词条页挂载 + fork 同款配置）、AI 补采/语音反馈完整版、私人版本回流审核
- ⬜ **P2**：新 IP 生产、专家版运营、多语言、数据看板反哺权重
