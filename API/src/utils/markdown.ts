import { JSDOM } from "jsdom";
import DOMPurifyFactory from "dompurify";
import { marked } from "marked";
import createHttpError from "http-errors";
import type { ChapterHeading } from "../models/bookChapter.js";

const window = new JSDOM("").window;
// dompurify 的 CJS 导出是一个工厂函数；类型声明把它标成了实例
const purify = (DOMPurifyFactory as any)(window);

export interface RenderOptions {
  /** 章节标题，用于隐藏重复的首个 H1 */
  chapterTitle?: string;
  /** 把 md 中的相对资源路径解析成最终 URL；返回 null 表示找不到 */
  resolveAsset?: (src: string) => string | null;
}

export interface RenderResult {
  html: string;
  headings: ChapterHeading[];
  wordCount: number;
  text: string;
}

/** UTF-8 优先，失败回退 GB18030 */
export function decodeMarkdownBuffer(buffer: Buffer): {
  content: string;
  encoding: "utf-8" | "gb18030";
} {
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return { content: buffer.subarray(3).toString("utf8"), encoding: "utf-8" };
  }

  try {
    return {
      content: new TextDecoder("utf-8", { fatal: true }).decode(buffer),
      encoding: "utf-8",
    };
  } catch {
    try {
      return {
        content: new TextDecoder("gb18030").decode(buffer),
        encoding: "gb18030",
      };
    } catch {
      throw createHttpError(422, "Markdown 文件编码无法识别（仅支持 UTF-8 / GB18030）", {
        code: "UNSUPPORTED_ENCODING",
      });
    }
  }
}

/** 中文按字、英文按词近似统计 */
export function countWords(text: string): number {
  const cjk =
    (text.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g) || []).length;
  const latin = (
    text.replace(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g, " ").match(
      /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g
    ) || []
  ).length;
  return cjk + latin;
}

const normalizeTitle = (value: string) => value.replace(/\s+/g, "").toLowerCase();

/**
 * md -> 消毒后的 HTML + H1 小节列表 + 字数
 *
 * H1 从渲染后的 DOM 里取，天然避开代码块里的 #。
 */
export function renderMarkdown(content: string, options: RenderOptions = {}): RenderResult {
  const rawHtml = marked.parse(content, {
    gfm: true,
    breaks: false,
    async: false,
  }) as string;

  const dom = new JSDOM(`<body>${rawHtml}</body>`);
  const document = dom.window.document;

  // 1. H1 -> 小节锚点
  const headingElements = Array.from(document.querySelectorAll("h1"));
  const allHeadings: ChapterHeading[] = headingElements.map((element, index) => {
    const anchor = `section-${index + 1}`;
    element.id = anchor;
    return {
      level: 1,
      text: (element.textContent || "").trim(),
      anchor,
    };
  });

  // 2. 首个 H1 与章节标题重复时，目录里隐藏（正文保留）
  const first = allHeadings[0];
  const headings =
    first &&
    options.chapterTitle &&
    normalizeTitle(first.text) === normalizeTitle(options.chapterTitle)
      ? allHeadings.slice(1)
      : allHeadings;

  // 3. 相对图片路径重写；找不到的图片移除 src，保留 alt
  for (const image of Array.from(document.querySelectorAll("img"))) {
    const src = image.getAttribute("src") || "";
    if (!src || /^(https?:)?\/\//i.test(src) || src.startsWith("data:")) continue;
    const mapped = options.resolveAsset?.(src) ?? null;
    if (mapped) {
      image.setAttribute("src", mapped);
    } else {
      image.setAttribute("data-missing-src", src);
      image.removeAttribute("src");
    }
  }

  const text = document.body.textContent || "";

  // 4. 消毒
  const html = purify.sanitize(document.body.innerHTML, {
    ADD_ATTR: ["id", "data-missing-src"],
    FORBID_TAGS: [
      "style",
      "script",
      "iframe",
      "object",
      "embed",
      "form",
      "input",
      "button",
      "textarea",
      "select",
    ],
    FORBID_ATTR: ["style", "srcset"],
  });

  return {
    html,
    headings,
    wordCount: countWords(text),
    text,
  };
}
