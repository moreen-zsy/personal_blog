<script setup lang="ts">
import { computed, ref } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import type { CarouselApi } from "@/components/ui/carousel";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "@lucide/vue";
import { useAuthDialog } from "@/composables/useAuthDialog";
import { useAuthStore } from "@/stores/authStore";
import { articleApi } from "@/lib/articleApi";
import { bookApi } from "@/lib/bookApi";
import { categoryApi, tagApi } from "@/lib/taxonomyApi";
import { qk } from "@/lib/queryKeys";

const authStore = useAuthStore();
const { open: authOpen } = useAuthDialog();

type Project = {
  title: string;
  desc: string;
  tech: string[];
  url?: string;
  cover?: string;
  block?: number;
  blockLabel?: string;
};

// 有图用图，没图沿用书架的「色块即封面」方案
const projects: Project[] = [
  {
    title: "LiveEmail",
    desc: "基于 Tauri 的轻量桌面邮件客户端：像 Outlook 一样完整，但更轻、更快",
    tech: ["TAURI", "IMAP"],
    url: "https://github.com/moreen-zsy/LiveEmail/",
    cover: "/LiveEmail.png",
  },
  {
    title: "SuperLock",
    desc: "基于 Tauri 构建的 Android 时钟应用，轻量、流畅、省电",
    tech: ["TAURI", "ANDROID"],
    url: "https://github.com/moreen-zsy/SuperClocks/",
    cover: "/SuperClock.jpg",
  },
  {
    title: "A2UI",
    desc: "独立设计并实现 A2UI v0.9 生成式 UI 协议与 Agent 引擎，打通「意图解析 → 结构化 UI 描述 → SSE 流式推送 → 前端动态渲染」的秒级交付链路；基于引擎落地 Gusto 智能点餐 H5，完整覆盖菜单浏览、菜品详情、地址管理与订单流转业务闭环。",
    tech: ["A2UI", "AGENT", "SSE"],
    url: "https://github.com/moreen-zsy/agent",
    cover: "/厨师.svg",
  },
  {
    title: "MOREEN.SPACE",
    desc: "这个博客本身：扁平、克制、无噪音",
    tech: ["EXPRESS", "EJS"],
    block: 6,
    blockLabel: "// THIS_SITE",
  },
  {
    title: "ReadLater",
    desc: "自托管稍后读，全文搜索与标签整理",
    tech: ["NODE", "MEILI"],
    block: 5,
    blockLabel: "// READ_LATER",
  },
];

const carouselOpts = { align: "start" as const, loop: true };
const currentSlide = ref(0);
const totalSlides = ref(projects.length);

function onInitApi(api: CarouselApi | undefined) {
  if (!api) return;
  const sync = () => {
    currentSlide.value = api.selectedScrollSnap();
    totalSlides.value = api.scrollSnapList().length;
  };
  api.on("init", sync);
  api.on("reInit", sync);
  api.on("select", sync);
  // init 可能早于本次订阅，先尝试一次，失败则等 init 事件兜底
  try {
    sync();
  } catch {
    /* embla 尚未初始化 */
  }
}

/* ---------------- 首页真实数据 ---------------- */

/** 最新文章：直接取后端已发布列表，按发布时间倒序 */
const {
  data: latestArticles,
  isPending: articlesPending,
  isError: articlesError,
} = useQuery({
  queryKey: qk.article.published({ page: 1, pageSize: 5, sort: "publishedAt:desc" }),
  queryFn: async () =>
    (await articleApi.published({ page: 1, pageSize: 5, sort: "publishedAt:desc" })).data,
  staleTime: 60_000,
});

/** 文章状态统计，取已发布（status = 1）数量 */
const { data: articleStats } = useQuery({
  queryKey: [...qk.article.all, "stats"] as const,
  queryFn: async () => (await articleApi.stats()).data,
  staleTime: 60_000,
});

