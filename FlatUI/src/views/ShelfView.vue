<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { Eye, Heart, Search, Star } from "@lucide/vue";
import { bookApi } from "@/lib/bookApi";
import { bookCategoryApi } from "@/lib/taxonomyApi";
import { pageResult } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";

/**
 * 书架：公开书籍列表
 * - 左侧分类筛选（书籍分类由后端维护）
 * - 右上角排序：最新 / 最热 / 收藏最多
 * - 每页 15 本
 */
const PAGE_SIZE = 15;

const page = ref(1);
const categoryId = ref<number | null>(null);
const keyword = ref("");
const sort = ref<"latest" | "views" | "favorite">("latest");

const params = computed(() => ({
  page: page.value,
  pageSize: PAGE_SIZE,
  sort: sort.value,
  categoryId: categoryId.value ?? undefined,
  keyword: keyword.value.trim() || undefined,
}));

const { data, isPending, isError, isFetching } = useQuery({
  queryKey: computed(() => qk.book.list({ ...params.value })),
  queryFn: async () => pageResult(await bookApi.list({ ...params.value })),
});

const { data: categories } = useQuery({
  queryKey: qk.category.book,
  queryFn: async () => (await bookCategoryApi.list()).data,
  staleTime: 60_000,
});

const books = computed(() => data.value?.list ?? []);
const total = computed(() => data.value?.total ?? 0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));

const sorts = [
  { key: "latest", label: "最新" },
  { key: "views", label: "最热" },
  { key: "favorite", label: "收藏最多" },
] as const;

watch([categoryId, keyword, sort], () => {
  page.value = 1;
});

function goPage(next: number) {
  page.value = Math.min(totalPages.value, Math.max(1, next));
  document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" });
}

