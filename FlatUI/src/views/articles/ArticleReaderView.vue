<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { ArrowLeft, ArrowUp, Bookmark, Heart, MessageSquare, Minus, Plus, Share2 } from "@lucide/vue";
import { articleApi } from "@/lib/articleApi";
import { apiErrorMessage } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import { useAuthDialog } from "@/composables/useAuthDialog";
import CommentDrawer from "@/components/CommentDrawer.vue";

/**
 * 文章阅读页：左侧竖向操作栏 + 右侧正文
 * - 详情 / 点赞 / 收藏 / 浏览量全部走真实 REST 接口
 * - 收藏不再使用 localStorage
 * - 评论在右侧 Drawer 中展开
 */
const route = useRoute();
const queryClient = useQueryClient();
const authStore = useAuthStore();
const { open: authOpen } = useAuthDialog();
const articleId = computed(() => Number(route.params.id));

const { data: article, isPending, isError } = useQuery({
  queryKey: computed(() => qk.article.byId(articleId.value)),
  queryFn: async () => (await articleApi.detail(articleId.value)).data,
  enabled: computed(() => Number.isFinite(articleId.value)),
});

/* 浏览计数：进入阅读页记录一次，后端按访客 30 分钟去重 */
const viewMutation = useMutation({
  mutationFn: () => articleApi.view(articleId.value),
  onError: () => {
    /* 浏览量记录失败不打断阅读 */
  },
});

watch(
  () => article.value?.id,
  (id) => {
    if (id) viewMutation.mutate();
  },
  { immediate: true }
);

function requireLogin(): boolean {
  if (authStore.isLoggedIn) return true;
  toast.info("登录后才能点赞或收藏");
  authOpen.value = true;
  return false;
}

