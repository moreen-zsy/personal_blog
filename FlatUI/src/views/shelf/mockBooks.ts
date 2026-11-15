/**
 * 书架 mock 数据（临时）
 *
 * 后端书籍接口（md 文件/文件夹上传、两级目录树）尚未实现，
 * 这里的字段即为预留的前后端契约，接口就绪后替换数据源即可，
 * 页面组件无需改动。
 *
 * 约定：最多展示 20 本，支持按点赞 / 发布时间 / 收藏排序（纯前端）。
 */
export interface Book {
  id: number;
  title: string;
  author: string;
  /** 封面色块 1-6，对应 .cover-N 类（无版权图的扁平解法） */
  cover: number;
  status: "reading" | "done" | "want";
  rating: string;
  /** 章节数（目录树：文件名 → md 一级标题） */
  chapters: number;
  likeCount: number;
  favoriteCount: number;
  /** ISO 日期，用于时间排序 */
  publishedAt: string;
}

export const mockBooks: Book[] = [
  { id: 1, title: "计算机程序设计艺术", author: "DONALD KNUTH", cover: 1, status: "reading", rating: "9.5/10", chapters: 42, likeCount: 128, favoriteCount: 64, publishedAt: "2026-10-12" },
  { id: 2, title: "设计模式", author: "RALPH JOHNSON", cover: 2, status: "done", rating: "8.8/10", chapters: 23, likeCount: 96, favoriteCount: 51, publishedAt: "2026-09-30" },
  { id: 3, title: "重构：改善既有代码的设计", author: "MARTIN FOWLER", cover: 3, status: "done", rating: "9.0/10", chapters: 42, likeCount: 143, favoriteCount: 87, publishedAt: "2026-09-18" },
  { id: 4, title: "程序设计的思维方式", author: "EDSGER DIJKSTRA", cover: 4, status: "want", rating: "—", chapters: 17, likeCount: 45, favoriteCount: 30, publishedAt: "2026-09-02" },
  { id: 5, title: "程序与编程", author: "GRACE HOPPER", cover: 5, status: "reading", rating: "8.2/10", chapters: 19, likeCount: 67, favoriteCount: 38, publishedAt: "2026-08-21" },
  { id: 6, title: "软件随想录", author: "JOEL SPOLSKY", cover: 6, status: "done", rating: "8.6/10", chapters: 34, likeCount: 112, favoriteCount: 72, publishedAt: "2026-08-09" },
  { id: 7, title: "只是好玩", author: "LINUS TORVALDS", cover: 3, status: "done", rating: "8.4/10", chapters: 12, likeCount: 89, favoriteCount: 44, publishedAt: "2026-07-27" },
  { id: 8, title: "大教堂与集市", author: "JOHN GETTYS", cover: 1, status: "want", rating: "—", chapters: 9, likeCount: 76, favoriteCount: 55, publishedAt: "2026-07-15" },
  { id: 9, title: "深入理解计算机系统", author: "RANDY BRYANT", cover: 2, status: "reading", rating: "9.3/10", chapters: 38, likeCount: 156, favoriteCount: 98, publishedAt: "2026-07-01" },
  { id: 10, title: "算法导论", author: "THOMAS CORMEN", cover: 4, status: "done", rating: "9.1/10", chapters: 35, likeCount: 134, favoriteCount: 91, publishedAt: "2026-06-19" },
  { id: 11, title: "编译原理", author: "ALFRED AHO", cover: 5, status: "want", rating: "—", chapters: 26, likeCount: 52, favoriteCount: 33, publishedAt: "2026-06-05" },
  { id: 12, title: "Unix编程艺术", author: "ERIC RAYMOND", cover: 6, status: "done", rating: "8.7/10", chapters: 14, likeCount: 98, favoriteCount: 61, publishedAt: "2026-05-24" },
  { id: 13, title: "代码整洁之道", author: "ROBERT C. MARTIN", cover: 1, status: "done", rating: "8.9/10", chapters: 15, likeCount: 121, favoriteCount: 79, publishedAt: "2026-05-10" },
  { id: 14, title: "修改代码的艺术", author: "MICHAEL FEATHERS", cover: 3, status: "reading", rating: "8.8/10", chapters: 21, likeCount: 73, favoriteCount: 47, publishedAt: "2026-04-28" },
  { id: 15, title: "设计数据密集型应用", author: "MARTIN KLEPPMANN", cover: 2, status: "done", rating: "9.6/10", chapters: 12, likeCount: 187, favoriteCount: 122, publishedAt: "2026-04-14" },
  { id: 16, title: "计算机网络：自顶向下方法", author: "JAMES KUROSE", cover: 5, status: "want", rating: "—", chapters: 29, likeCount: 41, favoriteCount: 26, publishedAt: "2026-03-31" },
  { id: 17, title: "数据结构与算法分析", author: "MARK ALLEN WEISS", cover: 4, status: "reading", rating: "8.3/10", chapters: 24, likeCount: 58, favoriteCount: 35, publishedAt: "2026-03-17" },
  { id: 18, title: "人月神话", author: "FRED BROOKS", cover: 6, status: "done", rating: "9.2/10", chapters: 11, likeCount: 165, favoriteCount: 103, publishedAt: "2026-03-03" },
  { id: 19, title: "程序员修炼之道", author: "DAVID THOMAS", cover: 1, status: "done", rating: "8.7/10", chapters: 20, likeCount: 102, favoriteCount: 68, publishedAt: "2026-02-17" },
  { id: 20, title: "黑客与画家", author: "PAUL GRAHAM", cover: 3, status: "want", rating: "—", chapters: 16, likeCount: 148, favoriteCount: 95, publishedAt: "2026-02-03" },
];
