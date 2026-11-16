/**
 * Meilisearch 配置与客户端
 * 负责创建全局客户端、定义索引结构、初始化索引（同步 MySQL 数据到全文索引）。
 */
import { Meilisearch } from "meilisearch";

const MEILI_HOST = process.env.MEILI_HOST || "http://127.0.0.1:7700";
const MEILI_MASTER_KEY = process.env.MEILI_MASTER_KEY || "";

/** 文章索引名称 */
export const ARTICLE_INDEX = "articles";

/** 文章搜索可检索字段（参与排序/过滤/高亮的字段） */
export const ARTICLE_SEARCHABLE_ATTRIBUTES = [
    "title",
    "summary",
    "content",
    "category",
    "tags",
];

/** 文章索引中用于排序的字段 */
export const ARTICLE_SORTABLE_ATTRIBUTES = [
    "publishedAt",
    "viewCount",
    "likeCount",
    "commentCount",
];

/** 文章索引中用于过滤的字段 */
export const ARTICLE_FILTERABLE_ATTRIBUTES = [
    "status",
    "categoryId",
    "isTop",
    "isRecommend",
];

/**
 * 全局单例 Meilisearch 客户端。
 * apiKey 传 master key（服务端安全建议使用受限 key，此处先用 master key）。
 */
export const meiliClient = new Meilisearch({
    host: MEILI_HOST,
    apiKey: MEILI_MASTER_KEY,
});

/** 获取文章索引 */
export function articleIndex() {
    return meiliClient.index(ARTICLE_INDEX);
}

/**
 * 创建/更新文章索引设置（可检索、可排序、可过滤字段）。
 * 幂等，可重复调用。
 */
/**
 * 确保文章索引存在且 primaryKey 为 "id"。
 * - 不存在则创建（显式指定 primaryKey，避免多 id 字段推断失败）
 * - 已存在但 primaryKey 不正确时删除重建
 */
function isIndexNotFound(err: any): boolean {
    // meilisearch 0.60 把错误码放在 cause 里，同时保留 HTTP 404 兜底
    return (
        err?.code === "index_not_found" ||
        err?.cause?.code === "index_not_found" ||
        err?.response?.status === 404
    );
}

async function ensureIndexExists(): Promise<void> {
    let exists = true;
    let primaryKey: string | undefined;
    try {
        const raw = await meiliClient.getRawIndex(ARTICLE_INDEX);
        primaryKey = raw.primaryKey;
    } catch (err: any) {
        if (isIndexNotFound(err)) {
            exists = false;
        } else {
            throw err;
        }
    }

    // 已存在且主键正确，无需处理
    if (exists && primaryKey === "id") {
        return;
    }

    // 已存在但主键错误，先删除
    if (exists && primaryKey !== "id") {
        const delTask = await meiliClient.deleteIndex(ARTICLE_INDEX);
        await meiliClient.tasks.waitForTask(delTask.taskUid);
    }

    // 创建索引并显式指定主键
    const createTask = await meiliClient.createIndex(ARTICLE_INDEX, {
        primaryKey: "id",
    });
    await meiliClient.tasks.waitForTask(createTask.taskUid);
}

/**
 * 创建/更新文章索引设置（可检索、可排序、可过滤字段）。
 * 幂等，可重复调用。
 */
export async function initArticleIndex(): Promise<void> {
    const index = articleIndex();
    await ensureIndexExists();
    // updateSettings 返回一个异步 task，需等待完成，否则后续 getStats 会 404。
    const task = await index.updateSettings({
        searchableAttributes: ARTICLE_SEARCHABLE_ATTRIBUTES,
        sortableAttributes: ARTICLE_SORTABLE_ATTRIBUTES,
        filterableAttributes: ARTICLE_FILTERABLE_ATTRIBUTES,
        // 返回检索字段，供服务端二次过滤/展示
        displayedAttributes: [
            "id",
            "title",
            "slug",
            "summary",
            "content",
            "coverImage",
            "categoryId",
            "category",
            "tags",
            "authorId",
            "author",
            "viewCount",
            "likeCount",
            "commentCount",
            "isTop",
            "isRecommend",
            "status",
            "publishedAt",
        ],
    });
    await meiliClient.tasks.waitForTask(task.taskUid);
}
