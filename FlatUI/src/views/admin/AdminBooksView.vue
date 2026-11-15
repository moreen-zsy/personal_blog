<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { BookOpen, Eye, Heart, Pencil, RotateCcw, Send, Star, Trash2, Undo2 } from "@lucide/vue";
import { bookApi, apiErrorMessage, type BookSummary } from "@/lib/bookApi";
import { bookCategoryApi } from "@/lib/taxonomyApi";
import { pageResult } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * 管理员书籍管理：/api/books/admin（全部用户 + 全部状态）
 */
const PAGE_SIZE = 15;
const authStore = useAuthStore();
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
  queryKey: computed(() => qk.book.admin({ ...params.value })),
  queryFn: async () => pageResult(await bookApi.admin({ ...params.value })),
  enabled: computed(() => authStore.isAdmin),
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
    <div class="py-4">
      <RouterLink
        to="/admin"
        class="font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
      >
        ← 管理后台
      </RouterLink>
    </div>

    <header class="border-b-2 border-border pb-8">
      <p class="mb-3 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">// ADMIN · BOOKS</p>
      <h1 class="text-[clamp(2rem,5vw,3.2rem)] leading-[1.05] font-bold tracking-[-0.04em]">书籍管理</h1>
      <p class="mt-3 max-w-[60ch] text-muted-foreground">全部用户上传的书籍，支持状态流转与元信息修正。</p>
    </header>

    <div v-if="!authStore.isAdmin" class="py-24 text-center font-mono text-sm text-muted-foreground">
      当前账号没有管理员权限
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
        没有符合条件的书籍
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
                <span v-if="row.owner" class="font-mono text-[10px] text-muted-foreground">
                  @{{ row.owner.nickname || row.owner.username }}
                </span>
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
