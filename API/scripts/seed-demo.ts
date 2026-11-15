/**
 * 演示数据初始化（可重复执行）
 *
 * 1. 备份并清空现有文章及其关联数据（评论 / 标签关联 / 互动）
 * 2. 重建 10 篇分类、标签、评论完整的文章
 * 3. 初始化书籍分类，并补一批演示书籍（已有用户书籍保留）
 * 4. 清理 Redis 缓存并重建 Meilisearch 文章索引
 *
 * 运行：bun run scripts/seed-demo.ts
 */
import fs from "fs";
import path from "path";
import { config } from "@dotenvx/dotenvx";

const envFile = path.resolve(import.meta.dir, "../../.env.development");
config({ path: envFile });

const db = (await import("../src/models/index.cjs")).default;
const { renderMarkdown } = await import("../src/utils/markdown.js");
const { delCachePattern } = await import("../src/utils/cache.js");
const { rebuildArticleIndex } = await import("../src/services/search.service.js");
const { refreshBookCategoryCounts } = await import(
  "../src/services/bookCategory.service.js"
);

const {
  sequelize,
  Article,
  ArticleTag,
  Comment,
  Category,
  Tag,
  UserInteraction,
  Book,
  BookCategory,
  BookVolume,
  BookChapter,
  UserBookShelf,
  User,
} = db;

const slugify = (await import("slugify")).default;

const BACKUP_DIR = path.resolve(import.meta.dir, "../backups");
fs.mkdirSync(BACKUP_DIR, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupFile = path.join(BACKUP_DIR, `articles-backup-${stamp}.json`);

const now = Date.now();
const daysAgo = (days) => new Date(now - days * 24 * 60 * 60 * 1000);

const makeSlug = (title, prefix = "") =>
  slugify(`${prefix}${title}`, { lower: true, strict: true, locale: "zh" }) ||
  `${prefix || "item"}-${Date.now()}`;

/* ------------------------------ 1. 备份并清空 ------------------------------ */

const [oldArticles] = await sequelize.query("SELECT * FROM articles");
const [oldComments] = await sequelize.query("SELECT * FROM comments");
const [oldArticleTags] = await sequelize.query("SELECT * FROM article_tags");
const [oldInteractions] = await sequelize.query(
  "SELECT * FROM user_interactions WHERE target_type = 'article'"
);

fs.writeFileSync(
  backupFile,
  JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      articles: oldArticles,
      comments: oldComments,
      articleTags: oldArticleTags,
      interactions: oldInteractions,
    },
    null,
    2
  ),
  "utf8"
);
console.log(`[backup] ${backupFile}`);
console.log(
  `[clean] articles=${oldArticles.length} comments=${oldComments.length} articleTags=${oldArticleTags.length} interactions=${oldInteractions.length}`
);

await sequelize.transaction(async (t) => {
  await Comment.destroy({ where: {}, transaction: t });
  await UserInteraction.destroy({
    where: { targetType: "article" },
    transaction: t,
  });
  await ArticleTag.destroy({ where: {}, transaction: t });
  await Article.destroy({ where: {}, transaction: t });
});
await sequelize.query("ALTER TABLE articles AUTO_INCREMENT = 1");
await sequelize.query("ALTER TABLE comments AUTO_INCREMENT = 1");
await sequelize.query("ALTER TABLE article_tags AUTO_INCREMENT = 1");

/* ------------------------------ 2. 分类与标签 ------------------------------ */

const ensureCategory = async (name, description, sortOrder) => {
  const slug = makeSlug(name);
  const [row] = await Category.findOrCreate({
    where: { name },
    defaults: { name, slug, description, sortOrder, articleCount: 0 },
  });
  return row;
};

const ensureTag = async (name, color = null) => {
  const slug = makeSlug(name);
  const [row] = await Tag.findOrCreate({
    where: { name },
    defaults: { name, slug, color, articleCount: 0 },
  });
  return row;
};

