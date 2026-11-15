/**
 * meilisearch 包的测试桩
 *
 * meilisearch 仅提供 ESM 产物，Jest（CJS）无法解析其真实包；
 * 测试不依赖真实 Meilisearch，这里提供满足模块加载的最小实现
 * （meili_config 在加载时会执行 new Meilisearch(...)）。
 */

export class Meilisearch {
    constructor(_config: { host: string; apiKey?: string }) {}

    index = jest.fn(() => ({
        search: jest.fn(async () => ({ hits: [], estimatedTotalHits: 0 })),
        addDocuments: jest.fn(async () => ({ taskUid: 1 })),
        updateDocuments: jest.fn(async () => ({ taskUid: 1 })),
        deleteDocument: jest.fn(async () => ({ taskUid: 1 })),
        deleteAllDocuments: jest.fn(async () => ({ taskUid: 1 })),
        updateSettings: jest.fn(async () => ({ taskUid: 1 })),
        getSettings: jest.fn(async () => ({})),
    }));

    getRawIndex = jest.fn(async () => {
        throw new Error("meilisearch stub: index not found");
    });
    createIndex = jest.fn(async () => ({ taskUid: 1 }));
    deleteIndex = jest.fn(async () => ({ taskUid: 1 }));
    getIndexes = jest.fn(async () => ({ results: [] }));
    health = jest.fn(async () => ({ status: "available" }));

    tasks = {
        waitForTask: jest.fn(async () => ({ status: "succeeded" })),
        getTask: jest.fn(async () => ({ status: "succeeded" })),
    };
}
