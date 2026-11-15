<script setup lang="ts">
/**
 * 01 - 基础动画
 * 核心：animate() 函数的基本用法，targets、属性、播放控制
 */
import { ref, onMounted } from "vue";
import { animate } from "animejs";
import { Play } from "lucide-vue-next";

const boxRef = ref<HTMLDivElement | null>(null);
const box2Ref = ref<HTMLDivElement | null>(null);
const box3Ref = ref<HTMLDivElement | null>(null);
const multiBoxRefs = ref<HTMLDivElement[]>([]);
const colorRef = ref<HTMLDivElement | null>(null);
const progressText = ref("0");

window.animate = animate;
// ==================== 练习 1: 最简动画 ====================
function demo1_basic() {
  // animate(target, params)
  // target 可以是 CSS 选择器、DOM 元素、元素数组
  animate(boxRef.value!, {
    translateX: 250, // 移动 250px
    rotate: "1turn", // 旋转一整圈
    duration: 800, // 持续 800ms
    ease: "inOutQuad", // 缓动函数
  });
}

// ==================== 练习 2: 多属性同时动画 ====================
function demo2_multiProps() {
  animate(box2Ref.value!, {
    translateX: 200,
    translateY: -80,
    scale: 1.5,
    rotate: 360,
    borderRadius: "50%",
    duration: 1200,
    ease: "outExpo",
  });
}

// ==================== 练习 3: 回调函数 ====================
function demo3_callbacks() {
  animate(box3Ref.value!, {
    translateX: 300,
    duration: 1500,
    ease: "outElastic(1, 0.5)",
    // 动画开始时触发
    begin: () => console.log("🚀 动画开始"),
    // 每一帧更新时触发
    update: (anim: any) => {
      progressText.value = Math.round(anim.progress * 100).toString();
    },
    // 动画完成时触发
    complete: () => console.log("✅ 动画完成"),
  });
}

// ==================== 练习 4: 播放控制 ====================
let ctrlAnim: any = null;
function demo4_control() {
  // 先重置位置
  ctrlAnim?.cancel();
  ctrlAnim = animate(multiBoxRefs.value, {
    translateX: 300,
    duration: 2000,
    ease: "linear",
    autoplay: false, // 不自动播放，手动控制
  });
}
function ctrlPlay() {
  ctrlAnim?.play();
}
function ctrlPause() {
  ctrlAnim?.pause();
}
function ctrlReverse() {
  ctrlAnim?.reverse();
}
function ctrlRestart() {
  ctrlAnim?.restart();
}
function ctrlComplete() {
  ctrlAnim?.complete();
}

// ==================== 练习 5: 颜色动画 ====================
function demo5_color() {
  animate(colorRef.value!, {
    backgroundColor: ["#ff0055", "#00f0ff", "#ffaa00", "#ff0055"],
    duration: 3000,
    ease: "linear",
    loop: true,
  });
}

