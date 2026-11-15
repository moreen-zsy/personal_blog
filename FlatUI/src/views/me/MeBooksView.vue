<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import {
  BookOpen,
  Eye,
  Heart,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Star,
  Trash2,
  Undo2,
  Upload,
} from "@lucide/vue";
import { bookApi, apiErrorMessage, type BookSummary } from "@/lib/bookApi";
import { bookCategoryApi } from "@/lib/taxonomyApi";
import { pageResult } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import { useAuthDialog } from "@/composables/useAuthDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * 个人书籍管理
 * - 列表：/api/books/mine（含草稿与回收站）
 * - 上传：zip 或 md 文件夹，提交 title/author/summary/coverColor/categoryId
 * - 编辑：元信息 + 发布状态
 * - 删除：回收站 / 恢复 / 彻底删除（后端校验归属）
 */
const PAGE_SIZE = 15;
const authStore = useAuthStore();
const { open: authOpen } = useAuthDialog();
const queryClient = useQueryClient();

type StatusFilter = "all" | 0 | 1 | 2;
const statusFilter = ref<StatusFilter>("all");
const categoryId = ref<number | null>(null);
const keyword = ref("");
const page = ref(1);

const params = computed(() => ({
  page: page.value,
  pageSize: PAGE_SIZE,
  sort: "latest" as const,
  status: statusFilter.value === "all" ? undefined : Number(statusFilter.value),
  categoryId: categoryId.value ?? undefined,
  keyword: keyword.value.trim() || undefined,
}));

const { data, isPending, isError, error, isFetching } = useQuery({
  queryKey: computed(() => qk.book.mine({ ...params.value })),
  queryFn: async () => pageResult(await bookApi.mine({ ...params.value })),
  enabled: computed(() => authStore.isLoggedIn),
});

const rows = computed(() => data.value?.list ?? []);
const total = computed(() => data.value?.total ?? 0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));

const { data: categories } = useQuery({
  queryKey: qk.category.book,
  queryFn: async () => (await bookCategoryApi.list()).data,
  staleTime: 60_000,
});

watch([statusFilter, categoryId, keyword], () => {
  page.value = 1;
});

const statusTabs = [
  { key: "all", label: "全部" },
  { key: 0, label: "草稿" },
  { key: 1, label: "公开" },
  { key: 2, label: "回收站" },
] as const;

const statusText: Record<number, string> = { 0: "草稿", 1: "公开", 2: "回收站" };
const statusClass: Record<number, string> = {
  0: "border-border bg-muted text-muted-foreground",
  1: "border-primary bg-primary text-primary-foreground",
  2: "border-destructive/60 text-destructive",
};

function formatDate(v?: string | null) {
  return v ? String(v).slice(0, 10) : "—";
}

function goPage(next: number) {
  page.value = Math.min(totalPages.value, Math.max(1, next));
  document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" });
}

/* ------------------------------ 上传 ------------------------------ */

interface UploadState {
  title: string;
  author: string;
  summary: string;
  coverColor: number;
  categoryId: number | null;
  readingStatus: number | null;
}
const upload = reactive<UploadState>({
  title: "",
  author: "",
  summary: "",
  coverColor: 1,
  categoryId: null,
  readingStatus: null,
});
const uploadOpen = ref(false);
const zipFile = ref<File | null>(null);
const folderFiles = ref<File[]>([]);
const uploading = ref(false);

function resetUpload() {
  upload.title = "";
  upload.author = "";
  upload.summary = "";
  upload.coverColor = 1;
  upload.categoryId = null;
  upload.readingStatus = null;
  zipFile.value = null;
  folderFiles.value = [];
}

function openUpload() {
  resetUpload();
  uploadOpen.value = true;
}

function onZipChange(event: Event) {
  const input = event.target as HTMLInputElement;
  zipFile.value = input.files?.[0] ?? null;
  if (zipFile.value) folderFiles.value = [];
}

function onFolderChange(event: Event) {
  const input = event.target as HTMLInputElement;
  folderFiles.value = Array.from(input.files ?? []);
  if (folderFiles.value.length) zipFile.value = null;
}

const canUpload = computed(
  () => upload.title.trim().length > 0 && Boolean(zipFile.value || folderFiles.value.length)
);