/* ---------- 点赞 ---------- */
const likeMutation = useMutation({
  mutationFn: () =>
    article.value?.liked ? articleApi.unlike(articleId.value) : articleApi.like(articleId.value),
  onSuccess: (res) => {
    toast.success(res.data.changed ? (article.value?.liked ? "已取消点赞" : "点赞成功") : "已经点过赞了");
    queryClient.invalidateQueries({ queryKey: qk.article.byId(articleId.value) });
    queryClient.invalidateQueries({ queryKey: qk.article.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function toggleLike() {
  if (!requireLogin()) return;
  likeMutation.mutate();
}

/* ---------- 收藏 ---------- */
const favoriteMutation = useMutation({
  mutationFn: () =>
    article.value?.favorited
      ? articleApi.unfavorite(articleId.value)
      : articleApi.favorite(articleId.value),
  onSuccess: (res) => {
    toast.success(
      res.data.changed ? (article.value?.favorited ? "已取消收藏" : "已收藏") : "已经收藏过了"
    );
    queryClient.invalidateQueries({ queryKey: qk.article.byId(articleId.value) });
    queryClient.invalidateQueries({ queryKey: qk.article.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function toggleFavorite() {
  if (!requireLogin()) return;
  favoriteMutation.mutate();
}

/* ---------- 评论抽屉 ---------- */
const commentsOpen = ref(false);
const commentCount = computed(() => article.value?.commentCount ?? 0);

/* ---------- 分享 ---------- */
async function share() {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title: article.value?.title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success("链接已复制");
  } catch {
    toast.error("复制失败，请手动复制地址栏链接");
  }
}

/* ---------- 字号 ---------- */
const FONT_KEY = "flat-reader-font";
const initialFont = Number(localStorage.getItem(FONT_KEY));
const fontLevel = ref<number>(Number.isFinite(initialFont) && initialFont >= 0 && initialFont <= 2 ? initialFont : 1);

const fontSizes = ["15px", "17px", "19px"];
const lineHeights = ["1.75", "1.85", "1.9"];

function setFontLevel(level: number) {
  fontLevel.value = Math.min(2, Math.max(0, level));
  localStorage.setItem(FONT_KEY, String(fontLevel.value));
}

function scrollToTop() {
  document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function formatDate(v?: string | null): string {
  if (!v) return "";
  return v.slice(0, 10);
}

const authorName = computed(
  () => article.value?.author?.nickname || article.value?.author?.username || "匿名"
);

const railButton =
  "flex w-12 cursor-pointer flex-col items-center gap-1 py-2.5 text-muted-foreground transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6 pb-20">
    <div class="flex items-center justify-between gap-4 py-4">
      <RouterLink
        to="/articles"
        class="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
      >
        <ArrowLeft class="size-3.5" aria-hidden="true" />
        返回列表
      </RouterLink>

      <div class="flex items-center gap-1" role="group" aria-label="调整字号">
        <button
          class="grid size-7 cursor-pointer place-items-center border border-line text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="缩小字号"
          :disabled="fontLevel === 0"
          @click="setFontLevel(fontLevel - 1)"
        >
          <Minus class="size-3" aria-hidden="true" />
        </button>
        <span class="w-9 text-center font-mono text-[10px] font-bold tracking-[0.06em] text-muted-foreground tabular-nums">
          {{ fontLevel + 1 }}/3
        </span>
        <button
          class="grid size-7 cursor-pointer place-items-center border border-line text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="放大字号"
          :disabled="fontLevel === 2"
          @click="setFontLevel(fontLevel + 1)"
        >
          <Plus class="size-3" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div v-if="isPending" class="py-20 text-center font-mono text-sm text-muted-foreground">加载中…</div>
    <div v-else-if="isError || !article" class="py-20 text-center font-mono text-sm text-muted-foreground">
      文章不存在或加载失败。
    </div>

    <div v-else class="flex gap-4">
      <aside class="fixed top-24 left-[max(1rem,calc(50%-600px))] z-20 hidden h-fit w-12 md:block" aria-label="文章操作">
        <button
          :class="[railButton, article.liked ? 'text-primary' : '']"
          :disabled="likeMutation.isPending.value"
          aria-label="点赞"
          @click="toggleLike"
        >
          <Heart class="size-5" :class="article.liked ? 'fill-primary' : ''" aria-hidden="true" />
          <span class="font-mono text-[11px] font-bold tabular-nums">{{ article.likeCount }}</span>
        </button>

        <button
          :class="[railButton, article.favorited ? 'text-primary' : '']"
          :aria-pressed="article.favorited"
          :disabled="favoriteMutation.isPending.value"
          aria-label="收藏"
          @click="toggleFavorite"
        >
          <Bookmark class="size-5" :class="article.favorited ? 'fill-primary' : ''" aria-hidden="true" />
          <span class="font-mono text-[11px] font-bold">{{ article.favorited ? "已藏" : "收藏" }}</span>
        </button>

        <button :class="railButton" aria-label="评论" @click="commentsOpen = true">
          <MessageSquare class="size-5" aria-hidden="true" />
          <span class="font-mono text-[11px] font-bold tabular-nums">{{ article.commentCount }}</span>
        </button>

        <button :class="railButton" aria-label="分享" @click="share">
          <Share2 class="size-5" aria-hidden="true" />
          <span class="font-mono text-[11px] font-bold">分享</span>
        </button>

        <button :class="railButton" aria-label="回到顶部" @click="scrollToTop">
          <ArrowUp class="size-5" aria-hidden="true" />
          <span class="font-mono text-[11px] font-bold">顶部</span>
        </button>
      </aside>

      <article class="min-w-0 max-w-[760px] flex-1 md:pl-14">
        <header class="border-b-2 border-border pb-7">
          <div class="flex flex-wrap items-center gap-2">
            <span
              v-if="article.category"
              class="border border-line px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] text-muted-foreground"
            >
              {{ article.category.name }}
            </span>
            <span
              v-for="t in article.tags"
              :key="t.id"
              class="border border-line px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] text-muted-foreground"
            >
              {{ t.name }}
            </span>
          </div>

          <h1 class="mt-4 text-[clamp(1.75rem,4vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.035em]">
            {{ article.title }}
          </h1>

          <div
            class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11px] tracking-[0.04em] text-muted-foreground"
          >
            <span class="flex items-center gap-1.5">
              <span class="grid size-5 place-items-center bg-foreground text-[9px] font-bold text-background">
                {{ authorName.charAt(0).toUpperCase() }}
              </span>
              {{ authorName }}
            </span>
            <span>{{ formatDate(article.publishedAt) }}</span>
            <span>{{ article.viewCount }} 阅读</span>
            <span>{{ article.commentCount }} 评论</span>
            <span>{{ article.favoriteCount }} 收藏</span>
          </div>

          <p v-if="article.summary" class="mt-4 text-[14px] leading-relaxed text-muted-foreground">
            {{ article.summary }}
          </p>
        </header>

        <div class="reader-body pt-7" :style="{ fontSize: fontSizes[fontLevel], lineHeight: lineHeights[fontLevel] }">
          <!-- eslint-disable-next-line vue/no-v-html -- 后端 htmlContent 经 marked 生成并消毒 -->
          <div v-if="article.htmlContent" v-html="article.htmlContent"></div>
          <pre v-else class="font-sans whitespace-pre-wrap text-[inherit]">{{ article.content }}</pre>
        </div>

        <footer class="mt-14 flex flex-wrap items-center justify-between gap-4 border-t-2 border-border pt-6">
          <RouterLink
            to="/articles"
            class="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
          >
            <ArrowLeft class="size-3.5" aria-hidden="true" />
            返回列表
          </RouterLink>

          <div class="flex items-center gap-2">
            <button
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-line px-3 font-mono text-[11px] font-bold tracking-[0.06em] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="点赞"
              @click="toggleLike"
            >
              <Heart class="size-3.5" aria-hidden="true" />
              {{ article.likeCount }}
            </button>
            <button
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-line px-3 font-mono text-[11px] font-bold tracking-[0.06em] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="收藏"
              @click="toggleFavorite"
            >
              <Bookmark class="size-3.5" aria-hidden="true" />
              {{ article.favoriteCount }}
            </button>
            <button
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-foreground bg-foreground px-3.5 font-mono text-[11px] font-bold tracking-[0.06em] text-background transition-colors hover:border-primary hover:bg-primary"
              @click="commentsOpen = true"
            >
              <MessageSquare class="size-3.5" aria-hidden="true" />
              查看评论 {{ article.commentCount }}
            </button>
          </div>
        </footer>
      </article>
    </div>

    <CommentDrawer
      v-if="article"
      v-model:open="commentsOpen"
      :article-id="articleId"
      :comment-count="commentCount"
    />
  </div>
</template>

<style scoped>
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