const categoryDefs = [
  ["技术", "工程实践与技术思考", 1],
  ["前端", "浏览器、框架与界面工程", 2],
  ["后端", "服务端、数据库与基础设施", 3],
  ["数据库", "MySQL、Redis 与数据建模", 4],
  ["生活", "日常记录与个人观察", 5],
  ["读书", "阅读笔记与书摘", 6],
  ["效率", "工具、方法与时间管理", 7],
];
const categoryMap = new Map();
for (const [name, desc, sort] of categoryDefs) {
  categoryMap.set(name, await ensureCategory(name, desc, sort));
}

const tagDefs = [
  "JavaScript",
  "TypeScript",
  "Vue",
  "Node.js",
  "MySQL",
  "Redis",
  "架构",
  "前端工程化",
  "生活感悟",
  "薪资",
  "阅读",
  "效率",
];
const tagMap = new Map();
for (const name of tagDefs) tagMap.set(name, await ensureTag(name));

/* ------------------------------ 3. 十篇文章 ------------------------------ */

const section = (title, body) => `## ${title}\n\n${body}\n`;

const articleDefs = [
  {
    title: "用 TypeScript 重构 Express 服务的七个瞬间",
    category: "后端",
    tags: ["TypeScript", "Node.js", "架构"],
    summary: "从 any 横飞到类型收口，一次渐进式重构的真实记录。",
    isTop: 1,
    isRecommend: 1,
    counts: { view: 1286, like: 96, favorite: 54, comment: 6 },
    days: 3,
    content:
      "重构不是为了好看，而是为了让下一次修改更便宜。这篇文章记录我在 Express 服务里逐步引入 TypeScript 的七个节点。\n\n" +
      section("一、先把边界画出来", "请求进来、响应出去，中间是业务。先给路由参数、查询参数和响应体建立类型，再谈内部实现。") +
      section("二、用 zod 守住入口", "运行时校验和编译期类型是两件事。`validate` 中间件把 `req.body` 收窄成可信结构，后续代码不再需要层层判断。\n\n```ts\nconst schema = z.object({ title: z.string().min(1) });\ntype Dto = z.infer<typeof schema>;\n```") +
      section("三、Service 层不碰 Request", "Service 接收普通对象，Controller 负责把 HTTP 细节翻译成对象。这样单测不需要构造 Request，调用方也不被 Express 绑定。") +
      section("四、DAO 只做数据访问", "把 Sequelize 查询集中到 DAO，Service 只表达业务意图。出现慢查询时，改动范围是可预期的。") +
      section("五、错误要有语义", "`404`、`403`、`409` 不是装饰。用 `http-errors` 抛出带 code 的错误，前端才能给出准确提示。") +
      section("六、别急着消灭所有 any", "第三方库类型不全时，先在一个薄适配层里收口。重构要控制爆炸半径，不要为了类型纯粹把业务停掉。") +
      section("七、让检查进入流水线", "`tsc --noEmit` 通过只是起点，把它放进提交前或 CI，类型才不会随着时间重新退化。\n\n> 真正有价值的类型，是能在改动发生时替你报警的类型。"),
  },
  {
    title: "Vue 3 组合式 API：从能用到好用",
    category: "前端",
    tags: ["Vue", "TypeScript", "前端工程化"],
    summary: "组合式 API 的收益不在语法，而在依赖关系的显式化。",
    isRecommend: 1,
    counts: { view: 986, like: 78, favorite: 61, comment: 4 },
    days: 6,
    content:
      "第一次写 `setup` 时，很容易把选项式代码原样搬过来。真正用好组合式 API，需要换一种组织方式。\n\n" +
      section("按能力拆分，而不是按选项拆分", "把「加载文章」「筛选」「分页」各自封装成 composable，让每个函数拥有自己的状态和副作用，而不是把 data、methods、watch 拆散。") +
      section("computed 是派生，不是缓存器", "只要依赖变化就会重新计算。不要在 computed 里做请求或修改其他状态，那是 watch 或事件处理的职责。") +
      section("watch 要明确触发源", "监听一个对象和监听它的某个字段，行为完全不同。对请求参数使用 `watch` 时，优先监听拆开的基础值。\n\n```ts\nwatch([page, categoryId, sort], fetchList, { immediate: true });\n```") +
      section("把副作用关进盒子", "事件监听、定时器、请求取消，都应该在 composable 内部完成注册与清理。组件只负责调用，不负责记得清理。") +
      section("类型是文档的一部分", "给 composable 的入参和返回值写清楚类型，使用时不需要再回头读实现。这比注释更可靠。"),
  },
  {
    title: "MySQL 索引不是银弹：一次慢查询排查",
    category: "数据库",
    tags: ["MySQL", "架构"],
    summary: "从 1.8 秒到 40 毫秒，问题不在索引数量，而在索引顺序。",
    counts: { view: 754, like: 52, favorite: 33, comment: 5 },
    days: 9,
    content:
      "慢查询日志里，一条列表查询稳定在 1.8 秒。表不大，索引也不少，真正的问题是最左前缀没有匹配上。\n\n" +
      section("先看执行计划", "`EXPLAIN` 显示走了索引，但 `rows` 接近全表。走索引不等于用好了索引。") +
      section("联合索引的顺序", "查询条件是 `status + category_id + published_at`，索引却是 `(category_id, status)`。把选择性更高、过滤更稳定的字段放前面，范围条件放最后。\n\n```sql\nCREATE INDEX idx_articles_list\n  ON articles (status, category_id, published_at);\n```") +
      section("分页的隐藏成本", "`LIMIT 100000, 20` 会扫描并丢弃十万行。用游标分页或先查主键再回表，成本更可控。") +
      section("不要为每个字段建索引", "索引会拖慢写入，也占用缓存。先找到真实查询模式，再决定索引，而不是反过来。") +
      section("复盘", "这次排查最大的收获：慢查询的第一现场不是数据库，而是业务查询的构造方式。"),
  },
  {
    title: "Redis 缓存的三种失效与一次事故复盘",
    category: "后端",
    tags: ["Redis", "架构"],
    summary: "缓存穿透、击穿、雪崩，名字很像，处理方式完全不同。",
    counts: { view: 692, like: 47, favorite: 29, comment: 3 },
    days: 12,
    content:
      "一次缓存集中失效，把数据库连接池打满。事后复盘，问题不是 Redis 挂了，而是缓存策略没有边界。\n\n" +
      section("穿透：查不存在的数据", "空结果也要缓存，用短 TTL 占位，避免同一个不存在的 key 反复打数据库。") +
      section("击穿：热点 key 过期", "热点数据过期瞬间，大量请求同时回源。可以加分布式锁，或者逻辑过期 + 异步刷新。") +
      section("雪崩：大量 key 同时失效", "给 TTL 加随机抖动，避免同一时刻集体过期。\n\n```ts\nconst ttl = 300 + Math.floor(Math.random() * 60);\n```") +
      section("写操作后的失效", "先更新数据库，再删除缓存。不要试图用「双写」保证强一致，大多数业务接受短暂不一致。") +
      section("可观测性", "缓存命中率、回源 QPS、Redis 延迟，至少要有两个指标。没有观测，只能靠猜。") +
      section("结论", "缓存不是性能补丁，而是数据一致性策略的一部分。设计时就要写清楚失效边界。"),
  },
  {
    title: "从零搭建 Markdown 书籍解析管线",
    category: "技术",
    tags: ["Node.js", "TypeScript", "架构"],
    summary: "目录、章节、图片、编码：把一堆 md 文件变成可阅读的结构。",
    isRecommend: 1,
    counts: { view: 873, like: 88, favorite: 72, comment: 7 },
    days: 15,
    content:
      "用户上传的是一个文件夹，里面可能有子目录、图片、不同编码的 md。后端要把它变成稳定的卷、章、节结构。\n\n" +
      section("先定义目录语义", "子文件夹是一级卷，md 文件是一章，文中的 H1 是小节。根目录的 md 也允许作为一级章。") +
      section("排序要可预测", "文件名前缀 `01-`、`02-` 要能正确排序；中文「第一卷」「第二卷」也要按语义排，而不是按字符编码。") +
      section("图片路径重写", "上传后资源落在 `uploads/books/{id}/assets`，把 md 中的相对路径映射成可访问 URL，找不到的图片保留 alt 并标记。") +
      section("编码兼容", "UTF-8 失败时回退 GB18030，是处理中文旧文件最实用的兜底。") +
      section("事务与清理", "先建草稿书拿到 id，再写章节；失败时回滚数据库并删除临时文件，避免半成品。") +
      section("安全边界", "zip 路径穿越、符号链接、压缩炸弹都要拦截。上传功能是外部输入，不能假设用户善良。"),
  },
  {
    title: "为什么我开始用扁平化设计写博客",
    category: "生活",
    tags: ["生活感悟", "阅读"],
    summary: "去掉阴影和渐变之后，内容反而更清楚了。",
    counts: { view: 521, like: 64, favorite: 38, comment: 4 },
    days: 18,
    content:
      "这不是一篇设计理论，只是一次个人审美迁移的记录。\n\n" +
      section("从「像产品」到「像纸」", "早期博客喜欢堆卡片、阴影和渐变，后来发现读者只关心标题、正文和下一篇文章。硬边框和留白足够承担结构。") +
      section("限制反而带来自由", "固定一套色块、两种字号、三种间距，选择变少，页面反而更统一。") +
      section("可读性优先", "正文行高、段落间距、代码块对比度，这些不显眼的东西决定阅读体验。") +
      section("少一点装饰，多一点节奏", "用分割线、序号和留白建立层次，比阴影更轻，也更耐看。") +
      section("我保留的例外", "封面仍然用色块，因为书籍需要一点辨识度；但正文区域继续保持安静。"),
  },
  {
    title: "一次真实的薪资谈判：我踩过的三个坑",
    category: "生活",
    tags: ["薪资", "生活感悟"],
    summary: "不谈情怀，只谈信息差、锚点和书面确认。",
    counts: { view: 1460, like: 132, favorite: 89, comment: 8 },
    days: 21,
    content:
      "记录一次换工作的谈判过程，不构成建议，只是把当时的信息和判断写下来。\n\n" +
      section("坑一：先报了自己的底线", "对方问期望薪资时，我直接说了区间下限。后来才明白，先给数字的人会把谈判锚点让出去。更稳妥的做法是先问岗位预算和薪资结构。") +
      section("坑二：只看月薪", "年终奖、公积金基数、补贴、调薪周期，都会影响实际收入。把总包拆开算，才能比较两个 offer。") +
      section("坑三：相信口头承诺", "试用期比例、转正时间、调薪条件，只要没有写进 offer 或合同，就当作不存在。\n\n> 谈判不是对抗，是把双方的信息放在同一张桌子上。") +
      section("我最后做了什么", "列出优先级：成长空间、团队、通勤、现金收入。明确哪些可以换，哪些不能换，然后用书面形式确认关键条款。") +
      section("事后总结", "准备比话术重要。知道自己值多少、要什么、能让什么，谈判就不会变成情绪对抗。"),
  },
  {
    title: "读完《深度工作》后，我删掉了 12 个应用",
    category: "读书",
    tags: ["阅读", "效率"],
    summary: "注意力不是省出来的，是被重新分配出来的。",
    counts: { view: 634, like: 58, favorite: 66, comment: 5 },
    days: 25,
    content:
      "这本书最有用的不是「专注」两个字，而是把专注变成可安排的日程。\n\n" +
      section("把深度工作放进日历", "不是等有空才做，而是提前占住时间块。上午两小时不看消息，比晚上熬三小时更有效。") +
      section("减少切换成本", "每次切换任务，大脑都要重新加载上下文。删掉不常用的应用，不是自律表演，而是减少入口。") +
      section("给浅层工作设边界", "消息、邮件、会议集中处理，而不是随时响应。边界需要提前沟通，否则会被当成失联。") +
      section("休息也是工作的一部分", "散步、发呆、运动，让大脑进入默认模式网络。很多问题不是想出来的，是放下来的。") +
      section("我的实际变化", "没有变成效率机器，但每天能稳定完成一件需要思考的事。这已经足够。"),
  },
  {
    title: "前端工程化不是堆工具：先定义问题",
    category: "前端",
    tags: ["前端工程化", "Vue", "架构"],
    summary: "构建、规范、测试、发布，每一层都应该回答一个具体问题。",
    counts: { view: 812, like: 71, favorite: 45, comment: 3 },
    days: 28,
    content:
      "工具链很容易变成收藏夹。真正有效的工程化，是从团队的实际痛点倒推。\n\n" +
      section("先问：哪里在浪费时间", "是构建慢、联调难、还是发布靠手工？不同问题对应不同工具，不要用一套模板解决所有团队。") +
      section("构建速度", "先测量冷启动和热更新，再决定是否拆包、换构建器。没有基线的优化都是猜。") +
      section("代码规范", "ESLint、Prettier、TypeScript 各自解决不同问题。规则太多会让人绕过，规则太少等于没有。") +
      section("接口契约", "前后端共享 schema，比口头约定可靠。类型检查能提前暴露字段改名和枚举变化。") +
      section("发布与回滚", "发布流程最重要的是可回滚。没有回滚方案的自动化，只是更快的冒险。") +
      section("结论", "工程化的目标是降低协作成本，不是让配置文件看起来更专业。"),
  },
  {
    title: "给独立开发者的 API 设计清单",
    category: "后端",
    tags: ["Node.js", "架构", "TypeScript"],
    summary: "从命名、分页、错误码到幂等，一份能落地的检查表。",
    isRecommend: 1,
    counts: { view: 1042, like: 91, favorite: 77, comment: 6 },
    days: 32,
    content:
      "独立开发没有架构评审，很多决定只能自己兜底。这份清单是我每次开新接口前会过一遍的内容。\n\n" +
      section("资源命名", "用名词复数表示集合，用路径表达层级。动作尽量交给 HTTP 方法，而不是全部塞进 URL。") +
      section("统一响应", "成功、失败、分页使用同一套信封结构。前端只需要写一次解析逻辑。\n\n```json\n{ \"code\": 0, \"message\": \"success\", \"data\": [] }\n```") +
      section("分页", "明确 `page`、`pageSize`、`total` 的含义，设置最大页大小。无限滚动和页码分页可以共用同一套查询。") +
      section("错误码", "HTTP 状态码表达类别，业务 code 表达细节。不要把数据库错误直接暴露给客户端。") +
      section("幂等", "点赞、收藏、支付回调都可能重复到达。用唯一索引或幂等键保证重复请求不产生副作用。") +
      section("权限", "每个写接口都要回答：谁能改、能改哪些字段、越权时返回 403 还是 404。") +
      section("可观测性", "请求日志、慢查询、错误堆栈。出问题时，日志比猜测便宜。"),
  },
];