onMounted(() => {
  // 初始化：多目标元素
  multiBoxRefs.value = Array.from(document.querySelectorAll(".ctrl-box"));
});
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      01 - 基础动画
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">animate() 是 anime.js 的核心函数，掌握它就掌握了 80% 的用法。</p>

    <!-- 练习 1 -->
    <div class="test-section">
      <h3>练习 1: 最简单的动画</h3>
      <p class="mb-3 font-mono text-xs text-white/40">animate(target, { translateX, rotate, duration, ease })</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div
          ref="boxRef"
          class="anim-box h-6 w-fit px-3"
          style="background: rgba(255, 0, 85, 0.3); border: 1px solid #ff0055"
        >
          box
        </div>
        <button @click="demo1_basic"><Play></Play></button>
      </div>
      <button class="cyber-btn mt-3" @click="demo1_basic">播放动画</button>
      <div class="code-hint">animate(box, { translateX: 250, rotate: "1turn", duration: 800, ease: "inOutQuad" })</div>
    </div>

    <!-- 练习 2 -->
    <div class="test-section">
      <h3>练习 2: 多属性同时动画</h3>
      <p class="mb-3 font-mono text-xs text-white/40">位移 + 缩放 + 旋转 + 圆角，一条 animate 搞定</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div ref="box2Ref" class="anim-box" style="background: rgba(0, 240, 255, 0.3); border: 1px solid #00f0ff">
          box
        </div>
      </div>
      <button class="cyber-btn cyan mt-3" @click="demo2_multiProps">播放动画</button>
      <div class="code-hint">
        animate(box, { translateX: 200, translateY: -80, scale: 1.5, rotate: 360, borderRadius: "50%" })
      </div>
    </div>

    <!-- 练习 3 -->
    <div class="test-section">
      <h3>练习 3: 回调函数</h3>
      <p class="mb-3 font-mono text-xs text-white/40">begin / update / complete 三个回调，实时获取动画进度</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div ref="box3Ref" class="anim-box" style="background: rgba(255, 170, 0, 0.3); border: 1px solid #ffaa00">
          box
        </div>
        <span class="ml-4 font-mono text-xs text-[#ffaa00]">进度: {{ progressText }}%</span>
      </div>
      <button
        class="cyber-btn mt-3"
        style="border-color: rgba(255, 170, 0, 0.4); color: #ffaa00; background: rgba(255, 170, 0, 0.08)"
        @click="demo3_callbacks"
      >
        播放动画
      </button>
      <div class="code-hint">animate(box, { ..., begin, update(anim) { anim.progress }, complete })</div>
    </div>

    <!-- 练习 4 -->
    <div class="test-section">
      <h3>练习 4: 播放控制</h3>
      <p class="mb-3 font-mono text-xs text-white/40">
        play / pause / reverse / restart / complete —— 5 个核心控制方法
      </p>
      <div class="test-stage" style="justify-content: flex-start; min-height: 100px">
        <div
          ref="el => multiBoxRefs[0] = el as HTMLDivElement"
          class="ctrl-box anim-box"
          style="background: rgba(255, 0, 85, 0.3); border: 1px solid #ff0055"
        >
          1
        </div>
        <div
          ref="el => multiBoxRefs[1] = el as HTMLDivElement"
          class="ctrl-box anim-box"
          style="background: rgba(0, 240, 255, 0.3); border: 1px solid #00f0ff"
        >
          2
        </div>
        <div
          ref="el => multiBoxRefs[2] = el as HTMLDivElement"
          class="ctrl-box anim-box"
          style="background: rgba(255, 170, 0, 0.3); border: 1px solid #ffaa00"
        >
          3
        </div>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="cyber-btn" @click="demo4_control">创建 (autoplay:false)</button>
        <button class="cyber-btn" @click="ctrlPlay">▶ play</button>
        <button class="cyber-btn" @click="ctrlPause">⏸ pause</button>
        <button class="cyber-btn" @click="ctrlReverse">🔄 reverse</button>
        <button class="cyber-btn" @click="ctrlRestart">⏮ restart</button>
        <button class="cyber-btn cyan" @click="ctrlComplete">⏩ complete</button>
      </div>
      <div class="code-hint">
        const anim = animate(boxes, { translateX: 300, autoplay: false })\nanim.play() / .pause() / .reverse() /
        .restart() / .complete()
      </div>
    </div>

    <!-- 练习 5 -->
    <div class="test-section">
      <h3>练习 5: 颜色动画</h3>
      <p class="mb-3 font-mono text-xs text-white/40">anime.js 内置颜色插值，支持 hex / rgb / hsl，用数组做循环变色</p>
      <div class="test-stage">
        <div
          ref="colorRef"
          class="anim-box"
          style="width: 120px; height: 120px; border-radius: 12px; background: #ff0055"
        ></div>
      </div>
      <button class="cyber-btn mt-3" @click="demo5_color">播放循环变色</button>
      <div class="code-hint">animate(box, { backgroundColor: ["#ff0055", "#00f0ff", "#ffaa00"], loop: true })</div>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 核心知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">animate(target, params)</code>
          — 核心函数，返回动画实例
        </li>
        <li>
          <code class="text-[#00f0ff]">target</code>
          — CSS 选择器 / DOM 元素 / 元素数组 / NodeList
        </li>
        <li>
          <code class="text-[#00f0ff]">translateX/Y</code>
          — 简写，等价于 CSS transform，会自动合成 transform 字符串
        </li>
        <li>
          <code class="text-[#00f0ff]">autoplay: false</code>
          — 创建后不自动播放，用手动方法控制
        </li>
        <li>
          <code class="text-[#00f0ff]">loop: true / 数字</code>
          — 无限循环或指定次数
        </li>
        <li>
          <code class="text-[#00f0ff]">ease</code>
          — 缓动函数，决定动画节奏
        </li>
      </ul>
    </div>
  </div>
</template>
