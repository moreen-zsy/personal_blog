<script setup lang="ts">
/**
 * 08 - 布局动画 (Layout / FLIP)
 * 核心：元素位置变化时的平滑过渡
 */
import { ref, nextTick } from "vue";
import { animate } from "animejs";

// ==================== 练习 1: 列表排序动画 ====================
const sortList = ref([1, 2, 3, 4, 5, 6, 7, 8]);

function shuffleList() {
  // 记录当前位置（FLIP: First）
  const container = document.querySelector(".sort-container");
  if (!container) return;
  const items = container.querySelectorAll<HTMLElement>(".sort-item");
  const firstPositions = new Map<Element, DOMRect>();
  items.forEach((el) => firstPositions.set(el, el.getBoundingClientRect()));

  // 打乱数组（改变 DOM 顺序）
  const arr = [...sortList.value];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  sortList.value = arr;

  // 下一帧读取新位置（FLIP: Last）
  nextTick(() => {
    const newItems = container.querySelectorAll<HTMLElement>(".sort-item");
    newItems.forEach((el) => {
      const first = firstPositions.get(el);
      const last = el.getBoundingClientRect();
      if (!first) return;

      // FLIP: Invert + Play
      const dx = first.left - last.left;
      const dy = first.top - last.top;

      animate(el, {
        translateX: [dx, 0],
        translateY: [dy, 0],
        duration: 500,
        ease: "outExpo",
      });
    });
  });
}

// ==================== 练习 2: 显示/隐藏 ====================
const showCards = ref(true);
const cardsData = [
  { id: 1, color: "#ff0055", label: "A" },
  { id: 2, color: "#00f0ff", label: "B" },
  { id: 3, color: "#ffaa00", label: "C" },
  { id: 4, color: "#00ff88", label: "D" },
];

function toggleCards() {
  showCards.value = !showCards.value;
}

// ==================== 练习 3: 网格重排 ====================
const gridSize = ref(3);
function changeGrid() {
  gridSize.value = gridSize.value === 3 ? 4 : gridSize.value === 4 ? 2 : 3;
}

// ==================== 练习 4: Flex 顺序动画 ====================
const flexOrder = ref([0, 1, 2, 3, 4]);
const flexColors = ["#ff0055", "#00f0ff", "#ffaa00", "#00ff88", "#ff6600"];