const articleIds = [];
for (const def of articleDefs) {
  const category = categoryMap.get(def.category);
  const publishedAt = daysAgo(def.days);
  const article = await Article.create({
    title: def.title,
    slug: makeSlug(def.title),
    summary: def.summary,
    content: def.content,
    htmlContent: renderMarkdown(def.content).html,
    coverImage: null,
    categoryId: category?.id ?? null,
    authorId: 1,
    viewCount: def.counts.view,
    likeCount: def.counts.like,
    favoriteCount: def.counts.favorite,
    commentCount: def.counts.comment,
    isTop: def.isTop ?? 0,
    isRecommend: def.isRecommend ?? 0,
    status: 1,
    publishedAt,
    createdAt: publishedAt,
    updatedAt: publishedAt,
  });
  const tags = def.tags.map((name) => tagMap.get(name)).filter(Boolean);
  if (tags.length) await article.setTags(tags);
  articleIds.push(article.id);
}

/* ------------------------------ 4. 评论 ------------------------------ */

const commentTexts = [
  "写得很清楚，尤其是边界那一段，受教了。",
  "刚好最近在做类似的重构，类型收口确实能减少很多返工。",
  "想问一下，事务里如果文件写入失败，回滚策略是怎么做的？",
  "这篇值得收藏，后面遇到慢查询再回来对照。",
  "扁平化那部分很有共鸣，少一点装饰反而更容易读。",
  "感谢分享，清单很实用。",
  "有一个不同意见：工具本身不解决问题，但好的工具能降低执行成本。",
  "期待下一篇，最好能多讲讲失败案例。",
];
const commentAuthors = [2, 3, 4, 2, 3, 4, 2, 3];
let commentCursor = 0;
for (let i = 0; i < articleIds.length; i++) {
  const articleId = articleIds[i];
  const count = 2 + (i % 3);
  const roots = [];
  for (let j = 0; j < count; j++) {
    const row = await Comment.create({
      articleId,
      parentId: null,
      userId: commentAuthors[(commentCursor + j) % commentAuthors.length],
      nickname: null,
      content: commentTexts[(commentCursor + j) % commentTexts.length],
      status: 1,
      createdAt: daysAgo(articleDefs[i].days - 1 + j * 0.1),
    });
    roots.push(row);
  }
  if (i % 2 === 0 && roots.length) {
    await Comment.create({
      articleId,
      parentId: roots[0].id,
      userId: 1,
      content: "谢谢反馈，后面会补一篇更具体的实现细节。",
      status: 1,
      createdAt: daysAgo(articleDefs[i].days - 2),
    });
  }
  commentCursor += count + 1;
}

