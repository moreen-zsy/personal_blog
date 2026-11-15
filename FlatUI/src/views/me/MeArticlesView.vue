<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { refDebounced } from "@vueuse/core";
import { toast } from "vue-sonner";
import { Eye, Heart, Plus, RotateCcw, Send, Star, Trash2, Undo2 } from "@lucide/vue";
import {
  articleApi,
  type ArticleListItem,
  type ArticleStatus,
} from "@/lib/articleApi";
import { apiErrorMessage, pageResult } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import { useAuthDialog } from "@/composables/useAuthDialog";
import PaginationBar from "@/components/shared/PaginationBar.vue";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * 个人文章管理
 * - 非管理员只看自己的文章；管理员看到全部作者（后端按角色收口）
 * - 表格 + 分页展示，点击标题进入独立编辑页
 * - 新建/编辑不再使用弹窗
 */
const PAGE_SIZE = 10;
const route = useRoute();
const router = useRouter();
const inAdmin = computed(() => route.path.startsWith("/admin"));
const basePath = computed(() => (inAdmin.value ? "/admin/articles" : "/me/articles"));
const authStore = useAuthStore();
const { open: authOpen } = useAuthDialog();
const queryClient = useQueryClient();

type StatusFilter = "all" | ArticleStatus;
const statusFilter = ref<StatusFilter>("all");
const keyword = ref("");
const keywordDebounced = refDebounced(keyword, 300);
const page = ref(1);

const params = computed(() => ({
  page: page.value,
  pageSize: PAGE_SIZE,
  status: statusFilter.value === "all" ? undefined : (Number(statusFilter.value) as ArticleStatus),
  keyword: keywordDebounced.value.trim() || undefined,
}));

const { data, isPending, isError, error, isFetching } = useQuery({
  // 必须用 computed：否则状态/关键词变化时 queryKey 不会更新，列表不会重新请求
  queryKey: computed(() => qk.article.manage({ ...params.value })),
  queryFn: async () => pageResult(await articleApi.list({ ...params.value })),
  enabled: computed(() => authStore.isLoggedIn),
});

const rows = computed(() => data.value?.list ?? []);
const total = computed(() => data.value?.total ?? 0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));

watch([statusFilter, keywordDebounced], () => {
  page.value = 1;
});

const statusTabs = [
  { key: "all", label: "全部" },
  { key: 0, label: "草稿" },
  { key: 1, label: "已发布" },
  { key: 2, label: "回收站" },
] as const;

const statusText: Record<number, string> = { 0: "草稿", 1: "已发布", 2: "回收站" };
const statusClass: Record<number, string> = {
  0: "border-border bg-muted text-muted-foreground",
  1: "border-primary bg-primary text-primary-foreground",
  2: "border-destructive/60 text-destructive",
};

function formatDate(v?: string | null) {
  return v ? String(v).slice(0, 10) : "—";
}

function editorLink(id: number) {
  return `${basePath.value}/${id}/edit`;
}

function openCreate() {
  router.push(`${basePath.value}/new`);
}

function goPage(next: number) {
  page.value = Math.min(totalPages.value, Math.max(1, next));
  document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" });
}

/* ------------------------------ 状态操作 ------------------------------ */

