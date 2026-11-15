<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { BookOpen, Eye, Heart, Star } from "@lucide/vue";
import { bookApi, apiErrorMessage, type ChapterMeta, type TocNode } from "@/lib/bookApi";
import { assetUrl } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import { useAuthDialog } from "@/composables/useAuthDialog";

const route = useRoute();
const queryClient = useQueryClient();
const authStore = useAuthStore();
const { open: authOpen } = useAuthDialog();

const bookId = computed(() => String(route.params.id));
const { data: book, isPending, isError } = useQuery({
  queryKey: computed(() => qk.book.detail(bookId.value)),
  queryFn: async () => (await bookApi.detail(bookId.value)).data,
  enabled: computed(() => Boolean(bookId.value)),
});

const viewMutation = useMutation({
  mutationFn: () => bookApi.view(bookId.value),
  onError: () => {},
});
watch(
  () => book.value?.id,
  (id) => {
    if (id) viewMutation.mutate();
  },
  { immediate: true }
);

function requireLogin(): boolean {
  if (authStore.isLoggedIn) return true;
  toast.info("登录后才能收藏、点赞或加入书架");
  authOpen.value = true;
  return false;
}

function invalidate() {
  queryClient.invalidateQueries({ queryKey: qk.book.detail(bookId.value) });
  queryClient.invalidateQueries({ queryKey: qk.book.all });
}

