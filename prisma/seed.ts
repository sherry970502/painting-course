import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

type V = { type: "ai" | "expert"; content: string; source?: string };
type Dim = { title: string; group: string; variants: V[] };
const ai = (content: string, source = "AI 联网采集"): V => ({ type: "ai", content, source });
const expert = (content: string): V => ({ type: "expert", content });
// 简化维度：一句话 → 一个 AI 变体
const d = (title: string, group: string, content: string): Dim => ({ title, group, variants: [ai(content)] });

// 星月夜：19 个分组知识点，演示「100+ 维度」的高效分组呈现
const starryDims: Dim[] = [
  { title: "疗养院时期的处境", group: "创作背景", variants: [ai("梵高在圣雷米精神疗养院自愿疗养期间，凭记忆与想象创作了这幅夜景。"), expert("此作是他低谷期的『夜的实验』，画的是脑海里的夜空而非写生。")] },
  d("时代与流派背景", "创作背景", "后印象派试图超越印象派对光的记录，转向主观情感与结构。"),
  d("与提奥的书信线索", "创作背景", "梵高在给弟弟提奥的信中多次提到对星空与夜色的痴迷。"),
  d("委托与用途", "创作背景", "并非委托之作，是梵高自发的探索性作品。"),
  { title: "整体构图", group: "画面解读", variants: [ai("画面由翻涌的天空、垂直的柏树与安睡的村庄三部分构成动静对比。"), expert("柏树作为垂直轴线，把大地与星空缝合成一个整体。")] },
  d("星空的漩涡", "画面解读", "旋转的星云是全画最强的动势，像能量在夜空流动。"),
  d("柏树的象征", "画面解读", "柏树在西方常象征死亡与永恒，被前置为连接天地的桥梁。"),
  d("村庄与教堂", "画面解读", "宁静的村庄与高耸的教堂尖顶，构成世俗与信仰的对照。"),
  d("月亮与十一颗星", "画面解读", "明亮的月亮与众星呼应，有人联想到宗教文本中的意象。"),
  { title: "厚涂笔触", group: "技法与形式", variants: [ai("厚涂法让颜料堆叠出实体感与流动的能量。"), expert("笔触本身即叙事：星云的螺旋与麦田的横向笔触是两套运动系统。")] },
  d("补色用色理论", "技法与形式", "大量运用蓝黄补色对比，用色彩关系而非明暗塑造体积。"),
  d("与浮世绘的关系", "技法与形式", "梵高深受日本浮世绘影响，追求平面化与强烈轮廓。"),
  d("情感表达", "象征与寓意", "被广泛解读为画家内心动荡与对精神救赎的渴望。"),
  d("宗教解读", "象征与寓意", "有学者从教堂尖顶与柏树的对峙中读出信仰与自然神性的张力。"),
  d("精神状态映射", "象征与寓意", "旋动的夜空常被联系到他当时的精神状态，但存在争议。"),
  d("收藏历史", "历史与影响", "1941 年入藏纽约现代艺术博物馆，成为镇馆之作。"),
  d("流行文化影响", "历史与影响", "从歌曲《Vincent》到无数周边，它是被复制最多的画作之一。"),
  d("后世评价与重估", "历史与影响", "生前几乎无人问津，20 世纪经现代主义叙事重估后封神。"),
  d("常见误读", "历史与影响", "常被误认为是精神病发作时所画，实际是清醒状态下的构图之作。"),
];

// 通用 3 维度
const basic = (bg: string, view: string, tech: string): Dim[] => [
  d("创作背景", "创作背景", bg),
  d("画面解读", "画面解读", view),
  d("技法与形式", "技法与形式", tech),
];

type EntryDef = {
  id: string; kind: "artist" | "artwork"; name: string; cover: string;
  movement: string; category?: string; featured?: boolean; artistId?: string;
  meta: Record<string, string>; dims: Dim[];
};