/* ------------------------------ 5. 互动 ------------------------------ */

const interactionUsers = [1, 2, 3, 4];
for (let i = 0; i < articleIds.length; i++) {
  const articleId = articleIds[i];
  const rows = [];
  for (let u = 0; u < interactionUsers.length; u++) {
    if ((i + u) % 2 === 0) {
      rows.push({
        userId: interactionUsers[u],
        targetType: "article",
        targetId: articleId,
        actionType: "like",
      });
    }
    if ((i + u) % 3 === 0) {
      rows.push({
        userId: interactionUsers[u],
        targetType: "article",
        targetId: articleId,
        actionType: "favorite",
      });
    }
  }
  if (rows.length) {
    await UserInteraction.bulkCreate(rows, { ignoreDuplicates: true });
  }
}

/* ------------------------------ 6. 书籍分类与演示书 ------------------------------ */

const bookCategoryDefs = [
  ["技术", "编程、架构与工程实践", 1],
  ["前端", "浏览器、框架与界面", 2],
  ["后端", "服务端、数据库与基础设施", 3],
  ["文学", "小说、散文与随笔", 4],
  ["历史", "历史与人物", 5],
  ["科幻", "科幻与未来想象", 6],
  ["自我提升", "效率、习惯与成长", 7],
];
const bookCategoryMap = new Map();
for (const [name, description, sortOrder] of bookCategoryDefs) {
  const slug = makeSlug(name);
  const [row] = await BookCategory.findOrCreate({
    where: { name },
    defaults: { name, slug, description, sortOrder, bookCount: 0 },
  });
  bookCategoryMap.set(name, row);
}

