import AdmZip from "adm-zip";
import fs from "fs";
import path from "path";
import createHttpError from "http-errors";
import { isHiddenPath, normalizeRelativePath, safeJoin } from "./bookPaths.js";

const MAX_FILES = 500;
const MAX_TOTAL_BYTES = 200 * 1024 * 1024;
const MAX_SINGLE_BYTES = 20 * 1024 * 1024;

export interface SkippedFile {
  path: string;
  reason: string;
}

export interface ExtractReport {
  files: number;
  totalBytes: number;
  skipped: SkippedFile[];
}

/** zip 条目名可能是 GBK（Windows 压缩），带替换字符时用 gb18030 重解 */
function decodeEntryName(entry: AdmZip.IZipEntry): string {
  let name = entry.entryName;
  if (/\uFFFD/.test(name) && entry.rawEntryName) {
    try {
      name = new TextDecoder("gb18030").decode(entry.rawEntryName);
    } catch {
      // 保持原值，交给后续 skipped 报告
    }
  }
  return name;
}

const isSymlink = (attr: number) => ((attr >>> 16) & 0o170000) === 0o120000;

export function extractZip(zipPath: string, targetDir: string): ExtractReport {
  let zip: AdmZip;
  try {
    zip = new AdmZip(zipPath);
  } catch {
    throw createHttpError(400, "压缩包无法解析", { code: "INVALID_ZIP" });
  }

  const entries = zip.getEntries();
  if (entries.length > MAX_FILES * 2) {
    throw createHttpError(400, "压缩包内文件过多", { code: "TOO_MANY_FILES" });
  }

  const report: ExtractReport = { files: 0, totalBytes: 0, skipped: [] };

  for (const entry of entries) {
    if (entry.isDirectory) continue;

    const rawName = decodeEntryName(entry);
    let relativePath: string;
    try {
      relativePath = normalizeRelativePath(rawName);
    } catch (err: any) {
      report.skipped.push({ path: rawName, reason: err.message || "非法路径" });
      continue;
    }

    if (isHiddenPath(relativePath)) {
      report.skipped.push({ path: relativePath, reason: "系统文件/隐藏文件" });
      continue;
    }

    if (isSymlink(entry.header.attr)) {
      throw createHttpError(400, "压缩包包含符号链接，已拒绝", {
        code: "SYMLINK_NOT_ALLOWED",
      });
    }

    const size = Number(entry.header.size || 0);
    const compressedSize = Number(entry.header.compressedSize || 0);
    if (size > MAX_SINGLE_BYTES) {
      throw createHttpError(400, `文件过大：${relativePath}`, {
        code: "FILE_TOO_LARGE",
      });
    }
    if (compressedSize > 0 && size > 10 * 1024 * 1024 && size / compressedSize > 200) {
      throw createHttpError(400, "压缩比异常，疑似 zip bomb", {
        code: "ZIP_BOMB_SUSPECTED",
      });
    }

    report.files += 1;
    report.totalBytes += size;
    if (report.files > MAX_FILES) {
      throw createHttpError(400, "压缩包内文件过多", { code: "TOO_MANY_FILES" });
    }
    if (report.totalBytes > MAX_TOTAL_BYTES) {
      throw createHttpError(400, "解压后总大小超限", { code: "TOTAL_SIZE_EXCEEDED" });
    }

    const target = safeJoin(targetDir, relativePath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, entry.getData());
  }

  return report;
}
