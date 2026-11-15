<script setup lang="ts">
/**
 * 05 - 可拖拽 (Draggable)
 * 核心：createDraggable()、吸附、弹簧回弹、边界约束
 */
import { ref } from "vue";
import { animate, createDraggable } from "animejs";

const box1Ref = ref<HTMLDivElement | null>(null);
const box2Ref = ref<HTMLDivElement | null>(null);
const box3Ref = ref<HTMLDivElement | null>(null);

let drag1: any = null;
let drag2: any = null;
let drag3: any = null;

// ==================== 练习 1: 基本拖拽 ====================
function demo1_basic() {
  if (box1Ref.value && !drag1) {
    drag1 = createDraggable(box1Ref.value, {
      x: true,
      y: true,
    });
  }
}

// ==================== 练习 2: 吸附 + 边界 ====================
function demo2_snap() {
  if (box2Ref.value && !drag2) {
    drag2 = createDraggable(box2Ref.value, {
      x: {
        snap: 50, // 吸附到 50px 步长
      },
      y: {
        snap: 50,
      },
      container: box2Ref.value.parentElement as HTMLElement,
      containerFriction: 0.7,
      releaseStiffness: 120,
      releaseDamping: 20,
    });
  }
}

// ==================== 练习 3: 弹簧回弹 ====================
function demo3_spring() {
  if (box3Ref.value && !drag3) {
    drag3 = createDraggable(box3Ref.value, {
      x: true,
      y: true,
      container: box3Ref.value.parentElement as HTMLElement,
      releaseStiffness: 200, // 弹簧刚度
      releaseDamping: 15, // 阻尼
      releaseMass: 1,
      containerFriction: 0.5,
      releaseContainerFriction: 0.3,
    });
  }
}

function resetDraggable1() {
  drag1?.revert();
  drag1 = null;
}

function resetDraggable2() {
  drag2?.revert();
  drag2 = null;
}

function resetDraggable3() {
  drag3?.revert();
  drag3 = null;
}
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold" style="color: #ff0055; text-shadow: 0 0 8px rgba(255, 0, 85, 0.3)">
      05 - 可拖拽
    </h1>
    <p class="mb-8 font-mono text-xs text-white/40">createDraggable() 封装了完整的拖拽交互，支持吸附、弹簧、边界。</p>

    <!-- 练习 1 -->
    <div class="test-section">
      <h3>练习 1: 基本拖拽</h3>
      <p class="mb-3 font-mono text-xs text-white/40">点击「激活」后，方块可以被自由拖拽</p>
      <div
        class="test-stage"
        style="min-height: 150px; justify-content: flex-start; align-items: flex-start; padding: 20px"
      >
        <div
          ref="box1Ref"
          class="anim-box"
          style="background: rgba(255, 0, 85, 0.3); border: 1px solid #ff0055; cursor: grab; user-select: none"
        >
          拖我
        </div>
      </div>
      <div class="mt-3 flex gap-2">
        <button class="cyber-btn" @click="demo1_basic">激活拖拽</button>
        <button class="cyber-btn" style="opacity: 0.5" @click="resetDraggable1">重置</button>
      </div>
      <div class="code-hint">
        import { createDraggable } from "animejs";\n\ndraggable = createDraggable(el, { x: true, y: true });
      </div>
    </div>

    <!-- 练习 2 -->
    <div class="test-section">
      <h3>练习 2: 吸附 + 边界约束</h3>
      <p class="mb-3 font-mono text-xs text-white/40">snap: 50 → 释放后自动吸附到 50px 的网格点</p>
      <div
        class="test-stage"
        style="
          min-height: 200px;
          justify-content: flex-start;
          align-items: flex-start;
          padding: 20px;
          background-image:
            repeating-linear-gradient(
              0deg,
              transparent,
              transparent 49px,
              rgba(255, 255, 255, 0.04) 49px,
              rgba(255, 255, 255, 0.04) 50px
            ),
            repeating-linear-gradient(
              90deg,
              transparent,
              transparent 49px,
              rgba(255, 255, 255, 0.04) 49px,
              rgba(255, 255, 255, 0.04) 50px
            );
        "
      >
        <div
          ref="box2Ref"
          class="anim-box"
          style="background: rgba(0, 240, 255, 0.3); border: 1px solid #00f0ff; cursor: grab; user-select: none"
        >
          吸附
        </div>
      </div>
      <div class="mt-3 flex gap-2">
        <button class="cyber-btn cyan" @click="demo2_snap">激活吸附拖拽</button>
        <button class="cyber-btn" style="opacity: 0.5" @click="resetDraggable2">重置</button>
      </div>
      <div class="code-hint">
        createDraggable(el, {\n x: { snap: 50 },\n y: { snap: 50 },\n container: parentEl,\n containerFriction: 0.7,\n
        releaseStiffness: 120\n})
      </div>
    </div>

    <!-- 练习 3 -->
    <div class="test-section">
      <h3>练习 3: 弹簧回弹</h3>
      <p class="mb-3 font-mono text-xs text-white/40">释放后弹簧回弹到边界内，调整 stiffness/damping 感受不同弹性</p>
      <div
        class="test-stage"
        style="
          min-height: 200px;
          justify-content: flex-start;
          align-items: flex-start;
          padding: 20px;
          border: 2px dashed rgba(255, 170, 0, 0.2);
          border-radius: 12px;
        "
      >
        <div
          ref="box3Ref"
          class="anim-box"
          style="background: rgba(255, 170, 0, 0.3); border: 1px solid #ffaa00; cursor: grab; user-select: none"
        >
          弹簧
        </div>
      </div>
      <div class="mt-3 flex gap-2">
        <button
          class="cyber-btn"
          style="border-color: rgba(255, 170, 0, 0.4); color: #ffaa00; background: rgba(255, 170, 0, 0.08)"
          @click="demo3_spring"
        >
          激活弹簧拖拽
        </button>
        <button class="cyber-btn" style="opacity: 0.5" @click="resetDraggable3">重置</button>
      </div>
      <div class="code-hint">
        createDraggable(el, {\n x: true, y: true,\n container: parentEl,\n releaseStiffness: 200, //
        刚度（越大回弹越猛）\n releaseDamping: 15, // 阻尼（越大振荡越快衰减）\n releaseMass: 1\n})
      </div>
    </div>

    <!-- 知识总结 -->
    <div
      class="mt-8 rounded-xl border p-5"
      style="background: rgba(255, 0, 85, 0.03); border-color: rgba(255, 0, 85, 0.12)"
    >
      <div class="mb-3 font-mono text-xs text-[#ff0055]">📝 Draggable 核心知识点</div>
      <ul class="list-inside list-disc space-y-2 font-mono text-xs text-white/50">
        <li>
          <code class="text-[#00f0ff]">createDraggable(el, params)</code>
          — 创建拖拽实例
        </li>
        <li>
          <code class="text-[#00f0ff]">x / y</code>
          — 启用对应轴的拖拽
        </li>
        <li>
          <code class="text-[#00f0ff]">snap</code>
          — 吸附步长或函数
        </li>
        <li>
          <code class="text-[#00f0ff]">container</code>
          — 限制拖拽范围的容器
        </li>
        <li>
          <code class="text-[#00f0ff]">releaseStiffness / releaseDamping</code>
          — 弹簧回弹参数
        </li>
        <li>
          <code class="text-[#00f0ff]">dragThreshold</code>
          — 触发拖拽的最小位移
        </li>
      </ul>
    </div>
  </div>
</template>
