<script setup lang="ts">
/**
 * 02 - 时间轴 (Timeline)
 * 核心：createTimeline()、编排多动画、时间位置、label 标签
 */
import { ref, onMounted } from "vue";
import { animate, createTimeline } from "animejs";

const timelineStage = ref<HTMLDivElement | null>(null);
const labelStage = ref<HTMLDivElement | null>(null);
const syncStage = ref<HTMLDivElement | null>(null);

// ==================== 练习 1: 基本时间轴 ====================
let tl1: any = null;
function demo1_basicTimeline() {
  // 重置
  if (timelineStage.value) {
    timelineStage.value.querySelectorAll(".tl-box").forEach((el) => {
      (el as HTMLElement).style.cssText = "";
    });
  }

  tl1 = createTimeline();

  // 时间位置语法：
  // 0       → 绝对时间 0ms
  // 500     → 绝对时间 500ms
  // "-=200" → 相对上一个结束时间提前 200ms
  // "+=200" → 相对上一个结束时间延后 200ms

  tl1.add(
    {
      targets: ".tl-box-1",
      translateX: 250,
      duration: 800,
      ease: "outExpo",
    },
    0
  );

  tl1.add(
    {
      targets: ".tl-box-2",
      translateX: 250,
      duration: 800,
      ease: "outExpo",
    },
    400
  ); // 第 400ms 开始

  tl1.add(
    {
      targets: ".tl-box-3",
      translateX: 250,
      duration: 800,
      ease: "outExpo",
    },
    "-=400"
  ); // 相对上一个结束前提 400ms（即与 box-2 同时结束）
}

// ==================== 练习 2: Label 标签 ====================
function demo2_labels() {
  if (labelStage.value) {
    labelStage.value.querySelectorAll(".lbl-box").forEach((el) => {
      (el as HTMLElement).style.cssText = "";
    });
  }

  const tl = createTimeline();

  // label 可以给时间点起名字，后续用名字引用
  tl.add({ targets: ".lbl-1", translateX: 200, duration: 600 }, 0);
  tl.addLabel("phase1", 600); // 在 600ms 处创建标签 "phase1"

  tl.add({ targets: ".lbl-2", translateY: -100, duration: 400 }, "phase1");
  tl.add({ targets: ".lbl-3", scale: 1.5, duration: 500 }, "phase1+=100"); // 标签后 100ms
}

// ==================== 练习 3: 嵌套与同步 ====================
function demo3_nested() {
  if (syncStage.value) {
    syncStage.value.querySelectorAll(".sync-box").forEach((el) => {
      (el as HTMLElement).style.cssText = "";
    });
  }

  // 子时间轴
  const childTl = createTimeline();
  childTl.add({ targets: ".sync-a", translateX: 150, rotate: 90, duration: 600, ease: "outBack" });
  childTl.add({ targets: ".sync-a", translateY: -80, duration: 400 }, "-=200");

  // 主时间轴
  const mainTl = createTimeline();
  mainTl.add(childTl); // 嵌入子时间轴
  mainTl.add(
    {
      targets: ".sync-b",
      translateX: 150,
      scale: [0, 1.5, 1],
      duration: 800,
      ease: "outElastic(1, 0.6)",
    },
    "-=200"
  ); // 与子时间轴末尾重叠 200ms
}

