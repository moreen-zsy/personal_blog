import path from "path";
import slugify from "slugify";

const MARKDOWN_EXT = /\.(md|markdown)$/i;
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|avif)$/i;
/** 支持 "01-标题"、"02_标题"、"03 标题" 等常见序号前缀 */
const ORDER_PREFIX = /^\s*\d{1,3}(?:\s*[-_.、)\]）]\s*|\s+)(?=\S)/;

/** 统一的相对路径归一化 + 越界校验 */
export function normalizeRelativePath(input: string): string {
  if (typeof input !== "string") throw new Error("路径不是字符串");
  if (input.includes("\0")) throw new Error("路径包含非法字符");

  const value = input.replace(/\\/g, "/").normalize("NFC");
  if (!value || value.startsWith("/") || /^[a-zA-Z]:/.test(value)) {
    throw new Error("路径必须为相对路径");
  }

  const parts = value.split("/").filter((part) => part !== "" && part !== ".");
  if (parts.some((part) => part === "..")) {
    throw new Error("路径不允许包含 ..");
  }
  if (parts.length === 0) throw new Error("路径为空");
  return parts.join("/");
}

/** 将相对路径拼到 root 下，并确保没有越界 */
export function safeJoin(root: string, relativePath: string): string {
  const normalized = normalizeRelativePath(relativePath);
  const resolvedRoot = path.resolve(root);
  const target = path.resolve(resolvedRoot, normalized);
  if (target !== resolvedRoot && !target.startsWith(resolvedRoot + path.sep)) {
    throw new Error("路径越界");
  }
  return target;
}

export const isMarkdownFile = (file: string) => MARKDOWN_EXT.test(file);

export const isImageFile = (file: string) => IMAGE_EXT.test(file);

export const isHiddenPath = (relativePath: string) =>
  relativePath
    .split("/")
    .some((part) => part.startsWith(".") || part === "__MACOSX");

/** 文件名 -> 章节标题：去掉扩展名与数字序号前缀 */
export function titleFromFileName(fileName: string): string {
  const base = fileName.replace(MARKDOWN_EXT, "").trim();
  const title = base.replace(ORDER_PREFIX, "").trim();
  return title || base;
}

const CN_DIGITS: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};
const CN_UNITS: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };

/** 解析“第一卷 / 第十二章”这类中文序号，失败返回 null */
const chineseOrdinal = (input: string): number | null => {
  const match = /^第\s*([零〇一二三四五六七八九十百千两]+)\s*[卷章篇部册集]/.exec(input);
  if (!match) return null;

  let total = 0;
  let current = 0;
  for (const char of match[1]) {
    if (char in CN_DIGITS) {
      current = CN_DIGITS[char];
      continue;
    }
    const unit = CN_UNITS[char];
    if (current === 0) current = 1;
    total += current * unit;
    current = 0;
  }
  return total + current;
};

/** 自然排序：2 排在 10 前面；“第一卷”排在“第二卷”前面 */
export function naturalCompare(a: string, b: string): number {
  const ordinalA = chineseOrdinal(a);
  const ordinalB = chineseOrdinal(b);
  if (ordinalA !== null && ordinalB !== null && ordinalA !== ordinalB) {
    return ordinalA - ordinalB;
  }
  return a.localeCompare(b, "zh-CN", { numeric: true, sensitivity: "base" });
}

/** 书籍 slug：中文标题 slugify 会得到空串，此时回退到随机短标识 */
export function makeBookSlug(title: string): string {
  const slug = slugify(title, { lower: true, strict: true, locale: "zh" });
  if (slug) return slug.slice(0, 200);
  return `book-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 章 slug：优先英文标题，失败时用 chapter-序号 */
export function makeChapterSlug(title: string, index: number): string {
  const slug = slugify(title, { lower: true, strict: true, locale: "zh" });
  return (slug || `chapter-${index + 1}`).slice(0, 200);
}

/** 按扩展名给静态资源一个 Content-Type */
export function contentTypeByExtension(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  switch (ext) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".gif":
      return "image/gif";
    case ".webp":
      return "image/webp";
    case ".bmp":
      return "image/bmp";
    case ".avif":
      return "image/avif";
    default:
      return "application/octet-stream";
  }
}
