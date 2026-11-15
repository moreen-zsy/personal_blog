<script setup lang="ts">
/**
 * 06 - 缓动函数 (Easings) 可视化
 * 核心：内置缓动对比、贝塞尔、弹簧、阶梯
 */
import { ref, onMounted, nextTick } from "vue";
import { animate } from "animejs";

const EASINGS = [
  { name: "linear", label: "匀速" },
  { name: "easeInQuad", label: "二次加速" },
  { name: "easeOutQuad", label: "二次减速" },
  { name: "easeInOutQuad", label: "二次加减速" },
  { name: "easeInCubic", label: "三次加速" },
  { name: "easeOutCubic", label: "三次减速" },
  { name: "easeInOutCubic", label: "三次加减速" },
  { name: "easeInExpo", label: "指数加速" },
  { name: "easeOutExpo", label: "指数减速" },
  { name: "easeInOutExpo", label: "指数加减速" },
  { name: "easeOutBack", label: "回弹出" },
  { name: "easeOutElastic", label: "弹性出" },
  { name: "easeOutBounce", label: "弹跳出" },
  { name: "easeInOutBack", label: "回弹加减速" },
  { name: "easeInOutElastic", label: "弹性加减速" },
  { name: "easeInOutBounce", label: "弹跳加减速" },
];

// canvas 用于绘制缓动曲线
const canvasRefs = ref<HTMLCanvasElement[]>([]);
const isPlaying = ref(false);

function drawCurve(canvas: HTMLCanvasElement, easing: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const pad = 10;

  ctx.clearRect(0, 0, W, H);

  // 背景网格
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 4; i++) {
    const x = pad + (i / 4) * (W - 2 * pad);
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, H - pad);
    ctx.stroke();
    const y = pad + (i / 4) * (H - 2 * pad);
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(W - pad, y);
    ctx.stroke();
  }

  // 线性参考线
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pad, H - pad);
  ctx.lineTo(W - pad, pad);
  ctx.stroke();
  ctx.setLineDash([]);

  // 采样绘制缓动曲线
  const steps = 100;
  ctx.strokeStyle = "#ff0055";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#ff0055";
  ctx.shadowBlur = 6;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // 模拟 ease 值（近似）
    let val = t;
    if (easing === "linear") val = t;
    else if (easing === "easeInQuad") val = t * t;
    else if (easing === "easeOutQuad") val = t * (2 - t);
    else if (easing === "easeInOutQuad") val = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    else if (easing === "easeInCubic") val = t * t * t;
    else if (easing === "easeOutCubic") val = --t * t * t + 1;
    else if (easing === "easeInOutCubic") val = t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
    else if (easing === "easeInExpo") val = t === 0 ? 0 : Math.pow(2, 10 * (t - 1));
    else if (easing === "easeOutExpo") val = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    else if (easing === "easeInOutExpo")
      val = t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
    else if (easing === "easeOutBack") {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      val = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    } else if (easing === "easeOutElastic")
      val = t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    else if (easing === "easeOutBounce") {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (t < 1 / d1) val = n1 * t * t;
      else if (t < 2 / d1) val = n1 * (t -= 1.5 / d1) * t + 0.75;
      else if (t < 2.5 / d1) val = n1 * (t -= 2.25 / d1) * t + 0.9375;
      else val = n1 * (t -= 2.625 / d1) * t + 0.984375;
    } else if (easing === "easeInOutBack") {
      const c1 = 1.70158;
      const c2 = c1 * 1.525;
      val =
        t < 0.5
          ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
          : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
    } else if (easing === "easeInOutElastic")
      val =
        t === 0
          ? 0
          : t === 1
            ? 1
            : t < 0.5
              ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * ((2 * Math.PI) / 4.5))) / 2
              : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * ((2 * Math.PI) / 4.5))) / 2 + 1;
    else if (easing === "easeInOutBounce") {
      const n1 = 7.5625;
      const d1 = 2.75;
      let v;
      if (t < 0.5) v = (1 - (1 - 2 * t)) / 2;
      else v = (1 + (2 * t - 1)) / 2;
      if (v < 1 / d1) val = (n1 * v * v) / 2;
      else if (v < 2 / d1) val = (n1 * (v -= 1.5 / d1) * v + 0.75) / 2;
      else if (v < 2.5 / d1) val = (n1 * (v -= 2.25 / d1) * v + 0.9375) / 2;
      else val = (n1 * (v -= 2.625 / d1) * v + 0.984375) / 2;
    }

    const x = pad + t * (W - 2 * pad);
    const y = H - pad - val * (H - 2 * pad);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawAllCurves() {
  nextTick(() => {
    canvasRefs.value.forEach((canvas, i) => {
      if (canvas) drawCurve(canvas, EASINGS[i].name);
    });
  });
}

// ==================== 对比动画 ====================
function playComparison() {
  isPlaying.value = true;
  // 每行一个方块，同时播放，不同缓动
  const els = document.querySelectorAll(".easing-box");
  els.forEach((el, i) => {
    (el as HTMLElement).style.transform = "translateX(0)";
  });

  setTimeout(() => {
    els.forEach((el, i) => {
      animate(el as HTMLElement, {
        translateX: 300,
        duration: 1500,
        ease: EASINGS[i].name,
      });
    });
  }, 100);
}