function shuffleFlex() {
  const container = document.querySelector(".flex-container");
  if (!container) return;
  const items = container.querySelectorAll<HTMLElement>(".flex-item");
  const firstPositions = new Map<Element, DOMRect>();
  items.forEach((el) => firstPositions.set(el, el.getBoundingClientRect()));

  const arr = [...flexOrder.value];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  flexOrder.value = arr;

  nextTick(() => {
    const newItems = container.querySelectorAll<HTMLElement>(".flex-item");
    newItems.forEach((el) => {
      const first = firstPositions.get(el);
      const last = el.getBoundingClientRect();
      if (!first) return;

      animate(el, {
        translateX: [first.left - last.left, 0],
        translateY: [first.top - last.top, 0],
        duration: 600,
        ease: "outBack",
      });
    });
  });
}
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      08 - 布局动画
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">
      FLIP 技术让 DOM 位置变化时产生平滑过渡，anime.js 简化了这个过程。
    </p>

    <!-- 练习 1 -->
    <div class="test-section">
      <h3>练习 1: 列表排序动画 (FLIP)</h3>
      <p class="mb-3 font-mono text-xs text-white/40">打乱列表顺序，元素自动平滑移动到新位置</p>
      <div class="sort-container flex flex-wrap gap-2" style="min-height: 60px">
        <div
          v-for="n in sortList"
          :key="n"
          class="sort-item flex h-12 w-12 items-center justify-center rounded-lg font-mono text-sm font-bold"
          :style="{
            background: `hsl(${n * 40}, 60%, 40%)`,
            border: `1px solid hsl(${n * 40}, 60%, 55%)`,
          }"
        >
          {{ n }}
        </div>
      </div>
      <button class="cyber-btn mt-3" @click="shuffleList">打乱排序</button>
      <div class="code-hint">
        // FLIP 技术三步：\n// 1. First: 记录元素当前位置\n// 2. Last: 改变 DOM，读取新位置\n// 3. Invert + Play:
        计算差值，反向偏移，动画到 0\nanimate(el, { translateX: [dx, 0], translateY: [dy, 0] })
      </div>
    </div>

    <!-- 练习 2 -->
    <div class="test-section">
      <h3>练习 2: 显示/隐藏动画</h3>
      <p class="mb-3 font-mono text-xs text-white/40">切换显示状态时加入进场/退场动画</p>
      <div class="test-stage" style="justify-content: flex-start; gap: 12px; min-height: 120px; flex-wrap: wrap">
        <TransitionGroup
          @enter="
            (el: Element) => {
              const h = el as HTMLElement;
              animate(h, { scale: [0, 1], opacity: [0, 1], duration: 400, ease: 'outBack' });
            }
          "
          @leave="
            (el: Element, done: () => void) => {
              const h = el as HTMLElement;
              animate(h, { scale: [1, 0], opacity: [1, 0], duration: 300, ease: 'inBack', onComplete: done });
            }
          "
        >
          <div
            v-for="c in showCards ? cardsData : []"
            :key="c.id"
            class="flex h-16 w-16 items-center justify-center rounded-lg font-mono text-lg font-bold"
            :style="{ background: `${c.color}33`, border: `1px solid ${c.color}`, color: c.color }"
          >
            {{ c.label }}
          </div>
        </TransitionGroup>
      </div>
      <button class="cyber-btn mt-3" @click="toggleCards">
        {{ showCards ? "隐藏卡片" : "显示卡片" }}
      </button>
      <div class="code-hint">
        Vue TransitionGroup + anime.js:\n@enter: animate(el, { scale: [0, 1], opacity: [0, 1] })\n@leave: animate(el, {
        scale: [1, 0], opacity: [1, 0], onComplete: done })
      </div>
    </div>

    <!-- 练习 3 -->
    <div class="test-section">
      <h3>练习 3: 网格布局切换 (FLIP)</h3>
      <p class="mb-3 font-mono text-xs text-white/40">切换列数时，元素自动平滑移动到新位置</p>
      <div
        class="flex-container"
        :style="{ display: 'grid', gridTemplateColumns: `repeat(${gridSize}, 1fr)`, gap: '8px' }"
      >
        <div
          v-for="(color, i) in flexColors"
          :key="i"
          class="flex-item flex h-14 w-full items-center justify-center rounded-lg font-mono text-sm font-bold"
          :style="{ background: `${color}33`, border: `1px solid ${color}`, color: color }"
        >
          {{ String.fromCharCode(65 + i) }}
        </div>
      </div>
      <div class="mt-3 flex gap-2">
        <button class="cyber-btn" @click="changeGrid">切换列数 (当前 {{ gridSize }} 列)</button>
      </div>
    </div>

    <!-- 练习 4 -->
    <div class="test-section">
      <h3>练习 4: Flex 顺序动画 (FLIP)</h3>
      <p class="mb-3 font-mono text-xs text-white/40">打乱 Flex 子元素的顺序，观察平滑位移</p>
      <div class="flex-container flex gap-2" style="flex-wrap: wrap">
        <div
          v-for="idx in flexOrder"
          :key="idx"
          class="flex-item flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold"
          :style="{
            background: `${flexColors[idx]}33`,
            border: `1px solid ${flexColors[idx]}`,
            color: flexColors[idx],
          }"
        >
          {{ idx + 1 }}
        </div>
      </div>
      <button class="cyber-btn mt-3" @click="shuffleFlex">打乱顺序</button>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 布局动画知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">FLIP 技术</code>
          — First / Last / Invert / Play，DOM 变化后平滑过渡
        </li>
        <li>
          <code class="text-[#00f0ff]">getBoundingClientRect()</code>
          — 记录元素变化前后的位置
        </li>
        <li>
          <code class="text-[#00f0ff]">Invert</code>
          — 计算位置差值，反向偏移让元素看起来还在原位
        </li>
        <li>
          <code class="text-[#00f0ff]">Play</code>
          — 动画 translateX/Y 从偏移量回到 0
        </li>
        <li>
          anime.js 的
          <code>createLayout()</code>
          自动处理 FLIP，但手动实现更灵活
        </li>
        <li>
          Vue 的
          <code>TransitionGroup</code>
          可配合 anime.js 的 @enter/@leave 钩子
        </li>
        <li>
          关键：
          <code>nextTick()</code>
          后读取新位置，确保 DOM 已更新
        </li>
      </ul>
    </div>
  </div>
</template>
