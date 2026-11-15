<script setup lang="ts">
/**
 * 03 - 关键帧 (Keyframes)
 * 核心：多阶段动画、duration-based、percentage-based
 */
import { ref } from "vue";
import { animate } from "animejs";

const kf1Ref = ref<HTMLDivElement | null>(null);
const kf2Ref = ref<HTMLDivElement | null>(null);
const kf3Ref = ref<HTMLDivElement | null>(null);
const kf4Ref = ref<HTMLDivElement | null>(null);

// ==================== 练习 1: 值关键帧 ====================
function demo1_valueKeyframes() {
  // 数组 = 多阶段，每个元素是一个关键帧的值
  // 简单但不够灵活
  animate(kf1Ref.value!, {
    translateX: [0, 100, 200, 50, 150], // 5 个阶段
    duration: 2000,
    ease: "easeInOutQuad",
  });
}

// ==================== 练习 2: duration-based 关键帧 ====================
function demo2_durationBased() {
  // 每个关键帧可以有自己的 duration
  // 让不同阶段的速度不同
  animate(kf2Ref.value!, {
    translateX: {
      keyframes: [
        { to: 100, duration: 1500 }, // 慢速到 100
        { to: 200, duration: 300 }, // 快速到 200
        { to: 50, duration: 800 }, // 中速到 50
      ],
    },
    rotate: {
      keyframes: [
        { to: 90, duration: 1000 },
        { to: -45, duration: 500 },
        { to: 0, duration: 500 },
      ],
    },
  });
}

// ==================== 练习 3: percentage-based 关键帧 ====================
function demo3_percentageBased() {
  // 用 at 指定百分比位置
  animate(kf3Ref.value!, {
    translateX: {
      keyframes: [
        { to: 200, at: "0%" }, // 0% 处到达 200
        { to: 50, at: "60%" }, // 60% 处到达 50
        { to: 300, at: "100%" }, // 100% 处到达 300
      ],
    },
    duration: 2000,
    ease: "linear", // 用 linear 方便观察百分比效果
  });
}

// ==================== 练习 4: 关键帧 + 缓动 ====================
function demo4_keyframesWithEase() {
  // 每个关键帧可以有自己的缓动
  animate(kf4Ref.value!, {
    translateX: {
      keyframes: [
        { to: 150, duration: 600, ease: "outExpo" },
        { to: 0, duration: 800, ease: "inOutElastic(1, 0.5)" },
      ],
    },
    scale: {
      keyframes: [
        { to: 1.8, duration: 600, ease: "outQuad" },
        { to: 1, duration: 800, ease: "outElastic(1, 0.3)" },
      ],
    },
  });
}
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      03 - 关键帧
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">关键帧让一个属性在多个阶段变化，比 from/to 更灵活。</p>

    <!-- 练习 1 -->
    <div class="test-section">
      <h3>练习 1: 值关键帧（数组形式）</h3>
      <p class="mb-3 font-mono text-xs text-white/40">用数组定义多个阶段的值，anime.js 自动在阶段间插值</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div ref="kf1Ref" class="anim-box" style="background: rgba(255, 0, 85, 0.3); border: 1px solid #ff0055">KF</div>
      </div>
      <button class="cyber-btn mt-3" @click="demo1_valueKeyframes">播放</button>
      <div class="code-hint">animate(el, { translateX: [0, 100, 200, 50, 150], duration: 2000 })</div>
    </div>

    <!-- 练习 2 -->
    <div class="test-section">
      <h3>练习 2: Duration-based 关键帧</h3>
      <p class="mb-3 font-mono text-xs text-white/40">每个关键帧有独立的 duration，实现变速效果</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div ref="kf2Ref" class="anim-box" style="background: rgba(0, 240, 255, 0.3); border: 1px solid #00f0ff">
          KF
        </div>
      </div>
      <button class="cyber-btn cyan mt-3" @click="demo2_durationBased">播放</button>
      <div class="code-hint">
        translateX: {\n keyframes: [\n { to: 100, duration: 1500 }, // 慢\n { to: 200, duration: 300 }, // 快\n { to:
        50, duration: 800 }, // 中\n ]\n}
      </div>
    </div>

    <!-- 练习 3 -->
    <div class="test-section">
      <h3>练习 3: Percentage-based 关键帧</h3>
      <p class="mb-3 font-mono text-xs text-white/40">用 at 指定每个关键帧在总时间中的百分比位置</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div ref="kf3Ref" class="anim-box" style="background: rgba(255, 170, 0, 0.3); border: 1px solid #ffaa00">
          KF
        </div>
      </div>
      <button
        class="cyber-btn mt-3"
        style="border-color: rgba(255, 170, 0, 0.4); color: #ffaa00; background: rgba(255, 170, 0, 0.08)"
        @click="demo3_percentageBased"
      >
        播放
      </button>
      <div class="code-hint">
        translateX: {\n keyframes: [\n { to: 200, at: "0%" },\n { to: 50, at: "60%" },\n { to: 300, at: "100%" },\n ]\n}
      </div>
    </div>

    <!-- 练习 4 -->
    <div class="test-section">
      <h3>练习 4: 关键帧 + 独立缓动</h3>
      <p class="mb-3 font-mono text-xs text-white/40">每个关键帧阶段可以有自己的 ease，效果更丰富</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div ref="kf4Ref" class="anim-box" style="background: rgba(0, 255, 136, 0.3); border: 1px solid #00ff88">
          KF
        </div>
      </div>
      <button
        class="cyber-btn mt-3"
        style="border-color: rgba(0, 255, 136, 0.4); color: #00ff88; background: rgba(0, 255, 136, 0.08)"
        @click="demo4_keyframesWithEase"
      >
        播放
      </button>
      <div class="code-hint">
        translateX: {\n keyframes: [\n { to: 150, duration: 600, ease: "outExpo" },\n { to: 0, duration: 800, ease:
        "inOutElastic" },\n ]\n}
      </div>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 关键帧知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">值关键帧</code>
          — 最简单，用数组
          <code>[0, 100, 200]</code>
        </li>
        <li>
          <code class="text-[#00f0ff]">duration-based</code>
          —
          <code>keyframes: [{ to, duration }, ...]</code>
        </li>
        <li>
          <code class="text-[#00f0ff]">percentage-based</code>
          —
          <code>keyframes: [{ to, at: "50%" }, ...]</code>
        </li>
        <li>
          每个关键帧可独立配置
          <code>duration</code>
          、
          <code>ease</code>
          、
          <code>delay</code>
        </li>
        <li>关键帧 vs Timeline：关键帧是单属性多阶段，Timeline 是多动画编排</li>
      </ul>
    </div>
  </div>
</template>
