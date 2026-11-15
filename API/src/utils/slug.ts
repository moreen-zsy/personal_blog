import crypto from "crypto";
import slugify from "slugify";

/**
 * 生成 URL slug。
 *
 * slugify 在 strict 模式下会把纯中文转成空串（例如「临时验证标签」→ ""），
 * 直接写入唯一索引会触发 Duplicate entry ''。这里用名称哈希兜底，
 * 保证同一名称得到稳定、可重复的短标识，不同名称不会互相碰撞。
 */
export function makeSlug(input: string, prefix = "item", maxLength = 200): string {
  const slug = slugify(input, { lower: true, strict: true, locale: "zh" }).trim();
  if (slug) return slug.slice(0, maxLength);
  const hash = crypto.createHash("sha1").update(input).digest("hex").slice(0, 10);
  return `${prefix}-${hash}`;
}
