<script setup lang="ts">
import { computed } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { ArrowRight, BookOpen, FolderTree, Library, Tags, UserCog } from "@lucide/vue";
import { articleApi } from "@/lib/articleApi";
import { bookApi } from "@/lib/bookApi";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import { useAuthDialog } from "@/composables/useAuthDialog";

/**
 * 管理员控制台
 * 入口页只做汇总与导航，具体维护页复用真实接口：
 *  - /admin/articles  → 文章（复用个人文章管理，管理员可见全部作者）
 *  - /admin/books     → 书籍（/api/books/admin）
 *  - /admin/taxonomy  → 文章分类 / 标签 / 书籍分类
 */
const authStore = useAuthStore();
const { open: authOpen } = useAuthDialog();

const { data: stats } = useQuery({
  queryKey: ["admin", "articleStats"],
  queryFn: async () => (await articleApi.stats()).data,
  enabled: computed(() => authStore.isAdmin),
});

const { data: bookPage } = useQuery({
  queryKey: qk.book.admin({ page: 1, pageSize: 1 }),
  queryFn: async () => (await bookApi.admin({ page: 1, pageSize: 1 })).pagination,
  enabled: computed(() => authStore.isAdmin),
});

const articleCount = computed(() => {
  const rows = stats.value ?? [];
  const pick = (status: number) => rows.find((r) => Number(r.status) === status)?.count ?? 0;
  return {
    published: pick(1),
    draft: pick(0),
    recycled: pick(2),
  };
});

const cards = computed(() => [
  {
    title: "文章管理",
    desc: "全部作者的文章，支持编辑、发布、回收与彻底删除。",
    to: "/admin/articles",
    icon: BookOpen,
    stat: `${articleCount.value.published} 已发布`,
    sub: `${articleCount.value.draft} 草稿 · ${articleCount.value.recycled} 回收站`,
  },
  {
    title: "书籍管理",
    desc: "全部用户上传的书籍，按状态与分类筛选，可调整发布状态。",
    to: "/admin/books",
    icon: Library,
    stat: `${bookPage.value?.total ?? 0} 本`,
    sub: "含草稿与回收站",
  },
  {
    title: "分类管理",
    desc: "维护文章分类、文章标签与书籍分类。",
    to: "/admin/taxonomy",
    icon: FolderTree,
    stat: "3 类",
    sub: "文章分类 / 标签 / 书籍分类",
  },
]);
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6 pb-16">
    <header class="border-b-2 border-border pt-16 pb-10">
      <p class="mb-4 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">// ADMIN</p>
      <h1 class="text-[clamp(2.4rem,6vw,4rem)] leading-[1.05] font-bold tracking-[-0.04em]">管理后台</h1>
      <p class="mt-3.5 max-w-[60ch] text-muted-foreground">
        内容、书籍与分类标签的统一入口。所有操作均直接调用后端接口。
      </p>
    </header>

    <div v-if="!authStore.isLoggedIn" class="py-24 text-center">
      <p class="font-mono text-sm text-muted-foreground">请先登录管理员账号</p>
      <button
        class="mt-5 h-11 cursor-pointer border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold tracking-[0.06em] text-background uppercase"
        @click="authOpen = true"
      >
        登录
      </button>
    </div>

    <div v-else-if="!authStore.isAdmin" class="py-24 text-center">
      <p class="font-mono text-sm text-muted-foreground">当前账号没有管理员权限</p>
    </div>

    <div v-else class="grid gap-5 py-10 md:grid-cols-3">
      <RouterLink
        v-for="card in cards"
        :key="card.to"
        :to="card.to"
        class="group flex flex-col border-2 border-border bg-background p-6 transition-all duration-150 hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[6px_6px_0_var(--foreground)]"
      >
        <div class="flex items-start justify-between">
          <component :is="card.icon" class="size-7 text-brand" aria-hidden="true" />
          <ArrowRight class="size-5 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </div>
        <h2 class="mt-5 text-xl font-bold tracking-tight">{{ card.title }}</h2>
        <p class="mt-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">{{ card.desc }}</p>
        <div class="mt-5 border-t-2 border-border pt-3">
          <p class="font-mono text-sm font-bold">{{ card.stat }}</p>
          <p class="mt-0.5 font-mono text-[10px] text-muted-foreground">{{ card.sub }}</p>
        </div>
      </RouterLink>
    </div>

    <div v-if="authStore.isAdmin" class="grid gap-px border-2 border-border bg-line sm:grid-cols-2">
      <RouterLink to="/me/articles" class="flex items-center gap-3 bg-background px-5 py-4 transition-colors hover:bg-muted">
        <Tags class="size-4 text-brand" aria-hidden="true" />
        <span class="font-mono text-xs font-bold tracking-[0.04em]">我的文章 / 写文章</span>
      </RouterLink>
      <RouterLink to="/me/books" class="flex items-center gap-3 bg-background px-5 py-4 transition-colors hover:bg-muted">
        <UserCog class="size-4 text-brand" aria-hidden="true" />
        <span class="font-mono text-xs font-bold tracking-[0.04em]">我的书籍 / 上传</span>
      </RouterLink>
    </div>
  </div>
</template>
