<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import {
  BookOpen,
  Eye,
  Heart,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from "@lucide/vue";
import { useAuthStore } from "@/stores/authStore";
import {
  apiErrorMessage,
  bookApi,
  getTestToken,
  setTestToken,
  type BookDetail,
  type BookSummary,
  type ChapterResponse,
  type TocNode,
  type UploadReport,
} from "@/lib/bookApi";

const authStore = useAuthStore();

/* ------------------------------ 通用状态 ------------------------------ */

const busy = ref("");
const message = ref<{ type: "ok" | "err"; text: string } | null>(null);

function notify(type: "ok" | "err", text: string) {
  message.value = { type, text };
}

function withBusy<T>(key: string, fn: () => Promise<T>): Promise<T | undefined> {
  busy.value = key;
  message.value = null;
  return fn()
    .catch((err) => {
      notify("err", apiErrorMessage(err));
      return undefined;
    })
    .finally(() => {
      busy.value = "";
    });
}

/* ------------------------------ Token ------------------------------ */

const tokenInput = ref(getTestToken());
const effectiveToken = computed(() => authStore.token || tokenInput.value);

function saveToken() {
  setTestToken(tokenInput.value.trim());
  notify("ok", "测试 token 已保存");
}

function clearToken() {
  tokenInput.value = "";
  setTestToken("");
  notify("ok", "测试 token 已清除");
}

/* ------------------------------ 列表 ------------------------------ */

type ListingMode = "public" | "shelf";

const mode = ref<ListingMode>("public");
const sort = ref<"latest" | "like" | "favorite" | "views">("latest");
const keyword = ref("");
const page = ref(1);
const pageSize = 12;
const total = ref(0);
const books = ref<BookSummary[]>([]);
const listLoading = ref(false);

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

const statusText: Record<number, string> = { 0: "草稿", 1: "公开", 2: "回收站" };
const readingText: Record<number, string> = { 0: "想读", 1: "在读", 2: "读完" };

async function loadPage(nextPage = page.value) {
  listLoading.value = true;
  message.value = null;
  try {
    const params: Record<string, unknown> = {
      page: nextPage,
      pageSize,
      sort: sort.value,
    };
    if (mode.value === "public" && keyword.value.trim()) {
      params.keyword = keyword.value.trim();
    }
    const res =
      mode.value === "public" ? await bookApi.list(params) : await bookApi.shelf(params);
    books.value = res.data ?? [];
    total.value = res.pagination?.total ?? books.value.length;
    page.value = nextPage;
  } catch (err) {
    notify("err", apiErrorMessage(err));
  } finally {
    listLoading.value = false;
  }
}

function switchMode(next: ListingMode) {
  mode.value = next;
  page.value = 1;
  void loadPage(1);
}

/* ------------------------------ 详情 ------------------------------ */

const selected = ref<BookDetail | null>(null);
const detailLoading = ref(false);
const ratingInput = ref<number | null>(null);

async function openBook(id: number | string) {
  detailLoading.value = true;
  chapterData.value = null;
  try {
    const res = await bookApi.detail(id);
    selected.value = res.data;
    ratingInput.value =
      res.data.shelf?.rating === null || res.data.shelf?.rating === undefined
        ? null
        : Number(res.data.shelf.rating);
    void bookApi.view(id).catch(() => undefined);
  } catch (err) {
    notify("err", apiErrorMessage(err));
  } finally {
    detailLoading.value = false;
  }
}

async function refreshSelected() {
  if (!selected.value) return;
  try {
    const res = await bookApi.detail(selected.value.id);
    selected.value = res.data;
    ratingInput.value =
      res.data.shelf?.rating === null || res.data.shelf?.rating === undefined
        ? null
        : Number(res.data.shelf.rating);
  } catch (err) {
    notify("err", apiErrorMessage(err));
  }
}

const likeBusy = computed(() => busy.value === "like");
const favoriteBusy = computed(() => busy.value === "favorite");

async function toggleLike() {
  if (!selected.value) return;
  await withBusy("like", async () => {
    if (selected.value!.liked) await bookApi.unlike(selected.value!.id);
    else await bookApi.like(selected.value!.id);
    await refreshSelected();
    notify("ok", selected.value?.liked ? "已点赞" : "已取消点赞");
  });
}

async function toggleFavorite() {
  if (!selected.value) return;
  await withBusy("favorite", async () => {
    if (selected.value!.favorited) await bookApi.unfavorite(selected.value!.id);
    else await bookApi.favorite(selected.value!.id);
    await refreshSelected();
    notify("ok", selected.value?.favorited ? "已收藏" : "已取消收藏");
  });
}

async function updateShelf(status: number | null) {
  if (!selected.value) return;
  await withBusy("shelf", async () => {
    if (status === null) {
      await bookApi.removeShelf(selected.value!.id);
    } else {
      await bookApi.setShelf(selected.value!.id, { readingStatus: status });
    }
    await refreshSelected();
    await loadPage();
    notify("ok", status === null ? "已移出书架" : `阅读状态：${readingText[status]}`);
  });
}

async function saveRating() {
  if (!selected.value) return;
  await withBusy("rating", async () => {
    await bookApi.setShelf(selected.value!.id, { rating: ratingInput.value });
    await refreshSelected();
    notify("ok", "评分已保存");
  });
}

async function removeBook(force: boolean) {
  if (!selected.value) return;
  const tip = force
    ? "彻底删除会同时删除书籍记录与 uploads 下的资源文件，确定继续？"
    : "将书籍移入回收站，确定继续？";
  if (!window.confirm(tip)) return;
  await withBusy("delete", async () => {
    if (force) await bookApi.forceDelete(selected.value!.id);
    else await bookApi.remove(selected.value!.id);
    selected.value = null;
    chapterData.value = null;
    await loadPage();
    notify("ok", force ? "已彻底删除" : "已移入回收站");
  });
}

async function restoreBook() {
  if (!selected.value) return;
  await withBusy("restore", async () => {
    await bookApi.restore(selected.value!.id);
    await refreshSelected();
    await loadPage();
    notify("ok", "已恢复为公开");
  });
}

/* ------------------------------ 章节 ------------------------------ */

const chapterData = ref<ChapterResponse | null>(null);
const chapterLoading = ref(false);

async function openChapter(chapterId: number | string) {
  if (!selected.value) return;
  chapterLoading.value = true;
  try {
    const res = await bookApi.chapter(selected.value.id, chapterId);
    chapterData.value = res.data;
  } catch (err) {
    notify("err", apiErrorMessage(err));
  } finally {
    chapterLoading.value = false;
  }
}

function tocChapter(node: TocNode) {
  return node.type === "chapter" ? node : null;
}

function tocVolume(node: TocNode) {
  return node.type === "volume" ? node : null;
}

/* ------------------------------ 上传 ------------------------------ */

const form = reactive({
  title: "",
  author: "",
  summary: "",
  coverColor: 1,
  readingStatus: 0,
});

const zipInput = ref<HTMLInputElement | null>(null);
const folderInput = ref<HTMLInputElement | null>(null);
const zipFile = ref<File | null>(null);
const folderFiles = ref<File[]>([]);
const uploadReport = ref<UploadReport | null>(null);
const uploadedBook = ref<BookSummary | null>(null);

function onZipChange(event: Event) {
  const files = (event.target as HTMLInputElement).files;
  zipFile.value = files?.[0] ?? null;
  if (zipFile.value) folderFiles.value = [];
}

function onFolderChange(event: Event) {
  const files = (event.target as HTMLInputElement).files;
  folderFiles.value = files ? Array.from(files) : [];
  if (folderFiles.value.length) zipFile.value = null;
}

function resetUpload() {
  form.title = "";
  form.author = "";
  form.summary = "";
  form.coverColor = 1;
  form.readingStatus = 0;
  zipFile.value = null;
  folderFiles.value = [];
  if (zipInput.value) zipInput.value.value = "";
  if (folderInput.value) folderInput.value.value = "";
}

async function submitUpload() {
  if (!form.title.trim()) {
    notify("err", "请填写书名");
    return;
  }
  if (!zipFile.value && folderFiles.value.length === 0) {
    notify("err", "请选择 zip 压缩包或 md 文件夹");
    return;
  }

  await withBusy("upload", async () => {
    const fd = new FormData();
    fd.append("title", form.title.trim());
    if (form.author.trim()) fd.append("author", form.author.trim());
    if (form.summary.trim()) fd.append("summary", form.summary.trim());
    fd.append("coverColor", String(form.coverColor));
    fd.append("readingStatus", String(form.readingStatus));

    if (zipFile.value) {
      fd.append("bookZip", zipFile.value, zipFile.value.name);
    } else {
      for (const file of folderFiles.value) {
        fd.append("files", file, file.name);
        fd.append("paths", (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name);
      }
    }

    const res = await bookApi.upload(fd);
    uploadedBook.value = res.data.book;
    uploadReport.value = res.data.report;
    notify("ok", `上传成功：${res.data.report.chapters} 章 / ${res.data.report.volumes} 卷`);
    resetUpload();
    await loadPage(1);
    await openBook(res.data.book.id);
  });
}
</script>

<template>
  <div class="mx-auto max-w-[1180px] px-6 py-10">
    <header class="border-b-2 border-border pb-8">
      <p class="mb-3 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
        // DEV · BOOKS API
      </p>
      <h1 class="text-[clamp(2rem,4vw,3rem)] leading-tight font-bold tracking-[-0.03em]">书籍接口测试台</h1>
      <p class="mt-3 max-w-[75ch] text-sm text-muted-foreground">
        覆盖上传解析、目录、章节阅读、书架状态、点赞收藏与回收站。测试 token 仅保存在本地 localStorage。
      </p>
    </header>

    <!-- Token -->
    <section class="flex flex-wrap items-end gap-3 border-b-2 border-border py-5">
      <label class="flex min-w-72 flex-1 flex-col gap-1.5">
        <span class="font-mono text-[11px] font-bold tracking-[0.1em] uppercase">测试 Token</span>
        <input
          v-model="tokenInput"
          type="password"
          placeholder="Bearer 后面的 JWT；已登录时可留空"
          class="h-10 border-2 border-border bg-background px-3 font-mono text-xs outline-none focus:border-[var(--ring)]"
        />
      </label>
      <button
        class="h-10 cursor-pointer border-2 border-border bg-foreground px-4 font-mono text-xs font-bold text-background uppercase hover:bg-primary hover:text-primary-foreground"
        @click="saveToken"
      >
        保存
      </button>
      <button
        class="h-10 cursor-pointer border-2 border-border bg-background px-4 font-mono text-xs font-bold uppercase hover:bg-line"
        @click="clearToken"
      >
        清除
      </button>
      <span class="font-mono text-[11px] text-muted-foreground">
        当前：
        <template v-if="authStore.isLoggedIn">已登录 {{ authStore.user?.username }}</template>
        <template v-else-if="effectiveToken">手动 token</template>
        <template v-else>匿名</template>
      </span>
    </section>

    <!-- 顶部提示 -->
    <p
      v-if="message"
      class="mt-4 border-2 px-4 py-2.5 font-mono text-xs"
      :class="message.type === 'ok' ? 'border-border bg-muted' : 'border-destructive text-destructive'"
      role="status"
    >
      {{ message.text }}
    </p>

    <div class="grid gap-8 py-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <!-- 左列：上传 + 列表 -->
      <div class="flex min-w-0 flex-col gap-8">
        <!-- 上传 -->
        <section class="border-2 border-border">
          <div class="flex items-center gap-2 border-b-2 border-border bg-muted px-4 py-2.5">
            <Upload class="size-4" aria-hidden="true" />
            <h2 class="font-mono text-xs font-bold tracking-[0.1em] uppercase">上传书籍</h2>
          </div>

          <form class="grid gap-3 p-4" @submit.prevent="submitUpload">
            <label class="grid gap-1.5">
              <span class="font-mono text-[11px] font-bold uppercase">书名 *</span>
              <input
                v-model="form.title"
                class="h-9 border-2 border-border bg-background px-2.5 text-sm outline-none focus:border-[var(--ring)]"
                maxlength="200"
              />
            </label>

            <div class="grid grid-cols-2 gap-3">
              <label class="grid gap-1.5">
                <span class="font-mono text-[11px] font-bold uppercase">作者</span>
                <input
                  v-model="form.author"
                  class="h-9 border-2 border-border bg-background px-2.5 text-sm outline-none focus:border-[var(--ring)]"
                />
              </label>
              <label class="grid gap-1.5">
                <span class="font-mono text-[11px] font-bold uppercase">封面色</span>
                <select
                  v-model.number="form.coverColor"
                  class="h-9 border-2 border-border bg-background px-2 text-sm outline-none focus:border-[var(--ring)]"
                >
                  <option v-for="n in 6" :key="n" :value="n">色块 {{ n }}</option>
                </select>
              </label>
            </div>

            <label class="grid gap-1.5">
              <span class="font-mono text-[11px] font-bold uppercase">简介</span>
              <textarea
                v-model="form.summary"
                rows="2"
                class="border-2 border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-[var(--ring)]"
                maxlength="500"
              />
            </label>

            <label class="grid gap-1.5">
              <span class="font-mono text-[11px] font-bold uppercase">初始阅读状态</span>
              <select
                v-model.number="form.readingStatus"
                class="h-9 border-2 border-border bg-background px-2 text-sm outline-none focus:border-[var(--ring)]"
              >
                <option :value="0">想读</option>
                <option :value="1">在读</option>
                <option :value="2">读完</option>
              </select>
            </label>

            <div class="grid gap-2">
              <span class="font-mono text-[11px] font-bold uppercase">内容来源（二选一）</span>
              <div class="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  class="cursor-pointer border-2 border-dashed border-border px-3 py-3 text-left text-xs hover:bg-muted"
                  @click="zipInput?.click()"
                >
                  <span class="block font-bold">选择 zip</span>
                  <span class="mt-1 block truncate text-[11px] text-muted-foreground">
                    {{ zipFile?.name || "包含 md 的压缩包" }}
                  </span>
                </button>
                <button
                  type="button"
                  class="cursor-pointer border-2 border-dashed border-border px-3 py-3 text-left text-xs hover:bg-muted"
                  @click="folderInput?.click()"
                >
                  <span class="block font-bold">选择 md 文件夹</span>
                  <span class="mt-1 block truncate text-[11px] text-muted-foreground">
                    {{ folderFiles.length ? `${folderFiles.length} 个文件` : "保留子目录结构" }}
                  </span>
                </button>
              </div>
              <input ref="zipInput" type="file" accept=".zip" class="hidden" @change="onZipChange" />
              <input
                ref="folderInput"
                type="file"
                multiple
                webkitdirectory
                directory
                class="hidden"
                @change="onFolderChange"
              />
            </div>

            <button
              type="submit"
              :disabled="busy === 'upload'"
              class="h-10 cursor-pointer border-2 border-border bg-primary font-mono text-xs font-bold text-primary-foreground uppercase hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ busy === "upload" ? "解析上传中…" : "上传并解析" }}
            </button>
          </form>

          <!-- 上传报告 -->
          <div v-if="uploadReport && uploadedBook" class="border-t-2 border-border p-4 font-mono text-[11px]">
            <p class="font-bold">
              {{ uploadedBook.title }}
              <span class="text-muted-foreground">
                · {{ uploadReport.volumes }} 卷 / {{ uploadReport.chapters }} 章 /
                {{ uploadReport.sections }} 小节 / {{ uploadReport.images }} 图 /
                {{ uploadReport.wordCount }} 字
              </span>
            </p>
            <p v-if="uploadReport.warnings.length" class="mt-2 text-brand">
              {{ uploadReport.warnings.length }} 条提示：{{ uploadReport.warnings[0].message }}
            </p>
            <details v-if="uploadReport.skipped.length" class="mt-2">
              <summary class="cursor-pointer text-muted-foreground">
                跳过 {{ uploadReport.skipped.length }} 个文件
              </summary>
              <ul class="mt-1 list-inside list-disc text-muted-foreground">
                <li v-for="item in uploadReport.skipped.slice(0, 20)" :key="item.path">
                  {{ item.path }} — {{ item.reason }}
                </li>
              </ul>
            </details>
          </div>
        </section>

        <!-- 列表 -->
        <section class="border-2 border-border">
          <div class="flex flex-wrap items-center gap-2 border-b-2 border-border bg-muted px-4 py-2.5">
            <BookOpen class="size-4" aria-hidden="true" />
            <h2 class="font-mono text-xs font-bold tracking-[0.1em] uppercase">书籍列表</h2>
            <div class="ml-auto flex gap-1">
              <button
                class="cursor-pointer border-2 px-2 py-1 font-mono text-[10px] font-bold uppercase"
                :class="mode === 'public' ? 'border-border bg-foreground text-background' : 'border-transparent'"
                @click="switchMode('public')"
              >
                公开
              </button>
              <button
                class="cursor-pointer border-2 px-2 py-1 font-mono text-[10px] font-bold uppercase"
                :class="mode === 'shelf' ? 'border-border bg-foreground text-background' : 'border-transparent'"
                @click="switchMode('shelf')"
              >
                我的书架
              </button>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
            <input
              v-if="mode === 'public'"
              v-model="keyword"
              type="search"
              placeholder="搜索书名/作者…"
              class="h-8 min-w-40 flex-1 border-2 border-border bg-background px-2 font-mono text-xs outline-none focus:border-[var(--ring)]"
              @keyup.enter="loadPage(1)"
            />
            <select
              v-model="sort"
              class="h-8 border-2 border-border bg-background px-2 font-mono text-xs outline-none"
            >
              <option value="latest">最新</option>
              <option value="like">点赞</option>
              <option value="favorite">收藏</option>
              <option value="views">浏览</option>
            </select>
            <button
              class="h-8 cursor-pointer border-2 border-border px-3 font-mono text-xs font-bold uppercase hover:bg-line"
              @click="loadPage(1)"
            >
              查询
            </button>
            <button
              class="flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-border hover:bg-line"
              title="刷新"
              @click="loadPage()"
            >
              <RefreshCw class="size-3.5" :class="listLoading ? 'animate-spin' : ''" />
            </button>
          </div>

          <div v-if="listLoading" class="p-6 text-center font-mono text-xs text-muted-foreground">加载中…</div>
          <div v-else-if="books.length === 0" class="p-6 text-center font-mono text-xs text-muted-foreground">
            暂无书籍
          </div>
          <ul v-else class="divide-y divide-line">
            <li v-for="book in books" :key="book.id">
              <button
                class="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted"
                :class="String(selected?.id) === String(book.id) ? 'bg-muted' : ''"
                @click="openBook(book.id)"
              >
                <span
                  class="mt-0.5 flex size-10 shrink-0 items-center justify-center border-2 border-border font-mono text-[10px] font-bold"
                  :class="`cover-${book.coverColor}`"
                >
                  {{ book.chapterCount }}
                </span>
                <span class="min-w-0 flex-1">
                  <span class="flex items-center gap-2">
                    <span class="truncate text-sm font-bold">{{ book.title }}</span>
                    <span class="shrink-0 border border-line px-1 font-mono text-[10px]">
                      {{ statusText[book.status] ?? book.status }}
                    </span>
                  </span>
                  <span class="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                    {{ book.author || book.owner?.nickname || book.owner?.username || "匿名" }}
                    · {{ book.chapterCount }} 章 · {{ book.wordCount }} 字
                    <template v-if="book.shelf">
                      · {{ readingText[book.shelf.readingStatus ?? -1] ?? "未设置" }}
                    </template>
                  </span>
                  <span class="mt-1 flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
                    <span class="flex items-center gap-1"><Eye class="size-3" />{{ book.viewCount }}</span>
                    <span class="flex items-center gap-1"><Heart class="size-3" />{{ book.likeCount }}</span>
                    <span class="flex items-center gap-1"><Star class="size-3" />{{ book.favoriteCount }}</span>
                  </span>
                </span>
              </button>
            </li>
          </ul>

          <div class="flex items-center justify-between border-t-2 border-border px-4 py-2.5 font-mono text-[11px]">
            <span class="text-muted-foreground">共 {{ total }} 本 · 第 {{ page }}/{{ totalPages }} 页</span>
            <span class="flex gap-2">
              <button
                class="cursor-pointer border-2 border-border px-2 py-1 uppercase disabled:cursor-not-allowed disabled:opacity-40"
                :disabled="page <= 1"
                @click="loadPage(page - 1)"
              >
                上一页
              </button>
              <button
                class="cursor-pointer border-2 border-border px-2 py-1 uppercase disabled:cursor-not-allowed disabled:opacity-40"
                :disabled="page >= totalPages"
                @click="loadPage(page + 1)"
              >
                下一页
              </button>
            </span>
          </div>
        </section>
      </div>

      <!-- 右列：详情 + 阅读 -->
      <div class="flex min-w-0 flex-col gap-8">
        <section class="border-2 border-border">
          <div class="flex items-center gap-2 border-b-2 border-border bg-muted px-4 py-2.5">
            <BookOpen class="size-4" aria-hidden="true" />
            <h2 class="font-mono text-xs font-bold tracking-[0.1em] uppercase">书籍详情</h2>
          </div>

          <div v-if="detailLoading" class="p-6 text-center font-mono text-xs text-muted-foreground">加载中…</div>
          <div v-else-if="!selected" class="p-6 text-center font-mono text-xs text-muted-foreground">
            从左侧选择一本书
          </div>
          <div v-else class="p-4">
            <div class="flex flex-wrap items-start gap-3">
              <div
                class="flex aspect-3/4 w-20 shrink-0 flex-col justify-end border-2 border-border p-2 text-[11px] leading-tight font-bold"
                :class="`cover-${selected.coverColor}`"
              >
                {{ selected.title }}
              </div>
              <div class="min-w-0 flex-1">
                <h3 class="text-lg leading-tight font-bold">{{ selected.title }}</h3>
                <p class="mt-1 font-mono text-[11px] text-muted-foreground">
                  {{ selected.author || selected.owner?.nickname || selected.owner?.username || "匿名" }}
                  · {{ selected.chapterCount }} 章 · {{ selected.wordCount }} 字
                  · {{ statusText[selected.status] }}
                </p>
                <p v-if="selected.summary" class="mt-2 line-clamp-3 text-xs text-muted-foreground">
                  {{ selected.summary }}
                </p>
                <p class="mt-2 flex flex-wrap gap-3 font-mono text-[11px]">
                  <span>浏览 {{ selected.viewCount }}</span>
                  <span>点赞 {{ selected.likeCount }}</span>
                  <span>收藏 {{ selected.favoriteCount }}</span>
                </p>
              </div>
            </div>

            <!-- 操作 -->
            <div class="mt-4 flex flex-wrap gap-2">
              <button
                class="flex cursor-pointer items-center gap-1.5 border-2 border-border px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase hover:bg-line disabled:opacity-50"
                :disabled="likeBusy"
                @click="toggleLike"
              >
                <Heart class="size-3.5" :class="selected.liked ? 'fill-current text-brand' : ''" />
                {{ selected.liked ? "取消点赞" : "点赞" }}
              </button>
              <button
                class="flex cursor-pointer items-center gap-1.5 border-2 border-border px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase hover:bg-line disabled:opacity-50"
                :disabled="favoriteBusy"
                @click="toggleFavorite"
              >
                <Star class="size-3.5" :class="selected.favorited ? 'fill-current text-brand' : ''" />
                {{ selected.favorited ? "取消收藏" : "收藏" }}
              </button>
              <select
                class="cursor-pointer border-2 border-border bg-background px-2 py-1.5 font-mono text-[11px]"
                :value="selected.shelf?.readingStatus ?? ''"
                @change="updateShelf(($event.target as HTMLSelectElement).value === '' ? null : Number(($event.target as HTMLSelectElement).value))"
              >
                <option value="">未加入书架</option>
                <option :value="0">想读</option>
                <option :value="1">在读</option>
                <option :value="2">读完</option>
              </select>
              <span class="flex items-center gap-1">
                <input
                  v-model.number="ratingInput"
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  class="h-8 w-20 border-2 border-border bg-background px-2 font-mono text-[11px] outline-none"
                  placeholder="评分"
                />
                <button
                  class="h-8 cursor-pointer border-2 border-border px-2 font-mono text-[11px] font-bold uppercase hover:bg-line"
                  @click="saveRating"
                >
                  保存
                </button>
              </span>
            </div>

            <div class="mt-2 flex flex-wrap gap-2">
              <button
                v-if="selected.status === 1"
                class="cursor-pointer border-2 border-border px-2.5 py-1 font-mono text-[10px] font-bold uppercase hover:bg-line"
                @click="removeBook(false)"
              >
                移入回收站
              </button>
              <button
                v-if="selected.status === 2"
                class="cursor-pointer border-2 border-border px-2.5 py-1 font-mono text-[10px] font-bold uppercase hover:bg-line"
                @click="restoreBook"
              >
                恢复
              </button>
              <button
                class="flex cursor-pointer items-center gap-1 border-2 border-destructive px-2.5 py-1 font-mono text-[10px] font-bold text-destructive uppercase hover:bg-destructive hover:text-background"
                @click="removeBook(true)"
              >
                <Trash2 class="size-3" />
                彻底删除
              </button>
            </div>

            <!-- 目录 -->
            <div class="mt-5 border-t-2 border-border pt-4">
              <h4 class="font-mono text-[11px] font-bold tracking-[0.1em] uppercase">
                目录（{{ selected.toc.length }} 个顶层节点）
              </h4>
              <ul v-if="selected.toc.length" class="mt-2 max-h-80 overflow-auto border border-line">
                <template v-for="node in selected.toc" :key="`${node.type}-${node.id}`">
                  <li v-if="tocVolume(node)" class="border-b border-line">
                    <p class="bg-muted px-3 py-1.5 font-mono text-[11px] font-bold">
                      {{ tocVolume(node)?.title }}
                    </p>
                    <ul>
                      <li v-for="child in tocVolume(node)?.children" :key="child.id">
                        <button
                          class="flex w-full cursor-pointer items-baseline gap-2 px-4 py-1.5 text-left text-xs hover:bg-muted"
                          @click="openChapter(child.id)"
                        >
                          <span class="min-w-0 flex-1 truncate">{{ child.title }}</span>
                          <span class="shrink-0 font-mono text-[10px] text-muted-foreground">
                            {{ child.wordCount }} 字
                          </span>
                        </button>
                      </li>
                    </ul>
                  </li>
                  <li v-else-if="tocChapter(node)">
                    <button
                      class="flex w-full cursor-pointer items-baseline gap-2 px-3 py-1.5 text-left text-xs hover:bg-muted"
                      @click="openChapter(tocChapter(node)!.id)"
                    >
                      <span class="min-w-0 flex-1 truncate">{{ tocChapter(node)?.title }}</span>
                      <span class="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {{ tocChapter(node)?.wordCount }} 字
                      </span>
                    </button>
                  </li>
                </template>
              </ul>
              <p v-else class="mt-2 font-mono text-[11px] text-muted-foreground">这本书还没有章节</p>
            </div>
          </div>
        </section>

        <!-- 阅读 -->
        <section class="border-2 border-border">
          <div class="flex flex-wrap items-center gap-2 border-b-2 border-border bg-muted px-4 py-2.5">
            <h2 class="font-mono text-xs font-bold tracking-[0.1em] uppercase">章节正文</h2>
            <span v-if="chapterData" class="font-mono text-[11px] text-muted-foreground">
              {{ chapterData.chapter.title }} · {{ chapterData.chapter.wordCount }} 字
            </span>
            <span class="ml-auto flex gap-2">
              <button
                class="cursor-pointer border-2 border-border px-2 py-1 font-mono text-[10px] font-bold uppercase disabled:opacity-40"
                :disabled="!chapterData?.prev"
                @click="chapterData?.prev && openChapter(chapterData.prev.id)"
              >
                上一章
              </button>
              <button
                class="cursor-pointer border-2 border-border px-2 py-1 font-mono text-[10px] font-bold uppercase disabled:opacity-40"
                :disabled="!chapterData?.next"
                @click="chapterData?.next && openChapter(chapterData.next.id)"
              >
                下一章
              </button>
            </span>
          </div>

          <div v-if="chapterLoading" class="p-6 text-center font-mono text-xs text-muted-foreground">加载中…</div>
          <div
            v-else-if="!chapterData"
            class="p-6 text-center font-mono text-xs text-muted-foreground"
          >
            点击目录中的章节开始阅读
          </div>
          <article v-else class="book-content max-h-[70vh] overflow-auto px-5 py-5 text-sm leading-7">
            <div v-html="chapterData.chapter.htmlContent" />
          </article>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.book-content :deep(h1) {
  margin: 1.6em 0 0.6em;
  font-size: 1.5rem;
  line-height: 1.25;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.book-content :deep(h2) {
  margin: 1.4em 0 0.5em;
  font-size: 1.2rem;
  font-weight: 700;
}

.book-content :deep(h3) {
  margin: 1.2em 0 0.4em;
  font-size: 1.05rem;
  font-weight: 700;
}

.book-content :deep(p) {
  margin: 0.8em 0;
}

.book-content :deep(ul),
.book-content :deep(ol) {
  margin: 0.8em 0;
  padding-left: 1.5em;
}

.book-content :deep(ul) {
  list-style: disc;
}

.book-content :deep(ol) {
  list-style: decimal;
}

.book-content :deep(blockquote) {
  margin: 1em 0;
  border-left: 3px solid var(--primary);
  padding-left: 1em;
  color: var(--muted-foreground);
}

.book-content :deep(pre) {
  margin: 1em 0;
  overflow-x: auto;
  border: 1px solid var(--line);
  background: var(--muted);
  padding: 0.75rem 1rem;
  font-size: 0.8rem;
  line-height: 1.6;
}

.book-content :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.85em;
}

.book-content :deep(:not(pre) > code) {
  background: var(--muted);
  padding: 0.1em 0.3em;
}

.book-content :deep(img) {
  max-width: 100%;
  height: auto;
  border: 1px solid var(--line);
}

.book-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1em 0;
  font-size: 0.85rem;
}

.book-content :deep(th),
.book-content :deep(td) {
  border: 1px solid var(--line);
  padding: 0.4em 0.6em;
  text-align: left;
}

.book-content :deep(a) {
  color: var(--brand);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.book-content :deep(img[data-missing-src])::after {
  content: "图片缺失";
}
</style>
