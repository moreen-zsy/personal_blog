<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import InstancedFibers from "./InstancedFibers.vue";
import { PowerGlitch } from "powerglitch";

const titleRef = ref<HTMLHeadingElement | null>(null);
const subtitleRef = ref<HTMLDivElement | null>(null);
const metrics = ref({ nodes: 0, threat: 0, uptime: 0 });
let interval: ReturnType<typeof setInterval>;
let stopTitle: (() => void) | null = null;
let stopSub: (() => void) | null = null;

onMounted(() => {
  if (titleRef.value) {
    const r = PowerGlitch.glitch(titleRef.value, {
      playMode: "always",
      createContainers: true,
      hideOverflow: false,
      timing: { duration: 2000, iterations: Infinity, easing: "ease-in-out" },
      glitchTimeSpan: { start: 0.6, end: 0.8 },
      shake: { velocity: 5, amplitudeX: 0.1, amplitudeY: 0.1 },
      slice: {
        count: 3,
        velocity: 5,
        minHeight: 0.02,
        maxHeight: 0.15,
        hueRotate: true,
      },
    });
    stopTitle = r.stopGlitch;
  }

  if (subtitleRef.value) {
    const r = PowerGlitch.glitch(subtitleRef.value, {
      playMode: "always",
      timing: { duration: 3000, iterations: Infinity, easing: "ease-in-out" },
      glitchTimeSpan: { start: 0.7, end: 0.9 },
      shake: { velocity: 3, amplitudeX: 0.05, amplitudeY: 0.05 },
      slice: {
        count: 2,
        velocity: 3,
        minHeight: 0.02,
        maxHeight: 0.1,
        hueRotate: false,
      },
    });
    stopSub = r.stopGlitch;
  }

  interval = setInterval(() => {
    metrics.value = {
      nodes: Math.floor(12000 + Math.random() * 3000),
      threat: Math.floor(Math.random() * 100),
      uptime: parseFloat((99.9 + Math.random() * 0.09).toFixed(2)),
    };
  }, 2000);
});

onUnmounted(() => {
  clearInterval(interval);
  stopTitle?.();
  stopSub?.();
});
</script>

<template>
  <section
    id="home"
    class="relative w-full h-screen overflow-hidden bg-[#050505]"
  >
    <!-- Three.js Canvas -->
    <div class="absolute inset-0 z-0">
      <InstancedFibers />
    </div>

    <!-- Top edge neon line -->
    <div
      class="absolute top-0 left-0 right-0 h-[1px] bg-[#00f0ff] z-10 neon-pulse"
    />

    <!-- Glitch Title - bottom left -->
    <div
      class="absolute bottom-12 left-8 z-10"
      style="mix-blend-mode: difference"
    >
      <h1
        ref="titleRef"
        class="text-[10vw] font-bold leading-none tracking-[-2px] uppercase font-cyber"
        style="
          color: #ff0055;
          text-shadow:
            0 0 5px #ff0055,
            0 0 10px #ff0055,
            0 0 20px #ff0055,
            0 0 40px #ff0055;
        "
      >
        moreen
      </h1>
      <div
        ref="subtitleRef"
        class="mt-2 text-sm font-mono tracking-[0.3em] text-[#00f0ff] uppercase"
        style="text-shadow: 0 0 5px #00f0ff"
      >
        全栈开发工程师 / 赛博空间建筑师
      </div>
    </div>

    <!-- HUD Metrics - top right -->
    <div
      class="absolute top-6 right-8 z-10 flex flex-col gap-2 font-mono text-xs"
    >
      <div class="flex items-center gap-3">
        <span class="text-[#00f0ff] uppercase tracking-wider">在线节点</span>
        <span class="text-white tabular-nums">{{
          metrics.nodes.toLocaleString()
        }}</span>
      </div>
      <div class="flex items-center gap-3">
        <span class="text-[#ff0055] uppercase tracking-wider">威胁等级</span>
        <span class="text-[#ffaa00] tabular-nums">{{ metrics.threat }}%</span>
      </div>
      <div class="flex items-center gap-3">
        <span class="text-[#ffaa00] uppercase tracking-wider">系统运行</span>
        <span class="text-white tabular-nums">{{ metrics.uptime }}%</span>
      </div>
      <div
        class="h-[1px] w-full mt-1"
        style="background: rgba(255, 0, 85, 0.15)"
      />
    </div>
  </section>
</template>
