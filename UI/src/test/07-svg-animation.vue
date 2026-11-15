<script setup lang="ts">
/**
 * 07 - SVG 动画
 * 核心：draw 属性、路径变形、运动路径
 */
import { ref, onMounted } from "vue";
import { animate } from "animejs";

const drawPathRef = ref<SVGPathElement | null>(null);
const morphRef = ref<SVGGElement | null>(null);
const motionRef = ref<SVGPathElement | null>(null);
const motionDot = ref<HTMLDivElement | null>(null);
let motionAnimId = 0;

// ==================== 练习 1: 路径描边动画 ====================
function demo1_drawStroke() {
  if (!drawPathRef.value) return;
  const path = drawPathRef.value;
  const length = path.getTotalLength();

  path.style.strokeDasharray = `${length}`;
  path.style.strokeDashoffset = `${length}`;

  animate(path, {
    strokeDashoffset: [length, 0],
    duration: 2000,
    ease: "inOutQuad",
  });
}

// ==================== 练习 2: 形变动画 ====================
function demo2_morph() {
  if (!morphRef.value) return;
  animate(morphRef.value, {
    scale: [1, 1.3, 0.8, 1.1, 1],
    rotate: [0, 45, -30, 15, 0],
    duration: 1500,
    ease: "inOutBack",
  });
}

// ==================== 练习 3: SVG 元素属性动画 ====================
function demo3_svgElements() {
  animate(".svg-circle", {
    r: [5, 25, 10, 20],
    cx: [30, 90, 150, 210],
    cy: [30, 50, 20, 40],
    fill: ["#ff0055", "#00f0ff", "#ffaa00", "#00ff88"],
    duration: 2000,
    ease: "outExpo",
  });
}

// ==================== 练习 4: 沿路径运动 ====================
function demo4_motionPath() {
  if (!motionRef.value || !motionDot.value) return;
  cancelAnimationFrame(motionAnimId);

  const path = motionRef.value;
  const dot = motionDot.value;
  const length = path.getTotalLength();
  let progress = 0;

  function tick() {
    progress += 0.004;
    if (progress > 1) progress = 0;
    const point = path.getPointAtLength(progress * length);
    dot.style.transform = `translate(${point.x - 6}px, ${point.y - 6}px)`;
    motionAnimId = requestAnimationFrame(tick);
  }
  tick();
}

onMounted(() => {
  setTimeout(demo1_drawStroke, 500);
});
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      07 - SVG 动画
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">anime.js 可以直接动画 SVG 属性：路径描边、形变、运动路径。</p>

    <!-- 练习 1 -->
    <div class="test-section">
      <h3>练习 1: 路径描边动画</h3>
      <p class="mb-3 font-mono text-xs text-white/40">通过 strokeDashoffset 实现路径绘制效果</p>
      <div class="test-stage" style="justify-content: center">
        <svg width="300" height="80" viewBox="0 0 300 80">
          <path
            ref="drawPathRef"
            d="M10,40 C10,10 50,10 80,40 C110,70 150,70 180,40 C210,10 250,10 290,40"
            fill="none"
            stroke="#ff0055"
            stroke-width="3"
            stroke-linecap="round"
            style="filter: drop-shadow(0 0 4px #ff0055)"
          />
        </svg>
      </div>
      <button class="cyber-btn mt-3" @click="demo1_drawStroke">重新绘制</button>
      <div class="code-hint">
        path.style.strokeDasharray = length;\nanimate(path, { strokeDashoffset: [length, 0], duration: 2000 })
      </div>
    </div>

    <!-- 练习 2 -->
    <div class="test-section">
      <h3>练习 2: 形变动画</h3>
      <p class="mb-3 font-mono text-xs text-white/40">SVG 元素缩放 + 旋转产生形变效果</p>
      <div class="test-stage" style="justify-content: center">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <g ref="morphRef" transform-origin="60 60">
            <path
              d="M60,10 L75,45 L110,50 L82,75 L90,110 L60,92 L30,110 L38,75 L10,50 L45,45 Z"
              fill="rgba(0,240,255,0.3)"
              stroke="#00f0ff"
              stroke-width="2"
              style="filter: drop-shadow(0 0 4px #00f0ff)"
            />
          </g>
        </svg>
      </div>
      <button class="cyber-btn cyan mt-3" @click="demo2_morph">播放形变</button>
      <div class="code-hint">animate(star, { scale: [1, 1.3, 0.8, 1.1, 1], rotate: [0, 45, -30, 15, 0] })</div>
    </div>

    <!-- 练习 3 -->
    <div class="test-section">
      <h3>练习 3: SVG 基础属性动画</h3>
      <p class="mb-3 font-mono text-xs text-white/40">直接动画 SVG 属性：r, cx, cy, fill</p>
      <div class="test-stage" style="justify-content: center">
        <svg width="300" height="80" viewBox="0 0 300 80">
          <circle class="svg-circle" cx="30" cy="30" r="5" fill="#ff0055" />
          <circle class="svg-circle" cx="30" cy="30" r="5" fill="#00f0ff" />
          <circle class="svg-circle" cx="30" cy="30" r="5" fill="#ffaa00" />
          <circle class="svg-circle" cx="30" cy="30" r="5" fill="#00ff88" />
        </svg>
      </div>
      <button class="cyber-btn mt-3" @click="demo3_svgElements">播放 SVG 属性动画</button>
      <div class="code-hint">
        animate(".svg-circle", {\n r: [5, 25, 10, 20],\n cx: [30, 90, 150, 210],\n fill: ["#ff0055", "#00f0ff",
        "#ffaa00"]\n})
      </div>
    </div>

    <!-- 练习 4 -->
    <div class="test-section">
      <h3>练习 4: 沿路径运动</h3>
      <p class="mb-3 font-mono text-xs text-white/40">使用 getPointAtLength() 让元素沿 SVG 路径移动</p>
      <div class="test-stage" style="justify-content: center; position: relative">
        <svg width="300" height="120" viewBox="0 0 300 120">
          <path
            ref="motionRef"
            d="M20,60 C60,10 120,10 160,60 C200,110 260,110 280,60"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            stroke-width="2"
            stroke-dasharray="4,4"
          />
        </svg>
        <div
          ref="motionDot"
          class="absolute h-3 w-3 rounded-full"
          style="background: #ff0055; box-shadow: 0 0 8px #ff0055; pointer-events: none; top: 0; left: 0"
        ></div>
      </div>
      <button class="cyber-btn mt-3" @click="demo4_motionPath">开始运动</button>
      <div class="code-hint">
        const point = path.getPointAtLength(progress * length);\ndot.style.transform = `translate(${point.x}px,
        ${point.y}px)`;
      </div>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 SVG 动画知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">strokeDashoffset</code>
          — 控制路径绘制进度的核心属性
        </li>
        <li>
          <code class="text-[#00f0ff]">getTotalLength()</code>
          — 获取路径总长度
        </li>
        <li>
          <code class="text-[#00f0ff]">getPointAtLength(t)</code>
          — 获取路径上 t 处的坐标点
        </li>
        <li>
          SVG 属性如
          <code>r</code>
          、
          <code>cx</code>
          、
          <code>cy</code>
          、
          <code>fill</code>
          可直接动画
        </li>
        <li>transform-origin 对 SVG 元素很重要，决定旋转/缩放中心</li>
        <li>
          anime.js 的 SVG 工具：
          <code>morphTo</code>
          （路径形变）、
          <code>createDrawable</code>
          （描边）、
          <code>createMotionPath</code>
          （运动路径）
        </li>
      </ul>
    </div>
  </div>
</template>
