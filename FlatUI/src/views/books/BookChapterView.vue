<script setup lang="ts">
import { computed, nextTick, watch } from "vue";
import { useRoute } from "vue-router";
import { useMutation, useQuery } from "@tanstack/vue-query";
import { ArrowLeft, ArrowRight, List } from "@lucide/vue";
import { bookApi, apiErrorMessage, type ChapterMeta, type TocNode } from "@/lib/bookApi";
import { qk } from "@/lib/queryKeys";

/**
 * 章节阅读页
 * - 正文 / 目录 / 上一章 / 下一章全部走真实 REST 接口
 * - 右侧目录高亮当前章节，移动端折叠为顶部目录
 */
const route = useRoute();
const bookId = computed(() => String(route.params.id));
const chapterId = computed(() => String(route.params.chapterId));

const { data: book } = useQuery({
  queryKey: computed(() => qk.book.detail(bookId.value)),
  queryFn: async () => (await bookApi.detail(bookId.value)).data,
  enabled: computed(() => Boolean(bookId.value)),
});

const {
  data: chapterData,
  isPending,
  isError,
  error,
} = useQuery({
  queryKey: computed(() => qk.book.chapter(bookId.value, chapterId.value)),
  queryFn: async () => (await bookApi.chapter(bookId.value, chapterId.value)).data,
  enabled: computed(() => Boolean(bookId.value && chapterId.value)),
});

const viewMutation = useMutation({
  mutationFn: () => bookApi.view(bookId.value),
  onError: () => {
    /* 浏览计数失败不打断阅读 */
  },
});
watch(
  () => book.value?.id,
  (id) => {
    if (id) viewMutation.mutate();
  },
  { immediate: true }
);

/* 切换章节后回到顶部 */
watch(chapterId, async () => {
  await nextTick();
  document.querySelector(".main")?.scrollTo({ top: 0, behavior: "auto" });
  window.scrollTo({ top: 0, behavior: "auto" });
});

const toc = computed<TocNode[]>(() => book.value?.toc ?? []);
const flatChapters = computed<ChapterMeta[]>(() => {
  const result: ChapterMeta[] = [];
  for (const node of toc.value) {
    if (node.type === "chapter") result.push(node);
    else result.push(...node.children);
  }
  return result;
});

const currentIndex = computed(() =>
  flatChapters.value.findIndex((c) => String(c.id) === chapterId.value)
);

const chapter = computed(() => chapterData.value?.chapter);
const prev = computed(() => chapterData.value?.prev ?? null);
const next = computed(() => chapterData.value?.next ?? null);
const linkFor = (id: number | string) => `/books/${bookId.value}/chapters/${id}`;

const progress = computed(() => {
  if (currentIndex.value < 0) return "—";
  return `${currentIndex.value + 1} / ${flatChapters.value.length}`;
});
</script>

