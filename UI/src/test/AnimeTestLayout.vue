<script setup lang="ts">
/**
 * anime.js 学习测试通用布局
 * 提供：侧边导航 + 内容区 + 深色赛博朋克主题
 */
import { ref, computed } from "vue";
import { useRoute } from "vue-router";

interface NavItem {
  path: string;
  label: string;
  emoji: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: "/test", label: "总览", emoji: "📋" },
  { path: "/test/anime/01-basic", label: "基础动画", emoji: "🎯" },
  { path: "/test/anime/02-timeline", label: "时间轴", emoji: "⏱️" },
  { path: "/test/anime/03-keyframes", label: "关键帧", emoji: "🎬" },
  { path: "/test/anime/04-stagger", label: "交错效果", emoji: "🌊" },
  { path: "/test/anime/05-draggable", label: "可拖拽", emoji: "✋" },
  { path: "/test/anime/06-easings", label: "缓动函数", emoji: "📈" },
  { path: "/test/anime/07-svg", label: "SVG动画", emoji: "🎨" },
  { path: "/test/anime/08-layout", label: "布局动画", emoji: "📦" },
];

const route = useRoute();
const currentPath = computed(() => route.path);
const sidebarOpen = ref(false);
</script>

<template>
  <div class="anime-test-layout">
    <!-- 顶部条 -->
    <header
      class="fixed top-0 right-0 left-0 z-50 flex h-12 items-center gap-3 px-4"
      style="
        background: rgba(5, 5, 5, 0.92);
        border-bottom: 1px solid rgba(255, 0, 85, 0.25);
        backdrop-filter: blur(12px);
      "
    >
      <button @click="sidebarOpen = !sidebarOpen" class="text-white/70 hover:text-white md:hidden">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12h18M3 6h18M3 18h18" />
        </svg>
      </button>
      <span class="font-mono text-xs tracking-[0.15em] uppercase" style="color: #ff0055; text-shadow: 0 0 8px #ff0055">
        Anime.js Lab
      </span>
      <div class="ml-auto font-mono text-[10px] text-white/40">v4.4.1</div>
    </header>

    <!-- 侧边栏 -->
    <aside :class="['sidebar', { open: sidebarOpen }]" @click="sidebarOpen = false">
      <nav class="h-full overflow-y-auto px-2 pt-14 pb-6">
        <div v-for="item in NAV_ITEMS" :key="item.path">
          <a
            :href="item.path"
            :class="['sidebar-link', { active: currentPath === item.path }]"
            @click.prevent="
              $router.push(item.path);
              sidebarOpen = false;
            "
          >
            <span class="mr-2">{{ item.emoji }}</span>
            {{ item.label }}
          </a>
        </div>
      </nav>
    </aside>

    <!-- 移动端遮罩 -->
    <div v-if="sidebarOpen" class="fixed inset-0 z-30 bg-black/50 md:hidden" @click="sidebarOpen = false" />

    <!-- 内容区 -->
    <main class="content-area">
      <slot />
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.anime-test-layout {
  min-height: 100vh;
  background: #050505;
  color: #e0e0e0;
  font-family: "Inter", sans-serif;
}

.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: 220px;
  background: rgba(10, 10, 10, 0.97);
  border-right: 1px solid rgba(255, 0, 85, 0.15);
  z-index: 40;
  transform: translateX(-100%);
  transition: transform 0.3s ease;
}
@media (min-width: 768px) {
  .sidebar {
    transform: translateX(0);
  }
}
.sidebar.open {
  transform: translateX(0);
}

.sidebar-link {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  margin: 2px 8px;
  border-radius: 6px;
  font-size: 13px;
  font-family: "JetBrains Mono", monospace;
  color: rgba(255, 255, 255, 0.55);
  text-decoration: none;
  transition: all 0.2s;
}
.sidebar-link:hover {
  color: #fff;
  background: rgba(255, 0, 85, 0.08);
}
.sidebar-link.active {
  color: #ff0055;
  background: rgba(255, 0, 85, 0.12);
  text-shadow: 0 0 8px rgba(255, 0, 85, 0.4);
}

.content-area {
  margin-top: 48px;
  margin-left: 0;
  padding: 32px 24px 64px;
  max-width: 900px;
}
@media (min-width: 768px) {
  .content-area {
    margin-left: 220px;
    padding: 40px 48px 80px;
  }
}

/* 全局测试区卡片 */
.test-section {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 28px;
  margin-bottom: 32px;
}
.test-section h3 {
  font-family: "JetBrains Mono", monospace;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #ff0055;
  text-shadow: 0 0 6px rgba(255, 0, 85, 0.3);
}
.test-stage {
  background: rgba(0, 0, 0, 0.4);
  border: 1px dashed rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  min-height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 16px;
  position: relative;
  overflow: hidden;
}

/* 通用按钮 */
.cyber-btn {
  font-family: "JetBrains Mono", monospace;
  font-size: 12px;
  padding: 6px 16px;
  border: 1px solid rgba(255, 0, 85, 0.4);
  border-radius: 6px;
  background: rgba(255, 0, 85, 0.08);
  color: #ff0055;
  cursor: pointer;
  transition: all 0.2s;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.cyber-btn:hover {
  background: rgba(255, 0, 85, 0.18);
  box-shadow: 0 0 12px rgba(255, 0, 85, 0.3);
}
.cyber-btn.cyan {
  border-color: rgba(0, 240, 255, 0.4);
  background: rgba(0, 240, 255, 0.08);
  color: #00f0ff;
}
.cyber-btn.cyan:hover {
  background: rgba(0, 240, 255, 0.18);
  box-shadow: 0 0 12px rgba(0, 240, 255, 0.3);
}
.cyber-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 方块 */
.anim-box {
  width: 56px;
  height: 56px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: "JetBrains Mono", monospace;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.7);
}

/* 源码提示 */
.code-hint {
  margin-top: 12px;
  padding: 12px 16px;
  background: rgba(0, 240, 255, 0.04);
  border: 1px solid rgba(0, 240, 255, 0.12);
  border-radius: 8px;
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  line-height: 1.7;
  color: rgba(0, 240, 255, 0.7);
  white-space: pre-wrap;
  overflow-x: auto;
}
</style>