// 已有的用户书籍如果没有分类，默认归到技术
await Book.update(
  { categoryId: bookCategoryMap.get("技术").id },
  { where: { categoryId: null } }
);

const bookDefs = [
  ["Node.js 服务端实战", "技术", "从路由、中间件到部署，一本偏实践的 Node.js 笔记。", 3],
  ["TypeScript 类型体操笔记", "技术", "把常见的类型推导、泛型和条件类型拆开讲。", 4],
  ["Express 架构拆解", "后端", "Controller、Service、DAO 分层在真实项目里的取舍。", 5],
  ["MySQL 索引与查询优化", "后端", "从执行计划到联合索引顺序，记录常见慢查询模式。", 6],
  ["Redis 实战笔记", "后端", "缓存、锁、排行榜与消息队列的典型用法。", 7],
  ["API 设计模式", "技术", "资源建模、错误契约、分页和幂等的设计清单。", 8],
  ["Vue 3 组件设计手记", "前端", "组合式 API、状态边界与组件复用。", 9],
  ["CSS 扁平化布局", "前端", "用边框、留白和网格构建克制而清晰的界面。", 10],
  ["前端性能优化清单", "前端", "加载、渲染、交互三个阶段的检查表。", 11],
  ["独居生活的 100 个小习惯", "文学", "关于做饭、收纳、独处和城市生活的小记录。", 12],
  ["城市散步指南", "文学", "不赶路的散步路线与沿途观察。", 13],
  ["深度工作读书笔记", "自我提升", "把专注变成日程，而不是口号。", 14],
  ["如何阅读一本书", "自我提升", "检视阅读、分析阅读与主题阅读的实践笔记。", 15],
  ["个人知识管理手册", "自我提升", "收集、整理、输出：一套可持续的个人知识流程。", 16],
  ["时间块工作法", "自我提升", "用时间块替代待办清单的实验记录。", 17],
  ["Meilisearch 搜索实践", "技术", "中文分词、索引同步与搜索降级策略。", 18],
  ["Docker 本地开发环境", "技术", "用 compose 管理数据库、缓存和搜索服务。", 19],
  ["程序员的写作课", "文学", "技术写作的结构、语气和修改方法。", 20],
];