const artworks: EntryDef[] = [
  { id: "e_starrynight", name: "星月夜", cover: "🌌", movement: "后印象派", category: "风景", featured: true, artistId: "e_vangogh",
    meta: { 作者: "文森特·梵高", 创作时间: "1889", 材质: "布面油画", 收藏馆: "纽约现代艺术博物馆" }, dims: starryDims, kind: "artwork" },
  { id: "e_sunflowers", name: "向日葵", cover: "🌻", movement: "后印象派", category: "静物", featured: true, artistId: "e_vangogh",
    meta: { 作者: "文森特·梵高", 创作时间: "1888", 材质: "布面油画", 收藏馆: "伦敦国家美术馆" },
    dims: basic("梵高在阿尔勒盼望高更到访，画向日葵装点『黄房子』。", "十五朵向日葵在明黄背景上，从盛放到枯萎并置。", "以黄对黄的高难度配色，厚涂出花瓣质感。"), kind: "artwork" },
  { id: "e_crows", name: "麦田群鸦", cover: "🌾", movement: "后印象派", category: "风景", artistId: "e_vangogh",
    meta: { 作者: "文森特·梵高", 创作时间: "1890", 材质: "布面油画", 收藏馆: "梵高博物馆" },
    dims: basic("创作于梵高生命最后阶段，常被视作情绪的写照。", "翻滚的麦田、分岔的小路与压顶的乌云群鸦。", "急促笔触与低沉色调营造不安。"), kind: "artwork" },
  { id: "e_monalisa", name: "蒙娜丽莎", cover: "🖼️", movement: "文艺复兴", category: "肖像", featured: true, artistId: "e_davinci",
    meta: { 作者: "列奥纳多·达·芬奇", 创作时间: "约 1503–1519", 材质: "杨木板油画", 收藏馆: "巴黎卢浮宫" },
    dims: [d("身份之谜", "创作背景", "画中人普遍认为是佛罗伦萨商人之妻丽莎·盖拉尔迪尼。"), d("神秘的微笑", "画面解读", "嘴角的微妙处理让微笑似有若无，随视角变化。"), d("晕涂法", "技法与形式", "sfumato 让轮廓柔化如烟，是达芬奇标志技法。"), d("被盗与成名", "历史与影响", "1911 年被盗事件让它一夜之间举世皆知。")], kind: "artwork" },
  { id: "e_lastsupper", name: "最后的晚餐", cover: "🍞", movement: "文艺复兴", category: "宗教神话", artistId: "e_davinci",
    meta: { 作者: "列奥纳多·达·芬奇", 创作时间: "1495–1498", 材质: "湿壁画（实验性）", 收藏馆: "米兰圣母恩宠堂" },
    dims: basic("受米兰公爵委托绘于修道院餐厅墙面。", "捕捉耶稣说出『你们中有人出卖我』瞬间的众门徒反应。", "以透视线汇聚于耶稣头部，构图上强化中心。"), kind: "artwork" },
  { id: "e_venus", name: "维纳斯的诞生", cover: "🐚", movement: "文艺复兴", category: "宗教神话", artistId: "e_botticelli",
    meta: { 作者: "桑德罗·波提切利", 创作时间: "约 1485", 材质: "蛋彩画", 收藏馆: "佛罗伦萨乌菲齐美术馆" },
    dims: basic("美第奇家族时代的人文主义神话题材。", "维纳斯立于贝壳，风神吹送她抵达岸边。", "线条优雅、色彩轻盈，典型早期文艺复兴风格。"), kind: "artwork" },
  { id: "e_gleaners", name: "拾穗者", cover: "👩‍🌾", movement: "现实主义", category: "人物", artistId: "e_millet",
    meta: { 作者: "让-弗朗索瓦·米勒", 创作时间: "1857", 材质: "布面油画", 收藏馆: "巴黎奥赛博物馆" },
    dims: [{ title: "创作背景", group: "创作背景", variants: [ai("米勒定居巴比松村，长期观察农民劳作后创作。"), expert("城乡矛盾激化下，底层视角本身即政治表态。")] }, { title: "画面内容解读", group: "画面解读", variants: [ai("三位农妇在收割后的田里俯身拾取遗落的麦穗。"), expert("远景骑马监工与前景弯腰农妇的对比，是无言的阶级注脚。")] }, d("技法与形式", "技法与形式", "低饱和土色调与稳定三角构图传递庄严感。"), d("历史与收藏", "历史与影响", "首展曾因『美化贫穷』引发争议。")], kind: "artwork" },
  { id: "e_angelus", name: "晚祷", cover: "🙏", movement: "现实主义", category: "人物", artistId: "e_millet",
    meta: { 作者: "让-弗朗索瓦·米勒", 创作时间: "1857–1859", 材质: "布面油画", 收藏馆: "巴黎奥赛博物馆" },
    dims: basic("描绘暮色中田间祈祷的农民夫妇。", "远处教堂钟声响起，两人低头默祷。", "逆光剪影与温暖地平线烘托虔敬。"), kind: "artwork" },
  { id: "e_impression", name: "日出·印象", cover: "🌅", movement: "印象派", category: "风景", featured: true, artistId: "e_monet",
    meta: { 作者: "克劳德·莫奈", 创作时间: "1872", 材质: "布面油画", 收藏馆: "巴黎马蒙丹莫奈美术馆" },
    dims: basic("画的是勒阿弗尔港的清晨，『印象派』一词即由此而来。", "橙红朝阳倒映在雾气弥漫的港口水面。", "松散笔触捕捉光与空气的瞬间感受。"), kind: "artwork" },
  { id: "e_waterlilies", name: "睡莲", cover: "🪷", movement: "印象派", category: "风景", artistId: "e_monet",
    meta: { 作者: "克劳德·莫奈", 创作时间: "1897–1926", 材质: "布面油画（系列）", 收藏馆: "巴黎橘园美术馆等" },
    dims: basic("莫奈晚年在吉维尼花园反复描绘自家池塘。", "取消地平线，画面几乎全是水面与倒影。", "近乎抽象的色斑，预示了现代绘画。"), kind: "artwork" },
  { id: "e_dancer", name: "舞台上的舞女", cover: "🩰", movement: "印象派", category: "人物", artistId: "e_degas",
    meta: { 作者: "埃德加·德加", 创作时间: "1878", 材质: "粉彩", 收藏馆: "巴黎奥赛博物馆" },
    dims: basic("德加痴迷于芭蕾后台与舞台的瞬间。", "俯视角度捕捉聚光灯下独舞的芭蕾女伶。", "粉彩的松散笔触与大胆裁切受浮世绘影响。"), kind: "artwork" },
  { id: "e_pearl", name: "戴珍珠耳环的少女", cover: "💧", movement: "巴洛克", category: "肖像", featured: true, artistId: "e_vermeer",
    meta: { 作者: "约翰内斯·维米尔", 创作时间: "约 1665", 材质: "布面油画", 收藏馆: "海牙莫里茨美术馆" },
    dims: basic("并非真实肖像，而是一种理想化的『头像习作』。", "少女回眸，唇边微启，珍珠耳环反射柔光。", "以蓝黄对比与柔和光影塑造宁静。"), kind: "artwork" },
  { id: "e_nightwatch", name: "夜巡", cover: "🌃", movement: "巴洛克", category: "人物", artistId: "e_rembrandt",
    meta: { 作者: "伦勃朗", 创作时间: "1642", 材质: "布面油画", 收藏馆: "阿姆斯特丹国立博物馆" },
    dims: basic("阿姆斯特丹民兵队的群像委托。", "打破排排坐惯例，众人在戏剧性动作中出场。", "强烈明暗对比（伦勃朗光）营造舞台感。"), kind: "artwork" },
  { id: "e_scream", name: "呐喊", cover: "😱", movement: "表现主义", category: "人物", featured: true, artistId: "e_munch",
    meta: { 作者: "爱德华·蒙克", 创作时间: "1893", 材质: "蛋彩/蜡笔", 收藏馆: "奥斯陆国家美术馆" },
    dims: basic("蒙克自述某个黄昏感到『穿过自然的一声尖叫』。", "扭曲的人形在血色天空下双手掩耳。", "波动线条与刺目色彩外化内心焦虑。"), kind: "artwork" },
  { id: "e_liberty", name: "自由引导人民", cover: "🚩", movement: "浪漫主义", category: "历史", artistId: "e_delacroix",
    meta: { 作者: "欧仁·德拉克罗瓦", 创作时间: "1830", 材质: "布面油画", 收藏馆: "巴黎卢浮宫" },
    dims: basic("纪念 1830 年法国七月革命。", "自由女神高举三色旗，率民众越过街垒。", "金字塔式构图与浪漫主义的激情色彩。"), kind: "artwork" },
  { id: "e_grande", name: "大碗岛的星期天下午", cover: "☀️", movement: "点彩派", category: "风景", artistId: "e_seurat",
    meta: { 作者: "乔治·修拉", 创作时间: "1884–1886", 材质: "布面油画", 收藏馆: "芝加哥艺术博物馆" },
    dims: basic("修拉以科学化的色彩理论作画。", "巴黎人在塞纳河小岛上悠闲度假。", "无数色点并置，由观者眼睛完成混色（点彩法）。"), kind: "artwork" },
];