const uploadMutation = useMutation({
  mutationFn: async () => {
    if (!canUpload.value) throw new Error("请填写书名并选择 zip 或文件夹");
    const form = new FormData();
    form.append("title", upload.title.trim());
    if (upload.author.trim()) form.append("author", upload.author.trim());
    if (upload.summary.trim()) form.append("summary", upload.summary.trim());
    form.append("coverColor", String(upload.coverColor));
    if (upload.categoryId) form.append("categoryId", String(upload.categoryId));
    if (upload.readingStatus !== null) form.append("readingStatus", String(upload.readingStatus));

    if (zipFile.value) {
      form.append("bookZip", zipFile.value);
    } else {
      for (const file of folderFiles.value) form.append("files", file, file.name);
      form.append(
        "paths",
        JSON.stringify(
          folderFiles.value.map((f) => (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name)
        )
      );
    }
    return bookApi.upload(form);
  },
  onSuccess: (res) => {
    const report = res.data.report;
    toast.success(
      `上传成功：${report.chapters} 章 / ${report.wordCount} 字` +
        (report.skipped.length ? `，跳过 ${report.skipped.length} 个文件` : "")
    );
    uploadOpen.value = false;
    queryClient.invalidateQueries({ queryKey: qk.book.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function submitUpload() {
  uploading.value = true;
  uploadMutation
    .mutateAsync()
    .catch(() => undefined)
    .finally(() => {
      uploading.value = false;
    });
}

/* ------------------------------ 编辑 ------------------------------ */

interface EditState {
  id: number | string | null;
  title: string;
  author: string;
  summary: string;
  coverColor: number;
  categoryId: number | null;
  status: number;
}
const edit = reactive<EditState>({
  id: null,
  title: "",
  author: "",
  summary: "",
  coverColor: 1,
  categoryId: null,
  status: 1,
});
const editOpen = ref(false);
const saving = ref(false);

function openEdit(row: BookSummary) {
  edit.id = row.id;
  edit.title = row.title;
  edit.author = row.author ?? "";
  edit.summary = row.summary ?? "";
  edit.coverColor = row.coverColor || 1;
  edit.categoryId = row.categoryId ? Number(row.categoryId) : null;
  edit.status = row.status;
  editOpen.value = true;
}

const editMutation = useMutation({
  mutationFn: async () => {
    if (!edit.id) throw new Error("缺少书籍 ID");
    return bookApi.update(edit.id, {
      title: edit.title.trim(),
      author: edit.author.trim(),
      summary: edit.summary.trim(),
      coverColor: edit.coverColor,
      categoryId: edit.categoryId,
      status: edit.status,
    });
  },
  onSuccess: () => {
    toast.success("书籍信息已更新");
    editOpen.value = false;
    queryClient.invalidateQueries({ queryKey: qk.book.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function saveEdit() {
  if (!edit.title.trim()) return toast.error("书名不能为空");
  saving.value = true;
  editMutation
    .mutateAsync()
    .catch(() => undefined)
    .finally(() => {
      saving.value = false;
    });
}

/* ------------------------------ 状态操作 ------------------------------ */

const actionMutation = useMutation({
  mutationFn: async (action: { type: string; row: BookSummary }) => {
    const { type, row } = action;
    switch (type) {
      case "publish":
        return bookApi.update(row.id, { status: 1 });
      case "draft":
        return bookApi.update(row.id, { status: 0 });
      case "recycle":
        return bookApi.remove(row.id);
      case "restore":
        return bookApi.restore(row.id);
      case "force":
        return bookApi.forceDelete(row.id);
      default:
        throw new Error("未知操作");
    }
  },
  onSuccess: (_res, action) => {
    const text: Record<string, string> = {
      publish: "已公开",
      draft: "已转为草稿",
      recycle: "已移入回收站",
      restore: "已恢复为公开",
      force: "已彻底删除",
    };
    toast.success(text[action.type] ?? "操作成功");
    queryClient.invalidateQueries({ queryKey: qk.book.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function runAction(type: string, row: BookSummary) {
  if (type === "force") {
    if (!window.confirm(`彻底删除《${row.title}》会同时删除章节与图片资源，不可恢复，确定继续？`)) return;
  }
  if (type === "recycle") {
    if (!window.confirm(`将《${row.title}》移入回收站？`)) return;
  }
  actionMutation.mutate({ type, row });
}

const coverColors = [1, 2, 3, 4, 5, 6];
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6 pb-16">
    <header class="border-b-2 border-border pt-16 pb-10">
      <p class="mb-4 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">// LIBRARY</p>
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-[clamp(2.4rem,6vw,4rem)] leading-[1.05] font-bold tracking-[-0.04em]">书籍管理</h1>
          <p class="mt-3.5 max-w-[60ch] text-muted-foreground">
            上传 Markdown 文件夹或 zip，管理自己书籍的元信息与发布状态。
          </p>
        </div>
        <button
          class="inline-flex h-11 cursor-pointer items-center gap-2 border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold tracking-[0.06em] text-background uppercase transition-colors hover:border-primary hover:bg-primary"
          @click="openUpload"
        >
          <Plus class="size-4" aria-hidden="true" />
          上传书籍
        </button>
      </div>
    </header>

    <div v-if="!authStore.isLoggedIn" class="py-24 text-center">
      <p class="font-mono text-sm text-muted-foreground">登录后才能管理书籍</p>
      <button
        class="mt-5 h-11 cursor-pointer border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold tracking-[0.06em] text-background uppercase"
        @click="authOpen = true"
      >
        登录 / 注册
      </button>
    </div>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border py-4">
        <div class="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="书籍状态">
          <button
            v-for="tab in statusTabs"
            :key="String(tab.key)"
            class="cursor-pointer border-2 border-border px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] uppercase transition-colors hover:bg-muted"
            :class="statusFilter === tab.key ? 'bg-foreground text-background hover:bg-foreground' : ''"
            :aria-selected="statusFilter === tab.key"
            role="tab"
            @click="statusFilter = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            v-model="categoryId"
            class="h-9 border-2 border-border bg-background px-2 font-mono text-[11px] outline-none focus:border-[var(--ring)]"
            aria-label="按分类筛选"
          >
            <option :value="null">全部分类</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
          <input
            v-model="keyword"
            type="search"
            placeholder="搜索书名 / 作者…"
            class="h-9 w-full max-w-52 border-2 border-border bg-background px-3 font-mono text-xs outline-none focus:border-[var(--ring)]"
          />
        </div>
      </div>

      <p class="pt-4 font-mono text-xs text-muted-foreground">
        共 <b class="text-foreground">{{ total }}</b> 本
        <span v-if="isFetching" class="ml-2">刷新中…</span>
      </p>

      <div v-if="isPending" class="py-20 text-center font-mono text-sm text-muted-foreground">加载中…</div>
      <div v-else-if="isError" class="py-20 text-center font-mono text-sm text-muted-foreground">
        {{ apiErrorMessage(error) || "书籍加载失败" }}
      </div>
      <p v-else-if="rows.length === 0" class="py-20 text-center font-mono text-sm text-muted-foreground">
        这里还没有书籍
      </p>

      <ul v-else class="mt-3 border-t-2 border-border">
        <li v-for="row in rows" :key="row.id" class="border-b border-line px-1 py-4">
          <div class="flex flex-wrap items-start gap-4">
            <div
              class="hidden h-24 w-18 shrink-0 flex-col justify-between border-2 border-border p-2 sm:flex"
              :class="`cover-${row.coverColor}`"
            >
              <span class="font-mono text-[9px] opacity-85">{{ row.author || "佚名" }}</span>
              <span class="line-clamp-3 text-[11px] leading-tight font-bold">{{ row.title }}</span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="border px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.06em]"
                  :class="statusClass[row.status]"
                >
                  {{ statusText[row.status] }}
                </span>
                <span v-if="row.category" class="border border-line px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {{ row.category.name }}
                </span>
                <span class="font-mono text-[10px] text-muted-foreground">{{ row.chapterCount }} 章</span>
              </div>

              <RouterLink
                v-if="row.status === 1"
                :to="`/books/${row.id}`"
                class="mt-2 block truncate text-lg font-bold tracking-tight hover:text-primary"
              >
                {{ row.title }}
              </RouterLink>
              <span v-else class="mt-2 block truncate text-lg font-bold tracking-tight">{{ row.title }}</span>

              <p class="mt-1 font-mono text-[11px] text-muted-foreground">
                {{ row.author || "佚名" }} · {{ row.wordCount }} 字 · {{ formatDate(row.publishedAt || row.createdAt) }}
              </p>

              <div class="mt-2 flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted-foreground">
                <span class="flex items-center gap-1"><Eye class="size-3" />{{ row.viewCount }}</span>
                <span class="flex items-center gap-1"><Heart class="size-3" />{{ row.likeCount }}</span>
                <span class="flex items-center gap-1"><Star class="size-3" />{{ row.favoriteCount }}</span>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <RouterLink
                v-if="row.status === 1"
                :to="`/books/${row.id}`"
                class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
              >
                <BookOpen class="size-3" />查看
              </RouterLink>

              <button
                class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                @click="openEdit(row)"
              >
                <Pencil class="size-3" />编辑
              </button>

              <button
                v-if="row.status === 0"
                class="inline-flex cursor-pointer items-center gap-1 border-2 border-primary bg-primary px-2.5 py-1.5 font-mono text-[10px] font-bold text-primary-foreground uppercase transition-colors hover:border-foreground hover:bg-foreground"
                @click="runAction('publish', row)"
              >
                <Send class="size-3" />公开
              </button>

              <button
                v-if="row.status === 1"
                class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                @click="runAction('draft', row)"
              >
                <Undo2 class="size-3" />转草稿
              </button>

              <button
                v-if="row.status !== 2"
                class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                @click="runAction('recycle', row)"
              >
                <Trash2 class="size-3" />回收站
              </button>

              <button
                v-if="row.status === 2"
                class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                @click="runAction('restore', row)"
              >
                <RotateCcw class="size-3" />恢复
              </button>

              <button
                v-if="row.status === 2"
                class="inline-flex cursor-pointer items-center gap-1 border-2 border-destructive px-2.5 py-1.5 font-mono text-[10px] font-bold text-destructive uppercase transition-colors hover:bg-destructive hover:text-background"
                @click="runAction('force', row)"
              >
                <Trash2 class="size-3" />彻底删除
              </button>
            </div>
          </div>
        </li>
      </ul>

      <nav v-if="totalPages > 1" class="flex items-center justify-between border-t-2 border-border py-5" aria-label="分页">
        <span class="font-mono text-[11px] text-muted-foreground">第 {{ page }} / {{ totalPages }} 页</span>
        <div class="flex items-center gap-1.5">
          <button
            class="cursor-pointer border-2 border-border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="page <= 1"
            @click="goPage(page - 1)"
          >
            上一页
          </button>
          <button
            class="cursor-pointer border-2 border-border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="page >= totalPages"
            @click="goPage(page + 1)"
          >
            下一页
          </button>
        </div>
      </nav>
    </template>

    <!-- 上传书籍 -->
    <Dialog v-model:open="uploadOpen">
      <DialogContent class="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto sm:max-w-xl">
        <DialogHeader class="pr-8 text-left">
          <DialogTitle class="font-mono text-xl font-bold tracking-tight">上传书籍</DialogTitle>
        </DialogHeader>

        <form class="grid gap-4" @submit.prevent="submitUpload">
          <label class="grid gap-1.5">
            <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">书名</span>
            <input
              v-model="upload.title"
              maxlength="200"
              class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
              placeholder="展示用的书名"
            />
          </label>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">作者</span>
              <input
                v-model="upload.author"
                maxlength="100"
                class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
                placeholder="可选"
              />
            </label>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">分类</span>
              <select
                v-model="upload.categoryId"
                class="h-10 border-2 border-border bg-background px-2 font-mono text-xs outline-none focus:border-[var(--ring)]"
              >
                <option :value="null">未分类</option>
                <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </label>
          </div>

          <label class="grid gap-1.5">
            <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">简介</span>
            <textarea
              v-model="upload.summary"
              rows="3"
              maxlength="500"
              class="w-full resize-y border-2 border-border bg-background p-3 text-sm outline-none focus:border-[var(--ring)]"
              placeholder="可选"
            ></textarea>
          </label>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">封面色</span>
              <div class="mt-2 flex gap-1.5">
                <button
                  v-for="color in coverColors"
                  :key="color"
                  type="button"
                  class="size-8 cursor-pointer border-2 transition-transform"
                  :class="[`cover-${color}`, upload.coverColor === color ? 'scale-110 border-foreground' : 'border-transparent']"
                  :aria-label="`封面颜色 ${color}`"
                  :aria-pressed="upload.coverColor === color"
                  @click="upload.coverColor = color"
                ></button>
              </div>
            </div>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">阅读状态</span>
              <select
                v-model="upload.readingStatus"
                class="h-10 border-2 border-border bg-background px-2 font-mono text-xs outline-none focus:border-[var(--ring)]"
              >
                <option :value="null">不加入书架</option>
                <option :value="0">想读</option>
                <option :value="1">在读</option>
                <option :value="2">读完</option>
              </select>
            </label>
          </div>

          <div class="grid gap-3 border-t-2 border-border pt-4">
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">方式一：zip 压缩包</span>
              <input
                type="file"
                accept=".zip,application/zip"
                class="block w-full cursor-pointer border-2 border-border bg-background p-2 font-mono text-xs file:mr-3 file:cursor-pointer file:border-0 file:bg-foreground file:px-3 file:py-1.5 file:font-mono file:text-[11px] file:font-bold file:text-background"
                @change="onZipChange"
              />
              <span v-if="zipFile" class="font-mono text-[10px] text-muted-foreground">{{ zipFile.name }}</span>
            </label>

            <p class="text-center font-mono text-[10px] text-muted-foreground">或</p>

            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">方式二：md 文件夹</span>
              <input
                type="file"
                multiple
                webkitdirectory
                directory
                class="block w-full cursor-pointer border-2 border-border bg-background p-2 font-mono text-xs file:mr-3 file:cursor-pointer file:border-0 file:bg-foreground file:px-3 file:py-1.5 file:font-mono file:text-[11px] file:font-bold file:text-background"
                @change="onFolderChange"
              />
              <span v-if="folderFiles.length" class="font-mono text-[10px] text-muted-foreground">
                已选择 {{ folderFiles.length }} 个文件
              </span>
            </label>
            <p class="text-[11px] leading-relaxed text-muted-foreground">
              目录规则：子文件夹为「卷」，markdown 文件为「章」，文内一级标题为「小节」。
            </p>
          </div>

          <div class="flex items-center justify-end gap-2 border-t-2 border-border pt-4">
            <button
              type="button"
              class="h-10 cursor-pointer border-2 border-border px-4 font-mono text-xs font-bold uppercase transition-colors hover:bg-muted"
              @click="uploadOpen = false"
            >
              取消
            </button>
            <button
              type="submit"
              class="inline-flex h-10 cursor-pointer items-center gap-2 border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold text-background uppercase transition-colors hover:border-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="uploading || !canUpload"
            >
              <Upload class="size-3.5" />
              {{ uploading ? "上传解析中…" : "开始上传" }}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    <!-- 编辑书籍 -->
    <Dialog v-model:open="editOpen">
      <DialogContent class="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto sm:max-w-xl">
        <DialogHeader class="pr-8 text-left">
          <DialogTitle class="font-mono text-xl font-bold tracking-tight">编辑书籍</DialogTitle>
        </DialogHeader>

        <form class="grid gap-4" @submit.prevent="saveEdit">
          <label class="grid gap-1.5">
            <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">书名</span>
            <input
              v-model="edit.title"
              maxlength="200"
              class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
            />
          </label>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">作者</span>
              <input
                v-model="edit.author"
                maxlength="100"
                class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
              />
            </label>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">分类</span>
              <select
                v-model="edit.categoryId"
                class="h-10 border-2 border-border bg-background px-2 font-mono text-xs outline-none focus:border-[var(--ring)]"
              >
                <option :value="null">未分类</option>
                <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </label>
          </div>

          <label class="grid gap-1.5">
            <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">简介</span>
            <textarea
              v-model="edit.summary"
              rows="3"
              maxlength="500"
              class="w-full resize-y border-2 border-border bg-background p-3 text-sm outline-none focus:border-[var(--ring)]"
            ></textarea>
          </label>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">封面色</span>
              <div class="mt-2 flex gap-1.5">
                <button
                  v-for="color in coverColors"
                  :key="color"
                  type="button"
                  class="size-8 cursor-pointer border-2 transition-transform"
                  :class="[`cover-${color}`, edit.coverColor === color ? 'scale-110 border-foreground' : 'border-transparent']"
                  :aria-label="`封面颜色 ${color}`"
                  :aria-pressed="edit.coverColor === color"
                  @click="edit.coverColor = color"
                ></button>
              </div>
            </div>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">状态</span>
              <select
                v-model.number="edit.status"
                class="h-10 border-2 border-border bg-background px-2 font-mono text-xs outline-none focus:border-[var(--ring)]"
              >
                <option :value="0">草稿</option>
                <option :value="1">公开</option>
                <option :value="2">回收站</option>
              </select>
            </label>
          </div>

          <div class="flex items-center justify-end gap-2 border-t-2 border-border pt-4">
            <button
              type="button"
              class="h-10 cursor-pointer border-2 border-border px-4 font-mono text-xs font-bold uppercase transition-colors hover:bg-muted"
              @click="editOpen = false"
            >
              取消
            </button>
            <button
              type="submit"
              class="h-10 cursor-pointer border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold text-background uppercase transition-colors hover:border-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="saving"
            >
              {{ saving ? "保存中…" : "保存" }}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
