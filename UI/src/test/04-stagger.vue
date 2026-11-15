<script setup lang="ts">
/**
 * 04 - Stagger 交错效果
 * 核心：stagger()、时间交错、值交错、网格交错、jitter
 */
import { ref, onMounted } from "vue";
import { animate, stagger } from "animejs";

const gridStage = ref<HTMLDivElement | null>(null);
const gridBoxes = ref<HTMLDivElement[]>([]);

const VALUES = Array.from({ length: 24 }, (_, i) => i);

onMounted(() => {
  gridBoxes.value = Array.from(document.querySelectorAll(".sg-box"));
});

// ==================== 练习 1: 基本时间交错 ====================
function demo1_timeStagger() {
  // stagger(100) → 每个元素延迟 100ms
  animate(".sg-box", {
    translateX: 200,
    scale: [0, 1.2, 1],
    duration: 600,
    delay: stagger(100), // 关键：stagger 控制延迟
    ease: "outExpo",
  });
}

// ==================== 练习 2: 值交错 ====================
function demo2_valueStagger() {
  // stagger([start, end]) → 每个元素的值在范围内分布
  animate(".sg-box", {
    translateX: stagger([0, 200]), // 第一个 0px，最后一个 200px
    rotate: stagger([0, 360]), // 第一个 0°，最后一个 360°
    scale: stagger([0.5, 1.5]), // 第一个 0.5，最后一个 1.5
    duration: 1000,
    delay: stagger(50),
    ease: "outExpo",
  });
}

// ==================== 练习 3: from 参数 ====================
function demo3_from() {
  // from: "center" → 从中心开始交错
  // from: "first" → 从第一个元素开始（默认）
  // from: "last" → 从最后一个元素开始
  animate(".sg-box", {
    scale: [0, 1],
    duration: 500,
    delay: stagger(60, { from: "center" }),
    ease: "outBack",
  });
}

// ==================== 练习 4: 网格交错 ====================
function demo4_grid() {
  // grid: [cols, rows] → 告诉 stagger 元素是网格排列
  // axis: "x" → 沿 x 轴交错
  animate(".sg-box", {
    scale: [0, 1],
    rotate: stagger(15, {
      grid: [6, 4], // 6列4行
      from: "center",
    }),
    duration: 800,
    delay: stagger(40, {
      grid: [6, 4],
      from: "center",
    }),
    ease: "outBack",
  });
}

// ==================== 练习 5: jitter 随机抖动 ====================
function demo5_jitter() {
  // jitter 为交错值添加随机偏移
  animate(".sg-box", {
    translateX: stagger(20, {
      from: "first",
      jitter: 0.5, // 50% 随机抖动
    }),
    scale: stagger(0.1, { jitter: 0.3 }),
    duration: 600,
    delay: stagger(30),
    ease: "outExpo",
  });
}

// ==================== 练习 6: ease 交错 ====================
function demo6_staggerEase() {
  // 给交错本身加缓动，让延迟不是线性分布
  animate(".sg-box", {
    translateY: [-30, 0],
    scale: [0.8, 1],
    opacity: [0, 1],
    duration: 500,
    delay: stagger(50, {
      ease: "inOutExpo", // 交错延迟使用缓动分布
    }),
    ease: "outExpo",
  });
}

// ==================== 重置 ====================
function resetBoxes() {
  animate(".sg-box", {
    translateX: 0,
    translateY: 0,
    rotate: 0,
    scale: 1,
    opacity: 1,
    duration: 400,
    ease: "outExpo",
  });
}
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      04 - Stagger 交错效果
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">stagger() 是处理多目标动画最常用的工具，让一排元素依次动起来。</p>

    <!-- 网格舞台 -->
    <div class="test-section">
      <h3>6×4 网格 — 24 个元素</h3>
      <div ref="gridStage" class="test-stage" style="padding: 20px; gap: 6px">
        <div
          v-for="i in VALUES"
          :key="i"
          class="sg-box anim-box"
          :style="{
            width: '40px',
            height: '40px',
            background: `hsl(${(i * 15) % 360}, 70%, 50%)`,
            opacity: 0.85,
            fontSize: '9px',
          }"
        ></div>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="cyber-btn" @click="demo1_timeStagger">时间交错</button>
        <button class="cyber-btn cyan" @click="demo2_valueStagger">值交错</button>
        <button
          class="cyber-btn"
          style="border-color: rgba(255, 170, 0, 0.4); color: #ffaa00; background: rgba(255, 170, 0, 0.08)"
          @click="demo3_from"
        >
          from:center
        </button>
        <button
          class="cyber-btn"
          style="border-color: rgba(0, 255, 136, 0.4); color: #00ff88; background: rgba(0, 255, 136, 0.08)"
          @click="demo4_grid"
        >
          网格交错
        </button>
        <button class="cyber-btn" @click="demo5_jitter">jitter 抖动</button>
        <button class="cyber-btn cyan" @click="demo6_staggerEase">ease 交错</button>
        <button class="cyber-btn" style="opacity: 0.5" @click="resetBoxes">重置</button>
      </div>
    </div>

    <!-- 代码对照 -->
    <div class="test-section">
      <h3>核心代码模式</h3>
      <div class="code-hint">
        // 1. 时间交错 — 每个元素延迟 Nms\nanimate(els, { translateX: 200, delay: stagger(100) })\n\n// 2. 值交错 —
        每个元素的值在范围内分布\nanimate(els, { rotate: stagger([0, 360]) })\n\n// 3. from —
        从哪个方向开始\nstagger(100, { from: "center" })\nstagger(100, { from: "last" })\nstagger(100, { from: 3 }) //
        从第 4 个元素开始\n\n// 4. grid — 网格交错\nstagger(40, { grid: [6, 4], from: "center" })\n\n// 5. jitter —
        随机偏移\nstagger(20, { jitter: 0.5 })\n\n// 6. ease — 交错缓动\nstagger(50, { ease: "inOutExpo" })
      </div>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 Stagger 核心知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">stagger(N)</code>
          — 固定间隔 Nms
        </li>
        <li>
          <code class="text-[#00f0ff]">stagger([start, end])</code>
          — 值在范围内线性分布
        </li>
        <li>
          <code class="text-[#00f0ff]">from</code>
          — 起始方向：
          <code>"first"</code>
          |
          <code>"last"</code>
          |
          <code>"center"</code>
          | 索引
        </li>
        <li>
          <code class="text-[#00f0ff]">grid: [cols, rows]</code>
          — 网格布局交错
        </li>
        <li>
          <code class="text-[#00f0ff]">jitter</code>
          — 随机偏移，值越大越乱
        </li>
        <li>
          <code class="text-[#00f0ff]">ease</code>
          — 交错延迟的缓动分布
        </li>
      </ul>
    </div>
  </div>
</template>