/** 书籍列表只取 1 条，用 pagination.total 作为公开书籍总数 */
const { data: bookPage } = useQuery({
  queryKey: qk.book.list({ page: 1, pageSize: 1 }),
  queryFn: () => bookApi.list({ page: 1, pageSize: 1 }),
  staleTime: 60_000,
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

const posts = computed(() => latestArticles.value ?? []);

const stats = computed(() => {
  const published = articleStats.value?.find((s) => Number(s.status) === 1);
  return [
    { num: published ? Number(published.count) : null, label: "篇文章" },
    { num: bookPage.value?.pagination?.total ?? null, label: "本书籍" },
    { num: categories.value?.length ?? null, label: "个分类" },
    { num: tags.value?.length ?? null, label: "个标签" },
  ];
});

function formatDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6">
    <!-- Hero -->
    <header class="border-b-2 border-border py-[88px] max-md:py-14">
      <p class="mb-5 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
        // 个人博客 · 记录与分享
      </p>
      <h1 class="max-w-[14ch] text-[clamp(3rem,9vw,6.5rem)] leading-[1.02] font-bold tracking-[-0.05em]">
        写代码，
        <br />
        也写
        <em class="text-brand not-italic">思考</em>
        。
      </h1>
      <p class="mt-6 max-w-[56ch] text-lg text-muted-foreground">
        这里是我的数字花园：技术笔记与读书记录。扁平、克制、无噪音。
      </p>
      <div class="mt-9 flex flex-wrap gap-3.5">
        <Button as-child class="h-12 px-7">
          <RouterLink to="/articles">
            阅读文章
            <ArrowRight aria-hidden="true" />
          </RouterLink>
        </Button>
        <Button variant="outline" as-child class="h-12 px-7">
          <RouterLink to="/shelf">看看书架</RouterLink>
        </Button>
        <!-- 登录入口：未登录打开弹窗，已登录进入个人中心 -->
        <Button v-if="!authStore.isLoggedIn" class="h-12 px-7" @click="authOpen = true">登录 / 注册</Button>
        <Button v-else as-child class="h-12 px-7">
          <RouterLink to="/me">个人中心</RouterLink>
        </Button>
      </div>
    </header>

    <!-- Stats -->
    <div class="grid grid-cols-2 border-b-2 border-border md:grid-cols-4">
      <div
        v-for="(s, i) in stats"
        :key="s.label"
        class="border-r border-line px-6 py-5 last:border-r-0 [&:nth-child(-n+2)]:border-b [&:nth-child(-n+2)]:border-b-line md:[&:nth-child(-n+2)]:border-b-0 md:[&:nth-child(2)]:border-r"
        :class="i === 1 ? 'max-md:border-r-0' : ''"
      >
        <b class="block font-mono text-[30px] leading-tight font-bold tracking-[-0.03em]">
          {{ s.num === null ? "—" : s.num }}
        </b>
        <span class="text-[13px] text-muted-foreground">{{ s.label }}</span>
      </div>
    </div>

    <!-- Projects carousel -->
    <section class="py-14">
      <Carousel :opts="carouselOpts" @init-api="onInitApi">
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b-2 border-border pb-3">
          <div class="flex items-baseline gap-3">
            <h2 class="font-mono text-xl font-bold">个人项目</h2>
            <span class="font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              SELECTED_WORKS
            </span>
          </div>
          <div class="flex items-center gap-3">
            <span
              class="font-mono text-xs font-bold tracking-[0.08em] text-muted-foreground tabular-nums"
              aria-hidden="true"
            >
              {{ String(currentSlide + 1).padStart(2, "0") }} / {{ String(totalSlides).padStart(2, "0") }}
            </span>
            <div class="flex gap-2">
              <CarouselPrevious class="static my-auto size-11 rounded-none">
                <ChevronLeft class="size-4" aria-hidden="true" />
                <span class="sr-only">上一个项目</span>
              </CarouselPrevious>
              <CarouselNext class="static my-auto size-11 rounded-none">
                <ChevronRight class="size-4" aria-hidden="true" />
                <span class="sr-only">下一个项目</span>
              </CarouselNext>
            </div>
          </div>
        </div>

        <CarouselContent class="mt-6 pt-2.5 pr-4 pb-2 pl-1">
          <CarouselItem v-for="(p, i) in projects" :key="p.title" class="md:basis-1/2 lg:basis-1/3">
            <a
              :href="p.url ?? '#'"
              :target="p.url ? '_blank' : undefined"
              :rel="p.url ? 'noopener noreferrer' : undefined"
              :aria-label="p.url ? `${p.title}（在新窗口打开 GitHub 仓库）` : p.title"
              class="group/card block cursor-pointer transition-all duration-150 hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[6px_6px_0_var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
            >
              <Card class="gap-0 rounded-none border-2 border-border bg-background py-0 ring-0">
                <div class="relative aspect-4/3 overflow-hidden border-b-2 border-border">
                  <img
                    v-if="p.cover"
                    :src="p.cover"
                    :alt="`${p.title} 项目封面`"
                    loading="lazy"
                    decoding="async"
                    class="size-full rounded-none! object-cover"
                  />
                  <div v-else class="flex size-full items-center justify-center" :class="`cover-${p.block}`">
                    <span class="font-mono text-xs font-bold tracking-[0.1em] uppercase opacity-90">
                      {{ p.blockLabel }}
                    </span>
                  </div>
                  <span class="chip absolute top-2.5 left-2.5 bg-background">
                    {{ String(i + 1).padStart(2, "0") }}
                  </span>
                </div>
                <CardContent class="flex flex-1 flex-col gap-2.5 px-4 py-4">
                  <div class="flex items-start justify-between gap-2">
                    <CardTitle class="text-[17px] font-semibold tracking-tight">{{ p.title }}</CardTitle>
                    <ArrowUpRight
                      class="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                  <CardDescription class="leading-relaxed">{{ p.desc }}</CardDescription>
                  <div class="mt-auto flex flex-wrap gap-1.5 pt-1">
                    <span v-for="t in p.tech" :key="t" class="chip">{{ t }}</span>
                  </div>
                </CardContent>
              </Card>
            </a>
          </CarouselItem>
        </CarouselContent>
      </Carousel>

      <a
        href="#"
        class="mt-6 inline-flex cursor-pointer items-center gap-2 font-mono text-[13px] font-bold tracking-[0.08em] text-brand uppercase transition-all duration-150 hover:gap-3.5"
      >
        查看全部项目
        <ArrowRight class="size-3.5" aria-hidden="true" />
      </a>
    </section>

    <!-- Articles -->
    <section class="py-14">
      <div class="mb-0 flex items-baseline justify-between gap-4 border-b-2 border-border pb-3">
        <h2 class="font-mono text-xl font-bold">最新文章</h2>
        <span class="font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">RECENT_POSTS</span>
      </div>
      <div v-if="articlesPending" class="py-12 text-center font-mono text-sm text-muted-foreground">
        加载中…
      </div>
      <div v-else-if="articlesError" class="py-12 text-center font-mono text-sm text-muted-foreground">
        文章加载失败，请稍后重试。
      </div>
      <div v-else-if="posts.length === 0" class="py-12 text-center font-mono text-sm text-muted-foreground">
        还没有发布文章
      </div>
      <div v-else role="list">
        <RouterLink
          v-for="p in posts"
          :key="p.id"
          :to="`/articles/${p.id}/read`"
          role="listitem"
          class="group grid cursor-pointer grid-cols-[1fr_auto] items-center gap-x-3.5 gap-y-2 border-b border-line px-3 py-[18px] transition-colors duration-150 hover:bg-foreground hover:text-background md:grid-cols-[110px_1fr_auto] md:gap-x-5"
        >
          <span
            class="col-span-2 font-mono text-[13px] text-muted-foreground transition-colors group-hover:text-background/70 md:col-span-1"
          >
            {{ formatDate(p.publishedAt || p.createdAt) }}
          </span>
          <span class="text-[17px] font-semibold tracking-tight">
            {{ p.title }}
            <small
              v-if="p.summary"
              class="mt-0.5 block text-[13px] font-normal text-muted-foreground transition-colors group-hover:text-background/70"
            >
              {{ p.summary }}
            </small>
          </span>
          <span
            class="border-2 border-border px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.08em] uppercase transition-colors group-hover:border-background"
          >
            {{ p.category?.name || p.tags?.[0]?.name || "文章" }}
          </span>
        </RouterLink>
      </div>
      <RouterLink
        to="/articles"
        class="mt-6 inline-flex cursor-pointer items-center gap-2 font-mono text-[13px] font-bold tracking-[0.08em] text-brand uppercase transition-all duration-150 hover:gap-3.5"
      >
        查看全部文章
        <ArrowRight class="size-3.5" aria-hidden="true" />
      </RouterLink>
    </section>
  </div>
</template>