const artists: EntryDef[] = [
  { id: "e_vangogh", name: "文森特·梵高", cover: "🎨", movement: "后印象派",
    meta: { 生卒: "1853–1890", 流派: "后印象派", 代表作: "星月夜 / 向日葵" },
    dims: [{ title: "生平与时代", group: "生平", variants: [ai("荷兰人，27 岁才立志作画，创作生涯仅约十年。"), expert("其人生被弟弟提奥的书信完整记录，罕见地可逐日追踪。")] }, d("艺术风格与技法", "风格技法", "以强烈色彩、旋动笔触和厚涂著称。"), d("历史地位与影响", "影响", "后印象派代表，深刻影响 20 世纪表现主义。"), d("趣闻轶事", "趣闻", "生前仅卖出极少画作，割耳事件成为记忆符号。")], kind: "artist" },
  { id: "e_davinci", name: "列奥纳多·达·芬奇", cover: "🧑‍🎨", movement: "文艺复兴",
    meta: { 生卒: "1452–1519", 流派: "文艺复兴盛期", 代表作: "蒙娜丽莎 / 最后的晚餐" },
    dims: basic("意大利文艺复兴三杰之一，也是科学家与工程师。", "以科学观察融入艺术，追求自然与理想的统一。", "发明晕涂法，推动油画表现力。"), kind: "artist" },
  { id: "e_monet", name: "克劳德·莫奈", cover: "🌸", movement: "印象派",
    meta: { 生卒: "1840–1926", 流派: "印象派", 代表作: "日出·印象 / 睡莲" },
    dims: basic("印象派创始人之一，一生追逐光的变化。", "同一景物在不同光线下反复描绘（系列画）。", "户外写生、松散笔触、明亮色彩。"), kind: "artist" },
  { id: "e_millet", name: "让-弗朗索瓦·米勒", cover: "👨‍🌾", movement: "现实主义",
    meta: { 生卒: "1814–1875", 流派: "巴比松画派 / 现实主义", 代表作: "拾穗者 / 晚祷" },
    dims: basic("出身诺曼底农家，以描绘农民劳动闻名。", "赋予平凡劳作以史诗般的庄严。", "沉稳土色调与稳定构图。"), kind: "artist" },
  { id: "e_vermeer", name: "约翰内斯·维米尔", cover: "🔵", movement: "巴洛克",
    meta: { 生卒: "1632–1675", 流派: "荷兰黄金时代", 代表作: "戴珍珠耳环的少女" },
    dims: basic("荷兰代尔夫特画家，存世作品极少。", "擅长室内光线中的日常静谧瞬间。", "对光的微妙刻画，或借助暗箱辅助。"), kind: "artist" },
  { id: "e_munch", name: "爱德华·蒙克", cover: "🌀", movement: "表现主义",
    meta: { 生卒: "1863–1944", 流派: "表现主义先驱", 代表作: "呐喊" },
    dims: basic("挪威画家，作品充满对生死与焦虑的探索。", "以主观情绪扭曲外部世界。", "波动线条与象征性色彩。"), kind: "artist" },
  { id: "e_botticelli", name: "桑德罗·波提切利", cover: "🌺", movement: "文艺复兴",
    meta: { 生卒: "1445–1510", 流派: "早期文艺复兴", 代表作: "维纳斯的诞生 / 春" },
    dims: basic("活跃于美第奇时代的佛罗伦萨。", "以优雅线条描绘神话与宗教题材。", "线性节奏感强，色彩清丽。"), kind: "artist" },
  { id: "e_degas", name: "埃德加·德加", cover: "💃", movement: "印象派",
    meta: { 生卒: "1834–1917", 流派: "印象派", 代表作: "舞台上的舞女" },
    dims: basic("印象派一员，却偏爱室内与人物题材。", "痴迷芭蕾、赛马等运动中的瞬间。", "大胆裁切与俯视角度，受摄影与浮世绘启发。"), kind: "artist" },
  { id: "e_rembrandt", name: "伦勃朗", cover: "🎭", movement: "巴洛克",
    meta: { 生卒: "1606–1669", 流派: "荷兰黄金时代 / 巴洛克", 代表作: "夜巡" },
    dims: basic("荷兰黄金时代最伟大的画家之一。", "擅长群像与自画像，赋予人物心理深度。", "戏剧性明暗对比（伦勃朗光）。"), kind: "artist" },
  { id: "e_delacroix", name: "欧仁·德拉克罗瓦", cover: "🦁", movement: "浪漫主义",
    meta: { 生卒: "1798–1863", 流派: "浪漫主义", 代表作: "自由引导人民" },
    dims: basic("法国浪漫主义领军人物。", "题材多取历史、文学与异域。", "奔放色彩与动感构图。"), kind: "artist" },
  { id: "e_seurat", name: "乔治·修拉", cover: "🔶", movement: "点彩派",
    meta: { 生卒: "1859–1891", 流派: "新印象派 / 点彩派", 代表作: "大碗岛的星期天下午" },
    dims: basic("将色彩科学引入绘画的新印象派代表。", "用无数纯色点构建画面。", "点彩法：让色彩在观者眼中混合。"), kind: "artist" },
];