const actionMutation = useMutation({
  mutationFn: async (action: { type: string; row: ArticleListItem }) => {
    const { type, row } = action;
    switch (type) {
      case "publish":
        return articleApi.update(row.id, { status: 1 });
      case "draft":
        return articleApi.update(row.id, { status: 0 });
      case "recycle":
        return articleApi.remove(row.id);
      case "restore":
        return articleApi.restore(row.id);
      case "force":
        return articleApi.forceDelete(row.id);
      default:
        throw new Error("未知操作");
    }
  },
  onSuccess: (_res, action) => {
    const text: Record<string, string> = {
      publish: "已发布",
      draft: "已转为草稿",
      recycle: "已移入回收站",
      restore: "已恢复为草稿",
      force: "已彻底删除",
    };
    toast.success(text[action.type] ?? "操作成功");
    queryClient.invalidateQueries({ queryKey: qk.article.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function runAction(type: string, row: ArticleListItem) {
  if (type === "force") {
    if (!window.confirm(`彻底删除《${row.title}》后不可恢复，确定继续？`)) return;
  }
  if (type === "recycle") {
    if (!window.confirm(`将《${row.title}》移入回收站？`)) return;
  }
  actionMutation.mutate({ type, row });
}
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6 pb-16">
    <div v-if="inAdmin" class="py-4">
      <RouterLink
        to="/admin"
        class="font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
      >
        ← 管理后台
      </RouterLink>
    </div>

    <header class="border-b-2 border-border" :class="inAdmin ? 'pb-8' : 'pt-16 pb-10'">
      <p class="mb-4 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">// WRITING</p>
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-[clamp(2.4rem,6vw,4rem)] leading-[1.05] font-bold tracking-[-0.04em]">文章管理</h1>
          <p class="mt-3.5 max-w-[60ch] text-muted-foreground">
            {{ authStore.isAdmin ? "管理员视角：可管理全部作者的文章。" : "管理你的草稿与已发布文章。" }}
          </p>
        </div>
        <button
          class="inline-flex h-11 cursor-pointer items-center gap-2 border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold tracking-[0.06em] text-background uppercase transition-colors hover:border-primary hover:bg-primary"
          @click="openCreate"
        >
          <Plus class="size-4" aria-hidden="true" />
          新建文章
        </button>
      </div>
    </header>

    <div v-if="!authStore.isLoggedIn" class="py-24 text-center">
      <p class="font-mono text-sm text-muted-foreground">登录后才能管理文章</p>
      <button
        class="mt-5 h-11 cursor-pointer border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold tracking-[0.06em] text-background uppercase"
        @click="authOpen = true"
      >
        登录 / 注册
      </button>
    </div>

    <template v-else>
      <!-- 筛选 -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border py-4">
        <div class="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="文章状态">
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
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索标题…"
          class="h-9 w-full max-w-56 border-2 border-border bg-background px-3 font-mono text-xs outline-none focus:border-[var(--ring)]"
        />
      </div>

      <p class="pt-4 font-mono text-xs text-muted-foreground">
        共 <b class="text-foreground">{{ total }}</b> 篇
        <span class="ml-2 text-muted-foreground">点击标题进入编辑页</span>
        <span v-if="isFetching" class="ml-2">刷新中…</span>
      </p>

      <div v-if="isPending" class="py-20 text-center font-mono text-sm text-muted-foreground">加载中…</div>
      <div v-else-if="isError" class="py-20 text-center font-mono text-sm text-muted-foreground">
        {{ apiErrorMessage(error) || "文章加载失败" }}
      </div>
      <p v-else-if="rows.length === 0" class="py-20 text-center font-mono text-sm text-muted-foreground">
        这里还没有文章
      </p>

      <!-- 表格 -->
      <div v-else class="mt-4 border-2 border-border">
        <Table class="min-w-[960px]">
          <TableHeader class="bg-muted">
            <TableRow class="border-b-2 border-border hover:bg-transparent">
              <TableHead class="px-3 py-2.5 font-mono text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                标题
              </TableHead>
              <TableHead class="px-3 py-2.5 font-mono text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                状态
              </TableHead>
              <TableHead class="px-3 py-2.5 font-mono text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                分类 / 标签
              </TableHead>
              <TableHead
                v-if="authStore.isAdmin"
                class="px-3 py-2.5 font-mono text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase"
              >
                作者
              </TableHead>
              <TableHead class="px-3 py-2.5 font-mono text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                时间
              </TableHead>
              <TableHead
                class="px-3 py-2.5 text-right font-mono text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase"
              >
                数据
              </TableHead>
              <TableHead
                class="px-3 py-2.5 text-right font-mono text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase"
              >
                操作
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="row in rows"
              :key="row.id"
              class="border-b border-line transition-colors last:border-b-0 hover:bg-muted/60"
            >
              <TableCell class="max-w-[300px] px-3 py-3 align-top whitespace-normal">
                <RouterLink
                  :to="editorLink(row.id)"
                  :title="`编辑：${row.title}`"
                  class="block truncate font-semibold tracking-tight transition-colors hover:text-brand"
                >
                  {{ row.title }}
                </RouterLink>
                <p v-if="row.summary" class="mt-0.5 truncate text-[12px] text-muted-foreground">
                  {{ row.summary }}
                </p>
              </TableCell>

              <TableCell class="px-3 py-3 align-top">
                <span
                  class="inline-block border px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.06em] whitespace-nowrap"
                  :class="statusClass[row.status]"
                >
                  {{ statusText[row.status] }}
                </span>
              </TableCell>

              <TableCell class="px-3 py-3 align-top whitespace-normal">
                <div class="flex max-w-[220px] flex-wrap gap-1">
                  <span
                    v-if="row.category"
                    class="border border-line px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-muted-foreground"
                  >
                    {{ row.category.name }}
                  </span>
                  <span
                    v-for="t in row.tags ?? []"
                    :key="t.id"
                    class="border border-line px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-muted-foreground"
                  >
                    {{ t.name }}
                  </span>
                  <span v-if="!row.category && !row.tags?.length" class="text-muted-foreground">—</span>
                </div>
              </TableCell>

              <TableCell
                v-if="authStore.isAdmin"
                class="px-3 py-3 align-top font-mono text-[11px] whitespace-nowrap text-muted-foreground"
              >
                {{ row.author ? `@${row.author.nickname || row.author.username}` : "—" }}
              </TableCell>

              <TableCell class="px-3 py-3 align-top font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                {{ formatDate(row.publishedAt || row.updatedAt || row.createdAt) }}
              </TableCell>

              <TableCell class="px-3 py-3 align-top">
                <div class="flex items-center justify-end gap-2.5 font-mono text-[10px] whitespace-nowrap text-muted-foreground">
                  <span class="flex items-center gap-1"><Eye class="size-3" aria-hidden="true" />{{ row.viewCount }}</span>
                  <span class="flex items-center gap-1"><Heart class="size-3" aria-hidden="true" />{{ row.likeCount }}</span>
                  <span class="flex items-center gap-1"><Star class="size-3" aria-hidden="true" />{{ row.favoriteCount }}</span>
                </div>
              </TableCell>

              <TableCell class="px-3 py-3 align-top">
                <div class="flex flex-wrap items-center justify-end gap-1.5">
                  <RouterLink
                    v-if="row.status === 1"
                    :to="`/articles/${row.id}/read`"
                    class="inline-flex border-2 border-border px-2 py-1 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                  >
                    查看
                  </RouterLink>

                  <button
                    v-if="row.status === 0"
                    class="inline-flex cursor-pointer items-center gap-1 border-2 border-primary bg-primary px-2 py-1 font-mono text-[10px] font-bold text-primary-foreground uppercase transition-colors hover:border-foreground hover:bg-foreground"
                    @click="runAction('publish', row)"
                  >
                    <Send class="size-3" aria-hidden="true" />发布
                  </button>

                  <button
                    v-if="row.status === 1"
                    class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2 py-1 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                    @click="runAction('draft', row)"
                  >
                    <Undo2 class="size-3" aria-hidden="true" />转草稿
                  </button>

                  <button
                    v-if="row.status !== 2"
                    class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2 py-1 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                    @click="runAction('recycle', row)"
                  >
                    <Trash2 class="size-3" aria-hidden="true" />回收站
                  </button>

                  <button
                    v-if="row.status === 2"
                    class="inline-flex cursor-pointer items-center gap-1 border-2 border-border px-2 py-1 font-mono text-[10px] font-bold uppercase transition-colors hover:bg-muted"
                    @click="runAction('restore', row)"
                  >
                    <RotateCcw class="size-3" aria-hidden="true" />恢复
                  </button>

                  <button
                    v-if="row.status === 2 && authStore.isAdmin"
                    class="inline-flex cursor-pointer items-center gap-1 border-2 border-destructive px-2 py-1 font-mono text-[10px] font-bold text-destructive uppercase transition-colors hover:bg-destructive hover:text-background"
                    @click="runAction('force', row)"
                  >
                    <Trash2 class="size-3" aria-hidden="true" />彻底删除
                  </button>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <PaginationBar :page="page" :total-pages="totalPages" :total="total" @change="goPage" />
    </template>
  </div>
</template>
