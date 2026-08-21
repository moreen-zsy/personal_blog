<template>
  <footer
    ref="footerRef"
    class="relative w-full bg-[#050505] border-t overflow-hidden"
    style="border-color: rgba(255, 0, 85, 0.15)"
  >
    <!-- Binary ticker -->
    <BinaryTicker :footer-ref="footerRef" />

    <!-- Main footer content -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
        <!-- Brand -->
        <div class="flex flex-col items-center md:items-start gap-3">
          <div class="flex items-center gap-2">
            <Terminal class="w-5 h-5 text-[#ff0055]" />
            <span
              class="font-mono text-lg font-bold tracking-[0.2em] uppercase"
              style="
                color: #ff0055;
                text-shadow:
                  0 0 5px #ff0055,
                  0 0 10px #ff0055;
              "
              >CHEN.MO</span
            >
          </div>
          <p class="text-xs text-white/40 font-mono text-center md:text-left">
            赛博空间建筑师 / 全栈开发工程师
          </p>
        </div>
        <!-- Links -->
        <div class="flex items-center justify-center gap-6">
          <a
            v-for="item in ['首页', '溯源', '项目', '技能']"
            :key="item"
            :href="
              '#' +
              (item === '首页' ? 'home' : item === '溯源' ? 'philosophy' : item)
            "
            class="font-mono text-xs text-white/50 hover:text-[#00f0ff] transition-colors duration-300 uppercase tracking-wider"
          >
            {{ item }}
          </a>
        </div>
        <!-- Social -->
        <div class="flex items-center justify-center md:justify-end gap-4">
          <a
            v-for="link in SOCIAL_LINKS"
            :key="link.label"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
            class="w-10 h-10 rounded-sm border flex items-center justify-center text-white/50 hover:text-[#ff0055] hover:border-[#ff0055] transition-all duration-300"
            style="border-color: rgba(255, 0, 85, 0.3)"
            :aria-label="link.label"
          >
            <component :is="link.icon" class="w-4 h-4" />
          </a>
        </div>
      </div>

      <!-- 背景线 -->
      <div
        class="my-8 h-px w-full"
        style="
          background: linear-gradient(
            to right,
            transparent,
            rgba(255, 0, 85, 0.2),
            transparent
          );
        "
      />

      <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-1 text-xs text-white/30 font-mono">
          <span style="text-shadow: 0 -2px 1px red"
            >&copy; {{ new Date().getFullYear() }} CHEN.MO</span
          >
          <span class="mx-2" style="color: rgba(255, 0, 85, 0.3)">|</span>
          <span class="flex items-center gap-1"
            >Built with <Heart class="w-3 h-3 text-[#ff0055]" /> and Neon</span
          >
        </div>
        <div
          class="flex items-center gap-2 font-mono text-[10px] text-white/20"
        >
          <span class="w-2 h-2 rounded-full bg-[#00f0ff] animate-pulse" />
          <span>SYSTEM ONLINE</span>
          <span class="mx-2" style="color: rgba(255, 0, 85, 0.2)">|</span>
          <span style="color: rgba(0, 240, 255, 0.6)">v2.0.7</span>
        </div>
      </div>
    </div>

    <!-- Bottom neon硝基线 line -->
    <div
      class="absolute bottom-0 left-0 right-0 h-[1px]"
      style="
        background: linear-gradient(90deg, #ff0055, #00f0ff, #ffaa00, #ff0055);
        background-size: 200% 100%;
        animation: neonPulse 3s linear infinite;
      "
    />
  </footer>
</template>
<script setup lang="ts">
import { onMounted, ref } from "vue";
import { Twitter, Mail, Terminal, Heart } from "lucide-vue-next";
import Github from "#/icons/Github.vue";
import BinaryTicker from "./binaryTicker.vue";
import { useQuery } from "@tanstack/vue-query";

const SOCIAL_LINKS = [
  { icon: Github, href: "https://github.com", label: "Github" },
  { icon: Twitter, href: "https://twitter.com", label: "Twitter" },
  { icon: Mail, href: "mailto:chen@example.com", label: "Email" },
];
// 定义一个Ref对象，绑定到元素上。footRef.value : HTMLElement,
//template 中value 自动解包传递出去的是value , 而不是ref对象
const footerRef = ref<HTMLElement | null>(null);

const { data, isLoading, isError, error, refetch } = useQuery({
  queryKey: ["health"],
  queryFn: () => {
    return fetch("");
  },
});
onMounted(() => {});
</script>
