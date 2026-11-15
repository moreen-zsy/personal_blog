<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useInfiniteQuery, useQuery } from "@tanstack/vue-query";
import { useIntersectionObserver, refDebounced } from "@vueuse/core";
import { Eye, MessageSquare, Search } from "@lucide/vue";
import { articleApi } from "@/lib/articleApi";
import { categoryApi, tagApi } from "@/lib/taxonomyApi";
import { pageResult } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";

/**
 * 文章列表：论坛式无限滚动
 * - 分类 / 标签 / 关键词 / 排序全部交给后端，不再只过滤已加载部分
 * - 分页使用 published 接口的 page + pageSize
 */
const PAGE_SIZE = 10;

const keyword = ref("");
const keywordDebounced = refDebounced(keyword, 300);
const categoryId = ref<number | null>(null);
const tagId = ref<number | null>(null);
const sort = ref<
  "publishedAt:desc" | "viewCount:desc" | "likeCount:desc" | "favoriteCount:desc" | "commentCount:desc"
>("publishedAt:desc");

const filters = computed(() => ({
  categoryId: categoryId.value ?? undefined,
  tagId: tagId.value ?? undefined,
  keyword: keywordDebounced.value.trim() || undefined,
  sort: sort.value,
}));

const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, isError } =
  useInfiniteQuery({
    // 筛选条件变化时必须生成新的 queryKey，否则无限列表不会重新请求
    queryKey: computed(() => qk.article.infinite({ ...filters.value })),
    queryFn: async ({ pageParam }) =>
      pageResult(
        await articleApi.published({ ...filters.value, page: pageParam, pageSize: PAGE_SIZE })
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.pageSize < lastPage.total ? lastPage.page + 1 : undefined,
  });

const { data: categories } = useQuery({
  queryKey: qk.category.withCount,
  queryFn: async () => (await categoryApi.withCount()).data,
  staleTime: 300_000,
});

const { data: tags } = useQuery({
  queryKey: qk.tag.cloud,
  queryFn: async () => (await tagApi.cloud()).data,
  staleTime: 300_000,
});

const items = computed(() => data.value?.pages.flatMap((p) => p.list) ?? []);
const total = computed(() => data.value?.pages[0]?.total ?? 0);

/** 标签从属于分类：选中分类后只显示该分类下的标签 */
const visibleTags = computed(() => {
  const all = tags.value ?? [];
  if (categoryId.value === null) return all;
  return all.filter((t) => Number(t.categoryId) === Number(categoryId.value));
});

watch(categoryId, () => {
  if (tagId.value !== null && !visibleTags.value.some((t) => t.id === tagId.value)) {
    tagId.value = null;
  }
});
const activeCategoryName = computed(
  () => categories.value?.find((c) => c.id === categoryId.value)?.name ?? ""
);
const activeTagName = computed(() => tags.value?.find((t) => t.id === tagId.value)?.name ?? "");
const hasFilter = computed(
  () => keyword.value.trim() !== "" || categoryId.value !== null || tagId.value !== null
);

const sortOptions = [
  { key: "publishedAt:desc", label: "最新" },
  { key: "viewCount:desc", label: "最热" },
  { key: "likeCount:desc", label: "最多点赞" },
  { key: "favoriteCount:desc", label: "最多收藏" },
  { key: "commentCount:desc", label: "最多评论" },
] as const;

function toggleCategory(id: number) {
  categoryId.value = categoryId.value === id ? null : id;
}
function toggleTag(id: number) {
  tagId.value = tagId.value === id ? null : id;
}
function clearFilters() {
  keyword.value = "";
  categoryId.value = null;
  tagId.value = null;
}

/* ---------- 触底加载 ---------- */
const sentinel = ref<HTMLElement | null>(null);
useIntersectionObserver(
  sentinel,
  ([entry]) => {
    if (entry?.isIntersecting && hasNextPage.value && !isFetchingNextPage.value) {
      fetchNextPage();
    }
  },
  { rootMargin: "200px" }
);
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6">
    <!-- Filters -->
    <div class="border-b-2 border-border py-4">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3" role="group" aria-label="按分类筛选">
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1">
          <button
            class="relative cursor-pointer py-1.5 font-mono text-[11px] font-bold tracking-[0.1em] uppercase transition-colors duration-150 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-primary after:transition-transform after:duration-150"
            :aria-pressed="categoryId === null"
            :class="
              categoryId === null
                ? 'text-foreground after:scale-x-100'
                : 'text-muted-foreground after:scale-x-0 hover:text-foreground'
            "
            @click="categoryId = null"
          >
            全部
          </button>
          <button
            v-for="c in categories"
            :key="c.id"
            class="relative cursor-pointer py-1.5 font-mono text-[11px] font-bold tracking-[0.1em] uppercase transition-colors duration-150 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-primary after:transition-transform after:duration-150"
            :aria-pressed="categoryId === c.id"
            :class="
              categoryId === c.id
                ? 'text-foreground after:scale-x-100'
                : 'text-muted-foreground after:scale-x-0 hover:text-foreground'
            "
            @click="toggleCategory(c.id)"
          >
            {{ c.name }} {{ c.articleCount ?? 0 }}
          </button>
        </div>

        <div class="relative w-full max-w-56">
          <Search
            class="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            v-model="keyword"
            type="search"
            placeholder="搜索文章…"
            aria-label="搜索文章"
            class="h-9 w-full border-2 border-border bg-background pr-2.5 pl-8 font-mono text-xs transition-colors outline-none focus:border-[var(--ring)]"
          />
        </div>
      </div>

      <div class="mt-1.5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1" role="group" aria-label="按标签筛选">
          <button
            class="relative cursor-pointer py-1.5 font-mono text-[11px] font-bold tracking-[0.1em] uppercase transition-colors duration-150 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-primary after:transition-transform after:duration-150"
            :aria-pressed="tagId === null"
            :class="
              tagId === null
                ? 'text-foreground after:scale-x-100'
                : 'text-muted-foreground after:scale-x-0 hover:text-foreground'
            "
            @click="tagId = null"
          >
            全部
          </button>
          <button
            v-for="t in visibleTags"
            :key="t.id"
            class="relative cursor-pointer py-1.5 font-mono text-[11px] font-bold tracking-[0.1em] uppercase transition-colors duration-150 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-primary after:transition-transform after:duration-150"
            :aria-pressed="tagId === t.id"
            :class="
              tagId === t.id
                ? 'text-foreground after:scale-x-100'
                : 'text-muted-foreground after:scale-x-0 hover:text-foreground'
            "
            @click="toggleTag(t.id)"
          >
            {{ t.name }}
          </button>
        </div>

        <select
          v-model="sort"
          aria-label="文章排序"
          class="h-8 cursor-pointer border-2 border-border bg-background px-2 font-mono text-[11px] font-bold tracking-[0.06em] uppercase outline-none focus:border-[var(--ring)]"
        >
          <option v-for="s in sortOptions" :key="s.key" :value="s.key">{{ s.label }}</option>
        </select>
      </div>

      <p v-if="hasFilter" class="mt-4 font-mono text-xs text-muted-foreground" role="status">
        筛选中：{{ activeCategoryName || "全部分类" }} / {{ activeTagName || "全部标签" }} / “{{
          keyword.trim() || "…"
        }}” —— 共 {{ total }} 篇
        <button class="ml-2 cursor-pointer text-brand underline underline-offset-2" @click="clearFilters">清除</button>
      </p>
    </div>

    <div class="pt-6">
      <div v-if="isPending" class="py-16 text-center font-mono text-sm text-muted-foreground">加载中…</div>
      <div v-else-if="isError" class="py-16 text-center font-mono text-sm text-muted-foreground">
        文章加载失败，请稍后重试。
      </div>

      <div v-else role="list">
        <RouterLink
          v-for="a in items"
          :key="a.id"
          :to="`/articles/${a.id}/read`"
          role="listitem"
          class="group grid cursor-pointer grid-cols-[1fr_auto] gap-x-4 border-b border-line px-3 py-3 transition-colors duration-150 hover:bg-muted"
        >
          <div class="flex min-w-0 flex-col">
            <h2 class="truncate text-[15px] leading-snug font-semibold tracking-tight">
              {{ a.title }}
            </h2>
            <small v-if="a.summary" class="mt-0.5 truncate text-[12.5px] leading-snug text-muted-foreground">
              {{ a.summary }}
            </small>

            <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
              <span>{{ a.author?.nickname || a.author?.username || "匿名" }}</span>
              <span class="flex items-center gap-1">
                <Eye class="size-3" aria-hidden="true" />
                {{ a.viewCount }}
              </span>
              <span class="flex items-center gap-1">
                <MessageSquare class="size-3" aria-hidden="true" />
                {{ a.commentCount }}
              </span>
              <span class="ml-auto flex flex-wrap items-center gap-1.5">
                <span v-if="a.category" class="border border-line px-1.5 py-0.5 text-[10px] text-muted-foreground">
                  {{ a.category.name }}
                </span>
                <span
                  v-for="t in a.tags"
                  :key="t.id"
                  class="border border-line px-1.5 py-0.5 text-[10px] text-muted-foreground"
                >
                  {{ t.name }}
                </span>
              </span>
            </div>
          </div>

          <img
            v-if="a.coverImage"
            :src="a.coverImage"
            alt=""
            loading="lazy"
            class="h-14 w-20 shrink-0 border border-line object-cover"
          />
        </RouterLink>

        <p v-if="items.length === 0" class="py-16 text-center font-mono text-sm text-muted-foreground">
          没有匹配的文章
          <button
            v-if="hasFilter"
            class="ml-2 cursor-pointer text-brand underline underline-offset-2"
            @click="clearFilters"
          >
            清除筛选
          </button>
        </p>

        <div
          ref="sentinel"
          class="py-8 text-center font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase"
        >
          <template v-if="isFetchingNextPage">加载更多…</template>
          <template v-else-if="hasNextPage">滚动加载更多</template>
          <template v-else-if="items.length > 0">— 没有更多了 —</template>
        </div>
      </div>
    </div>
  </div>
</template>