function formatDate(v?: string | null) {
  return v ? v.slice(0, 10) : "—";
}
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6">
    <header class="border-b-2 border-border pt-16 pb-10">
      <p class="mb-4 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">// BOOKSHELF</p>
      <h1 class="text-[clamp(2.4rem,6vw,4rem)] leading-[1.05] font-bold tracking-[-0.04em]">书架</h1>
      <p class="mt-3.5 max-w-[60ch] text-muted-foreground">
        公开书籍库。支持按分类筛选，按最新、热度或收藏排序；每页 15 本。
      </p>
    </header>

    <div class="grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
      <!-- 左侧筛选栏 -->
      <aside class="h-fit border-2 border-border bg-background p-4 lg:sticky lg:top-24" aria-label="书籍分类筛选">
        <h2 class="font-mono text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">分类</h2>
        <div class="mt-3 grid gap-1">
          <button
            class="flex cursor-pointer items-center justify-between border-2 border-transparent px-2.5 py-2 text-left font-mono text-xs font-bold tracking-[0.04em] transition-colors hover:bg-muted"
            :class="categoryId === null ? 'border-foreground bg-foreground text-background' : ''"
            @click="categoryId = null"
          >
            <span>全部书籍</span>
            <span class="tabular-nums">{{ categoryId === null ? total : "" }}</span>
          </button>
          <button
            v-for="c in categories"
            :key="c.id"
            class="flex cursor-pointer items-center justify-between border-2 border-transparent px-2.5 py-2 text-left font-mono text-xs font-bold tracking-[0.04em] transition-colors hover:bg-muted"
            :class="categoryId === c.id ? 'border-foreground bg-foreground text-background' : ''"
            @click="categoryId = c.id"
          >
            <span class="truncate">{{ c.name }}</span>
            <span class="tabular-nums opacity-70">{{ c.bookCount ?? 0 }}</span>
          </button>
        </div>

        <div class="mt-5 border-t border-line pt-4">
          <label class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase" for="book-search">
            搜索
          </label>
          <div class="relative mt-2">
            <Search class="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="book-search"
              v-model="keyword"
              type="search"
              placeholder="书名 / 作者…"
              class="h-9 w-full border-2 border-border bg-background pr-2 pl-8 font-mono text-xs outline-none focus:border-[var(--ring)]"
            />
          </div>
        </div>
      </aside>

      <!-- 右侧列表 -->
      <section aria-label="书籍列表">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border pb-4">
          <p class="font-mono text-xs text-muted-foreground">
            共 <b class="text-foreground">{{ total }}</b> 本
            <span v-if="isFetching" class="ml-2">刷新中…</span>
          </p>
          <div class="flex items-center gap-2" role="group" aria-label="排序方式">
            <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">Sort</span>
            <button
              v-for="s in sorts"
              :key="s.key"
              class="cursor-pointer border-2 border-border bg-background px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] uppercase transition-colors hover:bg-line"
              :class="sort === s.key ? 'bg-foreground text-background hover:bg-foreground' : ''"
              :aria-pressed="sort === s.key"
              @click="sort = s.key"
            >
              {{ s.label }}
            </button>
          </div>
        </div>

        <div v-if="isPending" class="py-20 text-center font-mono text-sm text-muted-foreground">加载中…</div>
        <div v-else-if="isError" class="py-20 text-center font-mono text-sm text-muted-foreground">
          书籍加载失败，请稍后重试。
        </div>
        <p v-else-if="books.length === 0" class="py-20 text-center font-mono text-sm text-muted-foreground">
          这个分类下还没有书籍
        </p>

        <div v-else class="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-5 py-7">
          <RouterLink
            v-for="b in books"
            :key="b.id"
            :to="`/books/${b.id}`"
            class="group flex flex-col border-2 border-border bg-background transition-all duration-150 hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[6px_6px_0_var(--foreground)]"
          >
            <div
              class="flex aspect-3/4 flex-col justify-between border-b-2 border-border p-3.5"
              :class="`cover-${b.coverColor}`"
            >
              <span class="font-mono text-[10px] tracking-[0.05em] opacity-85">{{ b.author || "佚名" }}</span>
              <span class="text-lg leading-tight font-bold tracking-tight">{{ b.title }}</span>
            </div>
            <div class="flex flex-1 flex-col gap-2 px-3 py-2.5">
              <div class="flex items-center justify-between gap-2">
                <span
                  v-if="b.category"
                  class="border border-line px-1.5 py-0.5 font-mono text-[9px] tracking-[0.04em] text-muted-foreground"
                >
                  {{ b.category.name }}
                </span>
                <span v-else class="font-mono text-[9px] text-muted-foreground">未分类</span>
                <span class="font-mono text-[10px] text-muted-foreground">{{ b.chapterCount }} 章</span>
              </div>
              <div class="mt-auto flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                <span>{{ formatDate(b.publishedAt) }}</span>
                <span class="flex items-center gap-2">
                  <span class="flex items-center gap-0.5" :title="`浏览 ${b.viewCount}`">
                    <Eye class="size-3" aria-hidden="true" />{{ b.viewCount }}
                  </span>
                  <span class="flex items-center gap-0.5" :title="`点赞 ${b.likeCount}`">
                    <Heart class="size-3" aria-hidden="true" />{{ b.likeCount }}
                  </span>
                  <span class="flex items-center gap-0.5" :title="`收藏 ${b.favoriteCount}`">
                    <Star class="size-3" aria-hidden="true" />{{ b.favoriteCount }}
                  </span>
                </span>
              </div>
            </div>
          </RouterLink>
        </div>

        <!-- 分页 -->
        <nav v-if="totalPages > 1" class="flex flex-wrap items-center justify-between gap-3 border-t-2 border-border py-5" aria-label="分页">
          <span class="font-mono text-[11px] text-muted-foreground">
            第 {{ page }} / {{ totalPages }} 页
          </span>
          <div class="flex items-center gap-1.5">
            <button
              class="cursor-pointer border-2 border-border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="page <= 1"
              @click="goPage(page - 1)"
            >
              上一页
            </button>
            <button
              v-for="p in totalPages"
              :key="p"
              v-show="Math.abs(p - page) <= 2 || p === 1 || p === totalPages"
              class="size-8 cursor-pointer border-2 border-border font-mono text-[11px] font-bold transition-colors hover:bg-muted"
              :class="p === page ? 'bg-foreground text-background hover:bg-foreground' : ''"
              :aria-current="p === page ? 'page' : undefined"
              @click="goPage(p)"
            >
              {{ p }}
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
      </section>
    </div>
  </div>
</template>
