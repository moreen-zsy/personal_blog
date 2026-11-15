<script setup lang="ts">
/**
 * Anime.js 学习测试总览页
 * 按照官网文档顺序，展示所有测试模块的入口
 */
import AnimeTestLayout from "./AnimeTestLayout.vue";

const MODULES = [
  { path: "/test/anime/01-basic", emoji: "🎯", title: "基础动画", desc: "animate() 函数、targets、属性插值、播放控制" },
  { path: "/test/anime/02-timeline", emoji: "⏱️", title: "时间轴", desc: "createTimeline()、多动画编排、时间位置、标签" },
  { path: "/test/anime/03-keyframes", emoji: "🎬", title: "关键帧", desc: "多阶段动画、duration based、percentage based" },
  { path: "/test/anime/04-stagger", emoji: "🌊", title: "交错效果", desc: "stagger()、时间/值交错、网格交错、jitter" },
  { path: "/test/anime/05-draggable", emoji: "✋", title: "可拖拽", desc: "createDraggable()、吸附、弹簧回弹、边界约束" },
  { path: "/test/anime/06-easings", emoji: "📈", title: "缓动函数", desc: "内置缓动、贝塞尔、弹簧、阶梯、可视化对比" },
  { path: "/test/anime/07-svg", emoji: "🎨", title: "SVG 动画", desc: "morphTo、createDrawable、createMotionPath" },
  { path: "/test/anime/08-layout", emoji: "📦", title: "布局动画", desc: "createLayout()、FLIP、enterFrom/leaveTo" },
];
</script>

<template>
  <AnimeTestLayout>
    <div>
      <h1 class="text-3xl font-bold mb-2" style="color:#ff0055; text-shadow: 0 0 10px rgba(255,0,85,0.4);">
        Anime.js 实验室
      </h1>
      <p class="text-white/50 text-sm font-mono mb-10">
        每个模块都是一个可交互的练习页面，点击进入后动手操作，比看文档更有效。
      </p>

      <div class="grid gap-4">
        <a v-for="m in MODULES" :key="m.path" :href="m.path"
          @click.prevent="$router.push(m.path)"
          class="group block p-5 rounded-xl border transition-all duration-200 cursor-pointer no-underline"
          style="background: rgba(255,255,255,0.02); border-color: rgba(255,255,255,0.06);">
          <div class="flex items-start gap-4">
            <span class="text-2xl mt-0.5">{{ m.emoji }}</span>
            <div class="flex-1">
              <div class="font-semibold text-white group-hover:text-[#ff0055] transition-colors">
                {{ m.title }}
              </div>
              <div class="text-xs text-white/40 mt-1 font-mono">{{ m.desc }}</div>
            </div>
            <span class="text-white/20 group-hover:text-[#ff0055] transition-colors text-lg">→</span>
          </div>
        </a>
      </div>

      <div class="mt-12 p-5 rounded-xl border" style="background: rgba(0,240,255,0.02); border-color: rgba(0,240,255,0.1);">
        <div class="font-mono text-xs text-[#00f0ff] mb-2">💡 学习建议</div>
        <ul class="text-xs text-white/40 space-y-1.5 font-mono list-disc list-inside">
          <li>每个测试页面底部都有对应的源码提示，方便对照理解</li>
          <li>打开浏览器 DevTools Elements 面板，实时观察 CSS 属性变化</li>
          <li>修改代码中的参数值，立即看到不同效果</li>
          <li>建议按顺序从 01 开始，逐步深入</li>
        </ul>
      </div>
    </div>
  </AnimeTestLayout>
</template>
