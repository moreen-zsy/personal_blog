<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { trpc } from "@/lib/trpc";
import { qk } from "@/lib/queryKeys";

/** 依赖服务健康检查：MySQL / Redis 状态点 */
const { data: health, isError: healthError } = useQuery({
  queryKey: qk.health.check,
  queryFn: () => trpc.health.check.query(),
  staleTime: 60_000,
  retry: 1,
});

/** 已启用友链 */
const { data: links } = useQuery({
  queryKey: qk.link.enabled,
  queryFn: () => trpc.link.enabled.query(),
  staleTime: 300_000,
  retry: 1,
});

/** 站点基础信息（site_name / site_icp 等） */
const { data: siteInfo } = useQuery({
  queryKey: qk.siteConfig.siteInfo,
  queryFn: () => trpc.siteConfig.siteInfo.query(),
  staleTime: 300_000,
  retry: 1,
});

/** 状态点颜色：正常=绿，故障=红，未取到=灰 */
function dotClass(ok: boolean | undefined): string {
  if (healthError.value || ok === undefined) return "bg-line";
  return ok ? "bg-[var(--block-3)]" : "bg-[var(--block-4)]";
}
</script>

<template>
  <footer class="border-t-2 border-border">
    <div class="mx-auto flex max-w-[1080px] flex-col gap-4 px-6 py-7">
      <!-- 友链行 -->
      <div class="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs tracking-[0.04em]">
        <span class="font-bold tracking-[0.12em] text-muted-foreground uppercase">Links</span>
        <template v-if="links && links.length">
          <a
            v-for="l in links"
            :key="l.id"
            :href="l.url"
            target="_blank"
            rel="noopener noreferrer"
            class="cursor-pointer transition-colors hover:text-brand"
            :title="l.description || l.name"
          >
            {{ l.name }}
          </a>
        </template>
        <span v-else-if="links" class="text-muted-foreground">暂无友链</span>
        <span v-else class="text-muted-foreground">加载中…</span>
      </div>

      <!-- 主行：版权 + 健康状态 + 快捷链接 -->
      <div
        class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-4 font-mono text-xs tracking-[0.04em] text-muted-foreground"
      >
        <span>{{ siteInfo?.site_name || "MOREEN.SPACE" }} © 2026</span>

        <span class="flex items-center gap-5" aria-label="服务状态">
          <span class="flex items-center gap-1.5" title="MySQL">
            <span class="inline-block size-2" :class="dotClass(health?.isMysql)" aria-hidden="true"></span>
            MySQL
          </span>
          <span class="flex items-center gap-1.5" title="Redis">
            <span class="inline-block size-2" :class="dotClass(health?.isRedis)" aria-hidden="true"></span>
            Redis
          </span>
        </span>

        <span class="flex items-center gap-4">
          <a href="#" class="cursor-pointer transition-colors hover:text-brand">RSS</a>
          <a
            href="https://github.com/moreen-zsy"
            target="_blank"
            rel="noopener noreferrer"
            class="cursor-pointer transition-colors hover:text-brand"
          >
            GitHub
          </a>
          <a href="#" class="cursor-pointer transition-colors hover:text-brand">Sitemap</a>
          <span v-if="siteInfo?.site_icp">{{ siteInfo.site_icp }}</span>
        </span>
      </div>
    </div>
  </footer>
</template>