const chapterTitles = [
  "为什么写这本书",
  "基本概念与边界",
  "一个最小可运行示例",
  "常见误区与排查",
  "把方法用在真实项目里",
];
const chapterBodies = [
  "这一章先说明问题背景：我们要解决什么、不解决什么。明确边界，比堆功能更重要。\n\n- 目标读者：有一定基础的开发者\n- 阅读方式：可以按章跳读\n- 配套代码：每章末尾给出最小示例",
  "概念的价值在于区分。把容易混淆的术语放在一起比较，画出它们的关系，再决定代码里如何命名。\n\n> 命名是设计的一部分，不是实现细节。",
  "先跑通最小闭环：输入、处理、输出。不要一开始就引入抽象，等重复出现三次再考虑封装。\n\n```ts\nconst result = await service.handle(input);\nconsole.log(result);\n```",
  "最常见的错误是过早优化和过度抽象。先测量，再修改；先写清楚，再写优雅。遇到问题时，从日志和最小复现开始。",
  "最后一章把前面的方法串起来，给出一个真实项目的改造步骤。建议一次只改一个变量，保持可回滚。",
];

const bookIds = [];
for (let i = 0; i < bookDefs.length; i++) {
  const [title, categoryName, summary, viewBase] = bookDefs[i];
  const existing = await Book.findOne({ where: { title } });
  if (existing) {
    bookIds.push(existing.id);
    if (!existing.categoryId) {
      await existing.update({ categoryId: bookCategoryMap.get(categoryName).id });
    }
    continue;
  }

  const category = bookCategoryMap.get(categoryName);
  const chapterCount = 3 + (i % 3);
  const publishedAt = daysAgo(5 + i * 3);
  const author = ["moreen", "林深", "周野", "陈默", "苏木"][i % 5];
  const book = await Book.create({
    ownerId: 1,
    categoryId: category?.id ?? null,
    title,
    slug: `seed-book-${String(i + 1).padStart(2, "0")}`,
    author,
    summary,
    coverColor: (i % 6) + 1,
    coverImage: null,
    source: "seed",
    sourcePath: null,
    volumeCount: 0,
    chapterCount,
    wordCount: 0,
    viewCount: viewBase * 37 + i * 11,
    likeCount: 12 + ((i * 7) % 80),
    favoriteCount: 6 + ((i * 5) % 50),
    status: 1,
    publishedAt,
    createdAt: publishedAt,
    updatedAt: publishedAt,
  });

  const volumes = [];
  if (chapterCount >= 4) {
    const v1 = await BookVolume.create({
      bookId: book.id,
      title: "上篇 · 基础",
      sortOrder: 0,
    });
    const v2 = await BookVolume.create({
      bookId: book.id,
      title: "下篇 · 实践",
      sortOrder: 1,
    });
    volumes.push(v1, v2);
  }

  let totalWords = 0;
  const chapterRows = [];
  for (let c = 0; c < chapterCount; c++) {
    const chapterTitle = chapterTitles[c % chapterTitles.length];
    const content = `# ${chapterTitle}\n\n${chapterBodies[c % chapterBodies.length]}\n\n## 小结\n\n${title} 的第 ${c + 1} 章到这里结束。下一章继续展开。`;
    const rendered = renderMarkdown(content, { chapterTitle });
    totalWords += rendered.wordCount;
    chapterRows.push({
      bookId: book.id,
      volumeId:
        volumes.length > 0
          ? (c < Math.ceil(chapterCount / 2) ? volumes[0].id : volumes[1].id)
          : null,
      title: chapterTitle,
      slug: `chapter-${c + 1}`,
      fileName: `${String(c + 1).padStart(2, "0")}-${chapterTitle}.md`,
      relativePath: `${String(c + 1).padStart(2, "0")}-${chapterTitle}.md`,
      sortOrder: c,
      content,
      htmlContent: rendered.html,
      headings: rendered.headings,
      wordCount: rendered.wordCount,
    });
  }
  await BookChapter.bulkCreate(chapterRows);
  await book.update({
    volumeCount: volumes.length,
    wordCount: totalWords,
    chapterCount,
  });
  bookIds.push(book.id);
}

