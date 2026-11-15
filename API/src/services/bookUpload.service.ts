import fs from "fs";
import path from "path";
import createHttpError from "http-errors";
import db from "../models/index.cjs";
import { bookDao } from "../dao/book.dao.js";
import { shelfDao } from "../dao/shelf.dao.js";
import {
  BOOK_STATUS,
  READING_STATUS,
} from "../config/constants.js";
import { extractZip, type SkippedFile } from "../utils/archive.js";
import { decodeMarkdownBuffer, renderMarkdown } from "../utils/markdown.js";
import {
  isHiddenPath,
  isImageFile,
  isMarkdownFile,
  makeBookSlug,
  makeChapterSlug,
  naturalCompare,
  normalizeRelativePath,
  safeJoin,
  titleFromFileName,
} from "../utils/bookPaths.js";
import logger from "../utils/logger.js";

const { Book, BookVolume, BookChapter, sequelize } = db;

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");
const TMP_ROOT = path.join(UPLOAD_ROOT, "tmp");
const BOOKS_ROOT = path.join(UPLOAD_ROOT, "books");

const MAX_MD_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export interface UploadedFileRef {
  path: string;
  originalname: string;
}

export interface UploadBookInput {
  ownerId: number | bigint;
  title: string;
  author?: string;
  summary?: string;
  coverColor?: number;
  categoryId?: number | bigint;
  readingStatus?: number;
  zipPath?: string;
  files?: UploadedFileRef[];
  paths?: string[];
}

interface ScannedFile {
  rel: string;
  abs: string;
  kind: "md" | "image" | "other";
  size: number;
}

interface ChapterPlan {
  volumeKey: string | null;
  title: string;
  slug: string;
  fileName: string;
  relativePath: string;
  sortOrder: number;
  content: string;
  htmlContent: string;
  headings: any;
  wordCount: number;
  text: string;
}

const walk = (root: string, current = root): ScannedFile[] => {
  const result: ScannedFile[] = [];
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    const abs = path.join(current, entry.name);
    const rel = path.relative(root, abs).split(path.sep).join("/");
    if (isHiddenPath(rel) || entry.name === "node_modules") continue;

    if (entry.isDirectory()) {
      result.push(...walk(root, abs));
      continue;
    }
    if (!entry.isFile()) continue;

    const stat = fs.statSync(abs);
    const kind = isMarkdownFile(entry.name)
      ? "md"
      : isImageFile(entry.name)
        ? "image"
        : "other";
    result.push({ rel: normalizeRelativePath(rel), abs, kind, size: stat.size });
  }
  return result;
};

const uniqueSlug = (base: string, used: Set<string>) => {
  let slug = base;
  let n = 2;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
};

const ensureUniqueBookSlug = async (title: string) => {
  const base = makeBookSlug(title);
  let slug = base;
  let n = 2;
  while (await Book.findOne({ where: { slug } })) {
    slug = `${base}-${n++}`;
  }
  return slug;
};

