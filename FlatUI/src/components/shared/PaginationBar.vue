<script setup lang="ts">
import { computed } from "vue";

/**
 * 通用分页条
 * - 页数较少时全部展示；较多时用省略号收拢
 * - 只发出 change 事件，翻页状态由父组件持有
 */
const props = defineProps<{
  page: number;
  totalPages: number;
  total?: number;
}>();

const emit = defineEmits<{
  change: [page: number];
}>();

type PageItem = number | "left" | "right";

const items = computed<PageItem[]>(() => {
  const last = Math.max(1, props.totalPages);
  const current = Math.min(last, Math.max(1, props.page));
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);

  const result: PageItem[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(last - 1, current + 1);
  if (start > 2) result.push("left");
  for (let i = start; i <= end; i++) result.push(i);
  if (end < last - 1) result.push("right");
  result.push(last);
  return result;
});

function go(next: number) {
  if (next < 1 || next > props.totalPages || next === props.page) return;
  emit("change", next);
}
</script>

<template>
  <nav
    class="flex flex-wrap items-center justify-between gap-3 border-t-2 border-border py-5"
    aria-label="分页"
  >
    <span class="font-mono text-[11px] text-muted-foreground">
      共 <b class="text-foreground">{{ total ?? 0 }}</b> 条 · 第 {{ page }} / {{ totalPages }} 页
    </span>

    <div class="flex flex-wrap items-center gap-1.5">
      <button
        class="cursor-pointer border-2 border-border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page <= 1"
        @click="go(page - 1)"
      >
        上一页
      </button>

      <template v-for="item in items" :key="item">
        <span
          v-if="typeof item === 'string'"
          class="px-1 font-mono text-[11px] text-muted-foreground"
          aria-hidden="true"
        >
          …
        </span>
        <button
          v-else
          class="min-w-8 cursor-pointer border-2 px-2 py-1.5 font-mono text-[11px] font-bold transition-colors"
          :class="
            item === page
              ? 'border-foreground bg-foreground text-background'
              : 'border-border hover:bg-muted'
          "
          :aria-current="item === page ? 'page' : undefined"
          @click="go(item)"
        >
          {{ item }}
        </button>
      </template>

      <button
        class="cursor-pointer border-2 border-border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page >= totalPages"
        @click="go(page + 1)"
      >
        下一页
      </button>
    </div>
  </nav>
</template>