function resetComparison() {
  isPlaying.value = false;
  const els = document.querySelectorAll(".easing-box");
  els.forEach((el) => {
    animate(el as HTMLElement, {
      translateX: 0,
      duration: 400,
      ease: "outExpo",
    });
  });
}

// ==================== 弹簧缓动 ====================
const springMass = ref(1);
const springStiffness = ref(100);
const springDamping = ref(10);
const springRef = ref<HTMLDivElement | null>(null);

function playSpring() {
  if (!springRef.value) return;
  animate(springRef.value, {
    translateX: 300,
    ease: `spring(${springMass.value}, ${springStiffness.value}, ${springDamping.value}, 0)`,
    duration: 2000,
  });
}

onMounted(() => {
  drawAllCurves();
});
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      06 - 缓动函数
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">缓动决定动画的节奏感，选对缓动 = 动画的灵魂。</p>

    <!-- 缓动曲线图 -->
    <div class="test-section">
      <h3>16 种内置缓动曲线</h3>
      <div class="grid grid-cols-4 gap-3 sm:grid-cols-6">
        <div v-for="(e, i) in EASINGS" :key="e.name" class="text-center">
          <canvas
            :ref="
              (el) => {
                if (el) canvasRefs[i] = el as HTMLCanvasElement;
              }
            "
            :width="100"
            :height="80"
            class="mb-1 rounded border border-white/5"
            style="background: rgba(0, 0, 0, 0.3)"
          />
          <div class="truncate font-mono text-[9px] text-white/50">{{ e.name }}</div>
        </div>
      </div>
    </div>

    <!-- 对比动画 -->
    <div class="test-section">
      <h3>对比播放 — 同时出发，不同节奏</h3>
      <div class="test-stage" style="flex-direction: column; gap: 4px; padding: 12px 16px">
        <div v-for="(e, i) in EASINGS" :key="e.name" class="flex w-full items-center gap-2">
          <span class="w-24 shrink-0 text-right font-mono text-[9px] text-white/30">{{ e.name }}</span>
          <div
            class="easing-box h-3 rounded-sm"
            :style="{ background: `hsl(${i * 22}, 70%, 50%)`, width: '24px' }"
          ></div>
        </div>
      </div>
      <div class="mt-3 flex gap-2">
        <button class="cyber-btn" @click="playComparison">播放对比</button>
        <button class="cyber-btn" style="opacity: 0.5" @click="resetComparison">重置</button>
      </div>
    </div>

    <!-- 弹簧缓动调节 -->
    <div class="test-section">
      <h3>弹簧缓动 — 实时调参</h3>
      <p class="mb-3 font-mono text-xs text-white/40">拖动滑块感受不同弹簧参数的效果</p>
      <div class="test-stage" style="justify-content: flex-start">
        <div
          ref="springRef"
          class="anim-box"
          style="background: rgba(255, 170, 0, 0.3); border: 1px solid #ffaa00; width: 48px; height: 36px"
        >
          弹簧
        </div>
      </div>
      <div class="mt-3 flex flex-wrap gap-4">
        <label class="font-mono text-xs text-white/50">
          mass: {{ springMass }}
          <input type="range" v-model.number="springMass" min="0.1" max="5" step="0.1" class="ml-1 w-24" />
        </label>
        <label class="font-mono text-xs text-white/50">
          stiffness: {{ springStiffness }}
          <input type="range" v-model.number="springStiffness" min="10" max="500" step="10" class="ml-1 w-24" />
        </label>
        <label class="font-mono text-xs text-white/50">
          damping: {{ springDamping }}
          <input type="range" v-model.number="springDamping" min="1" max="50" step="1" class="ml-1 w-24" />
        </label>
      </div>
      <button
        class="cyber-btn mt-3"
        style="border-color: rgba(255, 170, 0, 0.4); color: #ffaa00; background: rgba(255, 170, 0, 0.08)"
        @click="playSpring"
      >
        播放弹簧
      </button>
      <div class="code-hint">
        ease: `spring(${springMass}, ${springStiffness}, ${springDamping}, 0)`\n// mass=质量, stiffness=刚度,
        damping=阻尼, velocity=初始速度
      </div>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 缓动函数知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">linear</code>
          — 匀速，适合进度条
        </li>
        <li>
          <code class="text-[#00f0ff]">easeIn/Out/InOut + Quad/Cubic/Expo</code>
          — 标准缓动族
        </li>
        <li>
          <code class="text-[#00f0ff]">easeOutBack</code>
          — 回弹出，有"冲过头再回来"的感觉
        </li>
        <li>
          <code class="text-[#00f0ff]">easeOutElastic</code>
          — 弹簧效果，适合弹性交互
        </li>
        <li>
          <code class="text-[#00f0ff]">easeOutBounce</code>
          — 弹跳，适合落地效果
        </li>
        <li>
          <code class="text-[#00f0ff]">spring(mass, stiffness, damping, velocity)</code>
          — 物理弹簧
        </li>
        <li>
          <code class="text-[#00f0ff]">cubic-bezier(x1,y1,x2,y2)</code>
          — 自定义贝塞尔曲线
        </li>
        <li>
          <code class="text-[#00f0ff]">steps(n)</code>
          — 阶梯缓动，离散效果
        </li>
      </ul>
    </div>
  </div>
</template>