const likeMutation = useMutation({
  mutationFn: () =>
    book.value?.liked ? bookApi.unlike(bookId.value) : bookApi.like(bookId.value),
  onSuccess: (res) => {
    toast.success(res.data.changed ? (book.value?.liked ? "已取消点赞" : "点赞成功") : "已经点过赞了");
    invalidate();
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

const favoriteMutation = useMutation({
  mutationFn: () =>
    book.value?.favorited ? bookApi.unfavorite(bookId.value) : bookApi.favorite(bookId.value),
  onSuccess: (res) => {
    toast.success(res.data.changed ? (book.value?.favorited ? "已取消收藏" : "已收藏") : "已经收藏过了");
    invalidate();
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

const shelfMutation = useMutation({
  mutationFn: (readingStatus: number) => bookApi.setShelf(bookId.value, { readingStatus }),
  onSuccess: () => {
    toast.success("阅读状态已更新");
    invalidate();
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function toggleLike() {
  if (!requireLogin()) return;
  likeMutation.mutate();
}
function toggleFavorite() {
  if (!requireLogin()) return;
  favoriteMutation.mutate();
}
function setStatus(status: number) {
  if (!requireLogin()) return;
  shelfMutation.mutate(status);
}

const statusLabels: Record<number, string> = { 0: "想读", 1: "在读", 2: "读完" };
const currentStatus = computed(() => book.value?.shelf?.readingStatus ?? null);
const firstChapterId = computed(() => book.value?.firstChapter?.id ?? null);
const continueChapterId = computed(
  () => book.value?.shelf?.lastChapterId ?? firstChapterId.value
);

const toc = computed<TocNode[]>(() => book.value?.toc ?? []);
const flatChapters = computed<ChapterMeta[]>(() => {
  const result: ChapterMeta[] = [];
  for (const node of toc.value) {
    if (node.type === "chapter") result.push(node);
    else result.push(...node.children);
  }
  return result;
});

const coverStyle = computed(() =>
  book.value?.coverImage ? { backgroundImage: `url(${assetUrl(book.value.coverImage)})` } : {}
);

function formatDate(v?: string | null) {
  return v ? v.slice(0, 10) : "—";
}
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6 pb-16">
    <div class="py-4">
      <RouterLink
        to="/shelf"
        class="font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
      >
        ← 返回书架
      </RouterLink>
    </div>

    <div v-if="isPending" class="py-20 text-center font-mono text-sm text-muted-foreground">加载中…</div>
    <div v-else-if="isError || !book" class="py-20 text-center font-mono text-sm text-muted-foreground">
      书籍不存在或加载失败。
    </div>

    <template v-else>
      <!-- 书籍信息 -->
      <header class="grid gap-8 border-b-2 border-border pb-10 md:grid-cols-[220px_1fr]">
        <div
          class="flex aspect-3/4 flex-col justify-between border-2 border-border bg-cover bg-center p-5"
          :class="`cover-${book.coverColor}`"
          :style="coverStyle"
        >
          <span v-if="!book.coverImage" class="font-mono text-[11px] opacity-85">{{ book.author || "佚名" }}</span>
          <span v-if="!book.coverImage" class="text-2xl leading-tight font-bold tracking-tight">{{ book.title }}</span>
        </div>

        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span
              v-if="book.category"
              class="border border-line px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] text-muted-foreground"
            >
              {{ book.category.name }}
            </span>
            <span class="border border-line px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] text-muted-foreground">
              {{ book.chapterCount }} 章 · {{ book.wordCount }} 字
            </span>
          </div>

          <h1 class="mt-3 text-[clamp(1.9rem,4vw,3rem)] leading-[1.1] font-bold tracking-[-0.04em]">
            {{ book.title }}
          </h1>
          <p class="mt-2 font-mono text-sm text-muted-foreground">
            {{ book.author || "佚名" }} · {{ book.owner?.nickname || book.owner?.username || "未知上传者" }}
          </p>
          <p v-if="book.summary" class="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
            {{ book.summary }}
          </p>

          <div class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
            <span class="flex items-center gap-1"><Eye class="size-3.5" />{{ book.viewCount }} 浏览</span>
            <span class="flex items-center gap-1"><Heart class="size-3.5" />{{ book.likeCount }} 点赞</span>
            <span class="flex items-center gap-1"><Star class="size-3.5" />{{ book.favoriteCount }} 收藏</span>
            <span>发布于 {{ formatDate(book.publishedAt) }}</span>
          </div>

          <div class="mt-6 flex flex-wrap items-center gap-2.5">
            <RouterLink
              v-if="continueChapterId"
              :to="`/books/${book.id}/chapters/${continueChapterId}`"
              class="inline-flex h-11 items-center gap-2 border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold tracking-[0.06em] text-background uppercase transition-colors hover:border-primary hover:bg-primary"
            >
              <BookOpen class="size-4" aria-hidden="true" />
              {{ book.shelf ? "继续阅读" : "开始阅读" }}
            </RouterLink>
            <span v-else class="font-mono text-xs text-muted-foreground">本书还没有章节</span>

            <button
              class="inline-flex h-11 cursor-pointer items-center gap-2 border-2 border-border px-4 font-mono text-xs font-bold tracking-[0.06em] uppercase transition-colors hover:bg-muted"
              :class="book.liked ? 'border-primary text-primary' : ''"
              @click="toggleLike"
            >
              <Heart class="size-4" :class="book.liked ? 'fill-primary' : ''" />
              {{ book.liked ? "已赞" : "点赞" }}
            </button>
            <button
              class="inline-flex h-11 cursor-pointer items-center gap-2 border-2 border-border px-4 font-mono text-xs font-bold tracking-[0.06em] uppercase transition-colors hover:bg-muted"
              :class="book.favorited ? 'border-primary text-primary' : ''"
              @click="toggleFavorite"
            >
              <Star class="size-4" :class="book.favorited ? 'fill-primary' : ''" />
              {{ book.favorited ? "已收藏" : "收藏" }}
            </button>
          </div>

          <!-- 阅读状态 -->
          <div class="mt-5 flex flex-wrap items-center gap-2">
            <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">阅读状态</span>
            <button
              v-for="(label, value) in statusLabels"
              :key="value"
              class="cursor-pointer border-2 border-border px-3 py-1 font-mono text-[11px] font-bold tracking-[0.05em] transition-colors hover:bg-muted"
              :class="currentStatus === Number(value) ? 'bg-foreground text-background hover:bg-foreground' : ''"
              @click="setStatus(Number(value))"
            >
              {{ label }}
            </button>
            <span v-if="book.shelf" class="font-mono text-[10px] text-muted-foreground">
              · 书架中
            </span>
          </div>
        </div>
      </header>

      <!-- 目录 -->
      <section class="mt-10" aria-label="书籍目录">
        <div class="flex items-end justify-between border-b-2 border-border pb-3">
          <h2 class="text-xl font-bold tracking-tight">目录</h2>
          <span class="font-mono text-[11px] text-muted-foreground">{{ flatChapters.length }} 章</span>
        </div>

        <p v-if="toc.length === 0" class="py-12 text-center font-mono text-sm text-muted-foreground">
          暂无章节
        </p>

        <div v-for="node in toc" :key="`${node.type}-${node.id}`" class="border-b border-line">
          <template v-if="node.type === 'volume'">
            <h3 class="mt-6 bg-muted px-3 py-2 font-mono text-xs font-bold tracking-[0.08em] uppercase">
              {{ node.title }}
            </h3>
            <RouterLink
              v-for="chapter in node.children"
              :key="chapter.id"
              :to="`/books/${book.id}/chapters/${chapter.id}`"
              class="flex items-center justify-between gap-3 border-b border-line px-3 py-2.5 text-sm transition-colors last:border-b-0 hover:bg-muted"
            >
              <span class="truncate">{{ chapter.title }}</span>
              <span class="shrink-0 font-mono text-[10px] text-muted-foreground">{{ chapter.wordCount }} 字</span>
            </RouterLink>
          </template>
          <RouterLink
            v-else
            :to="`/books/${book.id}/chapters/${node.id}`"
            class="flex items-center justify-between gap-3 px-3 py-3 text-sm transition-colors hover:bg-muted"
          >
            <span class="truncate">{{ node.title }}</span>
            <span class="shrink-0 font-mono text-[10px] text-muted-foreground">{{ node.wordCount }} 字</span>
          </RouterLink>
        </div>
      </section>
    </template>
  </div>
</template>