onMounted(() => {
  // 空
});
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      02 - 时间轴
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">Timeline 是编排复杂动画序列的核心工具。</p>

    <!-- 练习 1 -->
    <div class="test-section">
      <h3>练习 1: 基本时间轴 — 时间位置</h3>
      <p class="mb-3 font-mono text-xs text-white/40">3 个方块依次出场，理解绝对时间 vs 相对时间</p>
      <div class="test-stage" style="justify-content: flex-start; flex-direction: column; gap: 8px">
        <div class="flex items-center gap-2">
          <span class="w-16 font-mono text-[10px] text-white/30">0ms</span>
          <div
            class="tl-box tl-box-1 anim-box"
            style="background: rgba(255, 0, 85, 0.3); border: 1px solid #ff0055; width: 48px; height: 36px"
          >
            1
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-16 font-mono text-[10px] text-white/30">400ms</span>
          <div
            class="tl-box tl-box-2 anim-box"
            style="background: rgba(0, 240, 255, 0.3); border: 1px solid #00f0ff; width: 48px; height: 36px"
          >
            2
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-16 font-mono text-[10px] text-white/30">-=400</span>
          <div
            class="tl-box tl-box-3 anim-box"
            style="background: rgba(255, 170, 0, 0.3); border: 1px solid #ffaa00; width: 48px; height: 36px"
          >
            3
          </div>
        </div>
      </div>
      <button class="cyber-btn mt-3" @click="demo1_basicTimeline">播放时间轴</button>
      <div class="code-hint">
        tl.add({ targets, translateX, duration }, position)\n// position: 0 | 400 | "-=400" | "+=200"
      </div>
    </div>

    <!-- 练习 2 -->
    <div class="test-section">
      <h3>练习 2: Label 标签</h3>
      <p class="mb-3 font-mono text-xs text-white/40">给时间点起名字，后续用名字引用，比算时间更直观</p>
      <div class="test-stage" style="justify-content: flex-start; flex-direction: column; gap: 8px">
        <div class="flex items-center gap-2">
          <span class="w-16 font-mono text-[10px] text-white/30">0ms</span>
          <div
            class="lbl-box lbl-1 anim-box"
            style="background: rgba(255, 0, 85, 0.3); border: 1px solid #ff0055; width: 48px; height: 36px"
          >
            A
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-16 font-mono text-[10px] text-white/30">label</span>
          <div
            class="lbl-box lbl-2 anim-box"
            style="background: rgba(0, 240, 255, 0.3); border: 1px solid #00f0ff; width: 48px; height: 36px"
          >
            B
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-16 font-mono text-[10px] text-white/30">+=100</span>
          <div
            class="lbl-box lbl-3 anim-box"
            style="background: rgba(255, 170, 0, 0.3); border: 1px solid #ffaa00; width: 48px; height: 36px"
          >
            C
          </div>
        </div>
      </div>
      <button class="cyber-btn mt-3" @click="demo2_labels">播放时间轴</button>
      <div class="code-hint">
        tl.addLabel("phase1", 600)\ntl.add({ targets }, "phase1") // 在标签处\nntl.add({ targets }, "phase1+=100") //
        标签后 100ms
      </div>
    </div>

    <!-- 练习 3 -->
    <div class="test-section">
      <h3>练习 3: 嵌套时间轴</h3>
      <p class="mb-3 font-mono text-xs text-white/40">子时间轴嵌入主时间轴，实现复杂编排</p>
      <div class="test-stage" style="justify-content: flex-start; gap: 16px">
        <div class="flex items-center gap-2">
          <span class="font-mono text-[10px] text-white/30">child:</span>
          <div
            class="sync-box sync-a anim-box"
            style="background: rgba(255, 0, 85, 0.3); border: 1px solid #ff0055; width: 48px; height: 36px"
          >
            A
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="font-mono text-[10px] text-white/30">main:</span>
          <div
            class="sync-box sync-b anim-box"
            style="background: rgba(0, 240, 255, 0.3); border: 1px solid #00f0ff; width: 48px; height: 36px"
          >
            B
          </div>
        </div>
      </div>
      <button class="cyber-btn mt-3" @click="demo3_nested">播放嵌套时间轴</button>
      <div class="code-hint">
        const childTl = createTimeline();\nchildTl.add({ targets: "A", ... });\nconst mainTl =
        createTimeline();\nmainTl.add(childTl); // 嵌入子时间轴
      </div>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 Timeline 核心知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">createTimeline()</code>
          — 创建空时间轴
        </li>
        <li>
          <code class="text-[#00f0ff]">tl.add(params, position)</code>
          — 添加动画到指定时间位置
        </li>
        <li>
          <code class="text-[#00f0ff]">tl.addLabel(name, time)</code>
          — 创建时间标签
        </li>
        <li>
          <code class="text-[#00f0ff]">position</code>
          — 绝对值 | 相对值 "-=N" "+=N" | 标签名 | "label+=N"
        </li>
        <li>子时间轴可嵌套，子动画的时间轴会被归一化</li>
        <li>Timeline 自身也有 play/pause/reverse/seek 等控制方法</li>
      </ul>
    </div>
  </div>
</template>