async function main() {
  console.log("清空旧数据…");
  await db.notification.deleteMany();
  await db.plazaPost.deleteMany();
  await db.task.deleteMany();
  await db.project.deleteMany();
  await db.variant.deleteMany();
  await db.dimension.deleteMany();
  await db.entry.deleteMany();
  await db.iP.deleteMany();
  await db.user.deleteMany();

  await db.user.create({ data: { id: "u_owner", name: "我" } });

  const ips = [
    { id: "ip_detective", name: "画探·洛克", avatar: "🕵️", personality: "冷静克制，叙述带悬疑片旁白的质感", tags: { 性格: ["理性", "克制"], 语言风格: ["冷峻", "叙述感"] }, ttsVoice: "沉稳男声·磁性", sample: "『我们把这幅画，当成一处未破的现场。』", status: "active" },
    { id: "ip_curator", name: "馆长·艾拉", avatar: "👩‍🏫", personality: "温柔博学，像美术馆里最会讲故事的讲解员", tags: { 性格: ["亲和", "博学"], 语言风格: ["温暖", "细腻"] }, ttsVoice: "知性女声·温暖", sample: "『来，我们站到这幅画前面。』", status: "active" },
    { id: "ip_comedian", name: "吐槽君·皮蛋", avatar: "🤡", personality: "毒舌幽默，专治严肃美术史", tags: { 性格: ["幽默", "反差"], 语言风格: ["活泼", "网感"] }, ttsVoice: "青年男声·活泼", sample: "『这构图……画家当年是不是也在赶 deadline？』", status: "active" },
    { id: "ip_custom", name: "定制新 IP", avatar: "➕", personality: "由你从零打造专属 IP", tags: { 性格: [], 语言风格: [] }, ttsVoice: "-", sample: "", status: "coming_soon" },
  ];
  for (const ip of ips) await db.iP.create({ data: ip });

  for (const e of [...artists, ...artworks]) {
    await db.entry.create({
      data: {
        id: e.id, kind: e.kind, name: e.name, cover: e.cover,
        movement: e.movement, category: e.category ?? "", featured: e.featured ?? false,
        artistId: e.artistId, meta: e.meta,
        dimensions: {
          create: e.dims.map((dim, i) => ({
            title: dim.title,
            template: e.kind === "artist" ? "艺术家维度模板" : "画作维度模板",
            group: dim.group, order: i,
            variants: { create: dim.variants.map((v) => ({ variantType: v.type, audience: "general", content: v.content, source: v.source })) },
          })),
        },
      },
    });
  }
  console.log(`Seed 完成 ✅  艺术家 ${artists.length} · 画作 ${artworks.length}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
