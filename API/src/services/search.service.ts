/**
 * 搜索服务：负责文章索引的同步（增删改）、全量重建，以及对 Meilisearch 的搜索。
 */
import { articleDao } from "../dao/article.dao.js";
import {
    ARTICLE_INDEX,
    articleIndex,
    initArticleIndex,
    meiliClient,
} from "../config/meili_config.js";
/** Meilisearch 不可用时的静默降级标记，避免每条请求都重复抛错 */
let meiliDown = false;

/**
 * 将数据库文章记录转换为 Meilisearch 文档。
 * 把关联的分类/标签/作者展平为可检索的简单字段。
 */
function toMeiliDocument(article: any) {
    const category = article.category
        ? {
              id: article.category.id,
              name: article.category.name,
              slug: article.category.slug,
          }
        : null;
    const tags = (article.tags || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
    }));
    // 只索引已审核通过的评论数量（可选）
    const approvedComments = (article.comments || []).filter(
        (c: any) => c.status === 1
    );

    return {
        id: Number(article.id),
        title: article.title,
        slug: article.slug,
        summary: article.summary || "",
        content: article.content || "",
        coverImage: article.coverImage || "",
        categoryId: article.categoryId ? Number(article.categoryId) : null,
        category: category ? category.name : "",
        categorySlug: category ? category.slug : "",
        tags: tags.map((t: any) => t.name),
        tagIds: tags.map((t: any) => t.id),
        authorId: Number(article.authorId),
        author: article.author?.nickname || article.author?.username || "",
        viewCount: article.viewCount,
        likeCount: article.likeCount,
        commentCount: approvedComments.length,
        isTop: article.isTop,
        isRecommend: article.isRecommend,
        status: article.status,
        publishedAt: article.publishedAt
            ? new Date(article.publishedAt).getTime()
            : null,
    };
}

/**
 * 将单篇文章同步到索引（新增或更新）。
 * 文章未发布（status !== 1）或不存在时，从索引删除对应文档。
 * Meilisearch 故障时捕获异常并降级（不阻断主流程，可通过 rebuildArticleIndex 恢复）。
 */
export async function syncArticleToIndex(id: number | bigint): Promise<void> {
    try {
        const article = await articleDao.findByIdForIndex(id);
        const index = articleIndex();
        if (!article || article.status !== 1) {
            const task = await index.deleteDocument(Number(id));
            await meiliClient.tasks.waitForTask(task.taskUid);
            return;
        }
        const task = await index.addDocuments([toMeiliDocument(article)]);
        await meiliClient.tasks.waitForTask(task.taskUid);
        meiliDown = false;
    } catch (err) {
        meiliDown = true;
        console.error("[MeiliSearch] 同步索引失败（已降级）:", err);
    }
}

/** 从索引删除单篇文章（容错） */
export async function removeArticleFromIndex(
    id: number | bigint
): Promise<void> {
    try {
        const task = await articleIndex().deleteDocument(Number(id));
        await meiliClient.tasks.waitForTask(task.taskUid);
        meiliDown = false;
    } catch (err) {
        meiliDown = true;
        console.error("[MeiliSearch] 删除索引文档失败（已降级）:", err);
    }
}

/**
 * 全量重建文章索引：
 * 清空索引 → 初始化设置 → 分批写入所有已发布文章。
 * 所有异步 task 均等待完成，保证清洗与写入的先后顺序。
 */
export async function rebuildArticleIndex(): Promise<void> {
    const index = articleIndex();
    await initArticleIndex();

    // 清空现有文档并等待完成
    const clearTask = await index.deleteAllDocuments();
    await meiliClient.tasks.waitForTask(clearTask.taskUid);

    // 分批写入文章并等待每批完成
    const batch = 100;
    let offset = 0;
    while (true) {
        const articles = await articleDao.findAllForIndex(offset, batch);
        if (articles.length === 0) break;

        const addTask = await index.addDocuments(
            articles.map((a: any) => toMeiliDocument(a))
        );
        await meiliClient.tasks.waitForTask(addTask.taskUid);
        offset += articles.length;
        if (articles.length < batch) break;
    }
}

/**
 * 搜索文章。
 * @param q 关键词
 * @param page 页码（从 1 开始）
 * @param pageSize 每页数量
 * @param filters 额外过滤（如 "status = 1"）
 * @param sort 排序（如 ["publishedAt:desc"]）
 */
export async function searchArticles(
    q: string,
    page = 1,
    pageSize = 10,
    filters?: string,
    sort?: string[]
) {
    if (meiliDown) {
        // Meilisearch 不可用，返回占位结果（接口不报错）
        return {
            hits: [],
            total: 0,
            page,
            pageSize,
            totalPages: 0,
            estimatedTotalHits: 0,
        };
    }

    const index = articleIndex();

    const baseQuery: any = {
        page,
        hitsPerPage: pageSize,
        attributesToHighlight: [
            "title",
            "summary",
            "content",
            "category",
            "tags",
        ],
        attributesToCrop: ["content"],
        cropLength: 120,
        highlightPreTag: "<mark>",
        highlightPostTag: "</mark>",
    };
    if (filters) baseQuery.filter = filters;
    if (sort) baseQuery.sort = sort;

    try {
        const result = await index.search(q, baseQuery);

        return {
            hits: result.hits,
            total: result.totalHits,
            page: result.page,
            pageSize: result.hitsPerPage,
            totalPages: result.totalPages,
            estimatedTotalHits: result.estimatedTotalHits,
        };
    } catch (err) {
        meiliDown = true;
        console.error("[MeiliSearch] 搜索失败（已降级）:", err);
        return {
            hits: [],
            total: 0,
            page,
            pageSize,
            totalPages: 0,
            estimatedTotalHits: 0,
        };
    }
}

/**
 * 启动时初始化索引：幂等地设置索引配置，若索引为空则全量重建。
 * 供服务启动流程调用；Meilisearch 不可用时不阻断启动。
 */
export async function ensureArticleIndex(): Promise<void> {
    try {
        const index = articleIndex();
        await initArticleIndex();
        const stats = await index.getStats();
        if (stats.numberOfDocuments === 0) {
            await rebuildArticleIndex();
        }
        meiliDown = false;
    } catch (err) {
        meiliDown = true;
        console.error(
            "[MeiliSearch] 索引初始化失败（服务可继续启动，稍后可手动重建）:",
            err
        );
    }
}