const parseFolderFiles = (
  workDir: string,
  files: UploadedFileRef[],
  paths: string[] | undefined
) => {
  const skipped: SkippedFile[] = [];
  files.forEach((file, index) => {
    const raw = paths?.[index] || file.originalname;
    let rel: string;
    try {
      rel = normalizeRelativePath(raw);
    } catch (err: any) {
      skipped.push({ path: raw, reason: err.message || "非法路径" });
      return;
    }
    if (isHiddenPath(rel)) {
      skipped.push({ path: rel, reason: "系统文件/隐藏文件" });
      return;
    }
    const target = safeJoin(workDir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(file.path, target);
  });
  return skipped;
};

/**
 * md 文件夹 -> 书籍
 *
 * 目录规则：
 *  - 根目录 md：章（一级），文件内 H1：小节（二级）
 *  - 子文件夹：卷（一级），文件夹内 md：章（二级），H1：小节（三级）
 *  - 只识别一层子文件夹，更深路径压平进章节标题
 */
export const bookUploadService = {
  async upload(input: UploadBookInput) {
    if (!input.zipPath && (!input.files || input.files.length === 0)) {
      throw createHttpError(400, "请上传 zip 压缩包或 md 文件夹", {
        code: "NO_FILES",
      });
    }

    fs.mkdirSync(TMP_ROOT, { recursive: true });
    fs.mkdirSync(BOOKS_ROOT, { recursive: true });
    const workDir = fs.mkdtempSync(path.join(TMP_ROOT, "book-"));

    let book: any = null;
    let finalDir: string | null = null;

    try {
      // 1. 解压 / 复制到临时工作目录
      const skipped: SkippedFile[] = [];
      if (input.zipPath) {
        const report = extractZip(input.zipPath, workDir);
        skipped.push(...report.skipped);
      } else {
        skipped.push(...parseFolderFiles(workDir, input.files!, input.paths));
      }

      // 2. 扫描
      const rawScanned = walk(workDir);
      // 浏览器选文件夹 / 压缩整个文件夹时，通常会多出一层同名根目录，按内容解析
      const firstSegments = new Set(
        rawScanned.map((file) => file.rel.split("/")[0])
      );
      const rootPrefix =
        firstSegments.size === 1 && rawScanned.every((file) => file.rel.includes("/"))
          ? rawScanned[0].rel.split("/")[0]
          : null;
      const scanned = rootPrefix
        ? rawScanned.map((file) => ({
            ...file,
            rel: file.rel.slice(rootPrefix.length + 1),
          }))
        : rawScanned;

      const mdFiles = scanned.filter((file) => file.kind === "md");
      const imageFiles = scanned.filter((file) => file.kind === "image");
      skipped.push(
        ...scanned
          .filter((file) => file.kind === "other")
          .map((file) => ({ path: file.rel, reason: "不支持的文件类型" }))
      );

      if (mdFiles.length === 0) {
        throw createHttpError(400, "没有找到 Markdown 文件", {
          code: "NO_MARKDOWN",
        });
      }

      for (const file of mdFiles) {
        if (file.size > MAX_MD_BYTES) {
          throw createHttpError(400, `Markdown 文件过大：${file.rel}`, {
            code: "MD_TOO_LARGE",
          });
        }
      }
      for (const file of imageFiles) {
        if (file.size > MAX_IMAGE_BYTES) {
          throw createHttpError(400, `图片过大：${file.rel}`, {
            code: "IMAGE_TOO_LARGE",
          });
        }
      }

      // 3. 先建书籍草稿行，拿到 id 用于资源 URL
      const slug = await ensureUniqueBookSlug(input.title);
      book = await Book.create({
        ownerId: input.ownerId,
        title: input.title,
        slug,
        author: input.author || null,
        summary: input.summary || null,
        coverColor: input.coverColor ?? 1,
        categoryId: input.categoryId ? Number(input.categoryId) : null,
        source: "md_upload",
        status: BOOK_STATUS.DRAFT,
        publishedAt: null,
      });
      const bookId = Number(book.id);

      finalDir = path.join(BOOKS_ROOT, String(bookId));
      const assetsDir = path.join(finalDir, "assets");
      const sourceDir = path.join(finalDir, "source");

      // 4. 复制图片资源，建立相对路径 -> URL 映射
      const assetMap = new Map<string, string>();
      for (const image of imageFiles) {
        const target = safeJoin(assetsDir, image.rel);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(image.abs, target);
        const url = `/uploads/books/${bookId}/assets/${image.rel
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`;
        assetMap.set(image.rel, url);
        assetMap.set(image.rel.toLowerCase(), url);
      }

      const resolveAsset = (src: string, mdRel: string): string | null => {
        let clean = src.split("#")[0].split("?")[0].trim();
        if (!clean) return null;
        try {
          clean = decodeURIComponent(clean);
        } catch {
          // 保留原值
        }
        clean = clean.replace(/\\/g, "/");

        let rel: string;
        if (clean.startsWith("/")) {
          rel = clean.replace(/^\/+/, "");
        } else {
          rel = path.posix.normalize(
            path.posix.join(path.posix.dirname(mdRel), clean)
          );
        }
        if (rel === ".." || rel.startsWith("../") || rel.startsWith("/")) {
          return null;
        }
        return (
          assetMap.get(rel) ||
          assetMap.get(rel.normalize("NFC")) ||
          assetMap.get(rel.toLowerCase()) ||
          null
        );
      };

      // 5. 按顶层条目排序：文件夹=卷，根 md=章
      const topKeys = Array.from(
        new Set(mdFiles.map((file) => file.rel.split("/")[0]))
      ).sort(naturalCompare);

      const chapterPlans: ChapterPlan[] = [];
      const volumePlans: { key: string; title: string; sortOrder: number }[] = [];
      const usedSlugs = new Set<string>();
      const warnings: { path: string; message: string }[] = [];
      if (rootPrefix) {
        warnings.push({
          path: rootPrefix,
          message: "已忽略顶层目录，按目录内容解析",
        });
      }
      let sortOrder = 0;

      for (const [topIndex, key] of topKeys.entries()) {
        const rootMd = mdFiles.find((file) => file.rel === key);
        const volumeFiles = mdFiles
          .filter((file) => file.rel.startsWith(`${key}/`))
          .sort((a, b) => naturalCompare(a.rel, b.rel));

        // 根目录 md -> 一级章
        if (rootMd) {
          const title = titleFromFileName(path.posix.basename(rootMd.rel));
          const plan = this.buildChapterPlan(
            rootMd,
            title,
            makeChapterSlug(title, sortOrder),
            null,
            sortOrder++,
            resolveAsset,
            usedSlugs
          );
          chapterPlans.push(plan);
        }

        // 子文件夹 -> 卷
        if (volumeFiles.length > 0) {
          const volumeKey = key;
          volumePlans.push({
            key: volumeKey,
            title: key,
            sortOrder: topIndex,
          });

          for (const file of volumeFiles) {
            const parts = file.rel.split("/");
            if (parts.length > 2) {
              warnings.push({
                path: file.rel,
                message: "超过一层子目录，已压平到章节标题",
              });
            }
            const fileName = parts[parts.length - 1];
            const prefix = parts.slice(1, -1).join(" / ");
            const baseTitle = titleFromFileName(fileName);
            const title = prefix ? `${prefix} / ${baseTitle}` : baseTitle;

            const plan = this.buildChapterPlan(
              file,
              title,
              makeChapterSlug(title, sortOrder),
              volumeKey,
              sortOrder++,
              resolveAsset,
              usedSlugs
            );
            chapterPlans.push(plan);
          }
        }
      }

      // 6. 事务写入卷 / 章 / 统计
      const totalWords = chapterPlans.reduce((sum, plan) => sum + plan.wordCount, 0);
      const sectionCount = chapterPlans.reduce(
        (sum, plan) => sum + (Array.isArray(plan.headings) ? plan.headings.length : 0),
        0
      );

      await sequelize.transaction(async (transaction: any) => {
        let volumeIdByKey = new Map<string, number>();

        if (volumePlans.length > 0) {
          const volumeRows = await bookDao.bulkCreateVolumes(
            volumePlans.map((volume) => ({
              bookId,
              title: volume.title,
              sortOrder: volume.sortOrder,
            })),
            transaction
          );
          volumeIdByKey = new Map(
            volumeRows.map((row: any, index: number) => [
              volumePlans[index].key,
              Number(row.id),
            ])
          );
        }

        await bookDao.bulkCreateChapters(
          chapterPlans.map((plan) => ({
            bookId,
            volumeId: plan.volumeKey
              ? volumeIdByKey.get(plan.volumeKey) ?? null
              : null,
            title: plan.title,
            slug: plan.slug,
            fileName: plan.fileName,
            relativePath: plan.relativePath,
            sortOrder: plan.sortOrder,
            content: plan.content,
            htmlContent: plan.htmlContent,
            headings: plan.headings,
            wordCount: plan.wordCount,
          })),
          transaction
        );

        const summary =
          input.summary ||
          (chapterPlans[0]?.text || "").replace(/\s+/g, " ").trim().slice(0, 200) ||
          null;

        await Book.update(
          {
            summary,
            sourcePath: `books/${bookId}/source`,
            volumeCount: volumePlans.length,
            chapterCount: chapterPlans.length,
            wordCount: totalWords,
            status: BOOK_STATUS.PUBLISHED,
            publishedAt: new Date(),
          },
          { where: { id: bookId }, transaction }
        );
      });

      // 7. 归档源文件（保留原始目录结构）
      fs.mkdirSync(sourceDir, { recursive: true });
      fs.cpSync(workDir, sourceDir, { recursive: true });

      // 8. 上传者自己的书架默认状态
      await shelfDao.upsert(input.ownerId, bookId, {
        readingStatus: input.readingStatus ?? READING_STATUS.WANT,
      });

      const fresh = await bookDao.findById(bookId);
      return {
        book: fresh,
        report: {
          volumes: volumePlans.length,
          chapters: chapterPlans.length,
          sections: sectionCount,
          images: imageFiles.length,
          wordCount: totalWords,
          skipped,
          warnings,
        },
      };
    } catch (err) {
      // 清理半成品：先删文件，再删书籍行
      try {
        if (finalDir && fs.existsSync(finalDir)) {
          fs.rmSync(finalDir, { recursive: true, force: true });
        }
      } catch (cleanupErr) {
        logger.error("清理书籍目录失败:", cleanupErr);
      }
      if (book?.id) {
        try {
          await Book.destroy({ where: { id: book.id } });
        } catch (cleanupErr) {
          logger.error("清理书籍记录失败:", cleanupErr);
        }
      }
      throw err;
    } finally {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch (cleanupErr) {
        logger.warn("清理上传临时目录失败:", cleanupErr);
      }
      if (input.zipPath) {
        try {
          fs.rmSync(input.zipPath, { force: true });
        } catch (cleanupErr) {
          logger.warn("清理上传临时 zip 失败:", cleanupErr);
        }
      }
      if (input.files) {
        for (const file of input.files) {
          try {
            fs.rmSync(file.path, { force: true });
          } catch (cleanupErr) {
            logger.warn("清理上传临时文件失败:", cleanupErr);
          }
        }
      }
    }
  },

  buildChapterPlan(
    file: ScannedFile,
    title: string,
    slug: string,
    volumeKey: string | null,
    sortOrder: number,
    resolveAsset: (src: string, mdRel: string) => string | null,
    usedSlugs: Set<string>
  ): ChapterPlan {
    const buffer = fs.readFileSync(file.abs);
    const { content } = decodeMarkdownBuffer(buffer);
    const rendered = renderMarkdown(content, {
      chapterTitle: title,
      resolveAsset: (src) => resolveAsset(src, file.rel),
    });

    return {
      volumeKey,
      title,
      slug: uniqueSlug(slug, usedSlugs),
      fileName: path.posix.basename(file.rel),
      relativePath: file.rel,
      sortOrder,
      content,
      htmlContent: rendered.html,
      headings: rendered.headings,
      wordCount: rendered.wordCount,
      text: rendered.text,
    };
  },
};