// 给管理员书架放几本，便于验证“我的书架”
for (let i = 0; i < Math.min(6, bookIds.length); i++) {
  await UserBookShelf.findOrCreate({
    where: { userId: 1, bookId: bookIds[i] },
    defaults: {
      userId: 1,
      bookId: bookIds[i],
      readingStatus: i % 3,
      rating: i % 3 === 0 ? 8.5 : null,
      progress: i % 3 === 2 ? 100 : 20 + i * 10,
    },
  });
}

/* ------------------------------ 7. 计数与缓存 ------------------------------ */

const [categoryCounts] = await sequelize.query(
  `SELECT category_id AS categoryId, COUNT(*) AS cnt
   FROM articles WHERE status = 1 AND category_id IS NOT NULL GROUP BY category_id`
);
await Category.update({ articleCount: 0 }, { where: {} });
for (const row of categoryCounts) {
  await Category.update(
    { articleCount: Number(row.cnt) },
    { where: { id: row.categoryId } }
  );
}

const [tagCounts] = await sequelize.query(
  `SELECT at.tag_id AS tagId, COUNT(*) AS cnt
   FROM article_tags at JOIN articles a ON a.id = at.article_id
   WHERE a.status = 1 GROUP BY at.tag_id`
);
await Tag.update({ articleCount: 0 }, { where: {} });
for (const row of tagCounts) {
  await Tag.update(
    { articleCount: Number(row.cnt) },
    { where: { id: row.tagId } }
  );
}

await refreshBookCategoryCounts();

for (const pattern of [
  "api:GET:/api/articles*",
  "api:GET:/api/books*",
  "api:GET:/api/categories*",
  "api:GET:/api/tags*",
  "api:GET:/api/comments*",
  "category:*",
  "comment:*",
]) {
  await delCachePattern(pattern);
}

try {
  await rebuildArticleIndex();
  console.log("[search] 文章索引重建完成");
} catch (err) {
  console.warn("[search] 索引重建跳过：", err?.message || err);
}

console.log(
  `[done] 文章 ${articleIds.length} 篇，书籍总数 ${await Book.count()}，书籍分类 ${await BookCategory.count()}`
);
console.log(`[done] 文章 ID: ${articleIds.join(", ")}`);
process.exit(0);