<template>
  <div class="mx-auto max-w-[1180px] px-6 pb-20">
    <div class="flex flex-wrap items-center justify-between gap-3 py-4">
      <RouterLink
        :to="`/books/${bookId}`"
        class="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
      >
        <ArrowLeft class="size-3.5" aria-hidden="true" />
        {{ book?.title || "返回书籍" }}
      </RouterLink>
      <span class="font-mono text-[11px] text-muted-foreground">本章 {{ progress }}</span>
    </div>

    <div v-if="isPending" class="py-24 text-center font-mono text-sm text-muted-foreground">加载中…</div>
    <div v-else-if="isError || !chapter" class="py-24 text-center font-mono text-sm text-muted-foreground">
      {{ apiErrorMessage(error) || "章节不存在或加载失败。" }}
    </div>

    <div v-else class="grid gap-8 lg:grid-cols-[1fr_260px]">
      <!-- 正文 -->
      <article class="min-w-0">
        <header class="border-b-2 border-border pb-6">
          <p class="font-mono text-[11px] font-bold tracking-[0.1em] text-muted-foreground uppercase">
            {{ book?.author || "佚名" }} · {{ chapter.wordCount }} 字
          </p>
          <h1 class="mt-3 text-[clamp(1.7rem,3.6vw,2.5rem)] leading-[1.2] font-bold tracking-[-0.035em]">
            {{ chapter.title }}
          </h1>
        </header>

        <div class="reader-body pt-7">
          <!-- eslint-disable-next-line vue/no-v-html -- 后端 htmlContent 经 marked 生成并消毒 -->
          <div v-if="chapter.htmlContent" v-html="chapter.htmlContent"></div>
          <pre v-else class="whitespace-pre-wrap font-sans text-[17px] leading-[1.85]">{{ chapter.content }}</pre>
        </div>

        <nav class="mt-12 grid gap-3 border-t-2 border-border pt-6 sm:grid-cols-2" aria-label="章节导航">
          <RouterLink
            v-if="prev"
            :to="linkFor(prev.id)"
            class="group flex items-center gap-3 border-2 border-border px-4 py-3 transition-colors hover:bg-muted"
          >
            <ArrowLeft class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span class="min-w-0">
              <span class="block font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">上一章</span>
              <span class="block truncate text-sm font-semibold">{{ prev.title }}</span>
            </span>
          </RouterLink>
          <span v-else class="hidden sm:block"></span>

          <RouterLink
            v-if="next"
            :to="linkFor(next.id)"
            class="group flex items-center justify-end gap-3 border-2 border-border px-4 py-3 text-right transition-colors hover:bg-muted"
          >
            <span class="min-w-0">
              <span class="block font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">下一章</span>
              <span class="block truncate text-sm font-semibold">{{ next.title }}</span>
            </span>
            <ArrowRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </RouterLink>
        </nav>
      </article>

      <!-- 目录 -->
      <aside class="h-fit border-2 border-border bg-background lg:sticky lg:top-24" aria-label="书籍目录">
        <div class="flex items-center gap-2 border-b-2 border-border px-3 py-2.5">
          <List class="size-4 text-muted-foreground" aria-hidden="true" />
          <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">目录</span>
          <span class="ml-auto font-mono text-[10px] text-muted-foreground">{{ flatChapters.length }} 章</span>
        </div>

        <div class="max-h-[60vh] overflow-y-auto py-1">
          <template v-for="node in toc" :key="`${node.type}-${node.id}`">
            <template v-if="node.type === 'volume'">
              <p class="bg-muted px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.06em] uppercase">
                {{ node.title }}
              </p>
              <RouterLink
                v-for="item in node.children"
                :key="item.id"
                :to="linkFor(item.id)"
                class="block truncate border-l-2 px-3 py-1.5 text-[13px] transition-colors hover:bg-muted"
                :class="
                  String(item.id) === chapterId
                    ? 'border-primary bg-muted font-semibold text-primary'
                    : 'border-transparent'
                "
              >
                {{ item.title }}
              </RouterLink>
            </template>
            <RouterLink
              v-else
              :to="linkFor(node.id)"
              class="block truncate border-l-2 px-3 py-2 text-[13px] transition-colors hover:bg-muted"
              :class="
                String(node.id) === chapterId
                  ? 'border-primary bg-muted font-semibold text-primary'
                  : 'border-transparent'
              "
            >
              {{ node.title }}
            </RouterLink>
          </template>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.reader-body {
  font-size: 17px;
  line-height: 1.85;
}
.reader-body :deep(h1),
.reader-body :deep(h2),
.reader-body :deep(h3),
.reader-body :deep(h4) {
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 1.8em 0 0.7em;
  line-height: 1.3;
}
.reader-body :deep(h1) {
  font-size: 1.7em;
}
.reader-body :deep(h2) {
  font-size: 1.35em;
  margin: 2em 0 0.7em;
}
.reader-body :deep(h3) {
  font-size: 1.15em;
}
.reader-body :deep(p) {
  margin: 1em 0;
}
.reader-body :deep(a) {
  color: var(--brand);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.reader-body :deep(ul),
.reader-body :deep(ol) {
  margin: 1em 0;
  padding-left: 1.5em;
}
.reader-body :deep(ul) {
  list-style: square;
}
.reader-body :deep(li) {
  margin: 0.4em 0;
}
.reader-body :deep(li::marker) {
  color: var(--primary);
}
.reader-body :deep(blockquote) {
  border-left: 4px solid var(--primary);
  background: var(--muted);
  padding: 0.8em 1em;
  margin: 1.4em 0;
}
.reader-body :deep(blockquote p) {
  margin: 0;
}
.reader-body :deep(pre) {
  border: 2px solid var(--border);
  background: var(--muted);
  padding: 1em 1.15em;
  margin: 1.4em 0;
  overflow-x: auto;
  font-size: 0.88em;
  line-height: 1.6;
}
.reader-body :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.9em;
  background: var(--muted);
  border: 1px solid var(--line);
  padding: 0.1em 0.35em;
}
.reader-body :deep(pre code) {
  border: 0;
  background: none;
  padding: 0;
}
.reader-body :deep(img) {
  display: block;
  max-width: 100%;
  border: 2px solid var(--border);
  margin: 1.4em auto;
}
.reader-body :deep(hr) {
  border: 0;
  border-top: 2px solid var(--border);
  margin: 2.2em 0;
}
.reader-body :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 1.4em 0;
  font-size: 0.94em;
}
.reader-body :deep(th),
.reader-body :deep(td) {
  border: 2px solid var(--border);
  padding: 0.5em 0.75em;
  text-align: left;
}
.reader-body :deep(th) {
  background: var(--muted);
  font-weight: 700;
}
.reader-body :deep(strong) {
  font-weight: 700;
}
</style>
