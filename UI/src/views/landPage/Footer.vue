<script setup lang="ts">
import { ref } from "vue";
import { Twitter, Mail, Terminal, Heart } from "lucide-vue-next";
import Github from "@/assets/icons/Github.vue";
import BinaryTicker from "@/views/landPage/BinaryTicker.vue";

const SOCIAL_LINKS = [
  { icon: Github, href: "https://github.com", label: "Github" },
  { icon: Twitter, href: "https://twitter.com", label: "Twitter" },
  { icon: Mail, href: "mailto:chen@example.com", label: "Email" },
];
// 定义一个Ref对象，绑定到元素上。footRef.value : HTMLElement,
//template 中value 自动解包传递出去的是value , 而不是ref对象
const footerRef = ref<HTMLElement | null>(null);
</script>

<template>
  <footer
    ref="footerRef"
    class="relative w-full overflow-hidden border-t bg-[#050505]"
    style="border-color: rgba(255, 0, 85, 0.15)"
  >
    <!-- Binary ticker -->
    <BinaryTicker :footer-ref="footerRef" />

    <!-- Main footer content -->
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 items-center gap-8 md:grid-cols-3">
        <!-- Brand -->
        <div class="flex flex-col items-center gap-3 md:items-start">
          <div class="flex items-center gap-2">
            <Terminal class="h-5 w-5 text-[#ff0055]" />
            <span
              class="font-mono text-lg font-bold tracking-[0.2em] uppercase"
              style="
                color: #ff0055;
                text-shadow:
                  0 0 5px #ff0055,
                  0 0 10px #ff0055;
              "
            >
              CHEN.MO
            </span>
          </div>
          <p class="text-center font-mono text-xs text-white/40 md:text-left">赛博空间建筑师 / 全栈开发工程师</p>
        </div>
        <!-- Links -->
        <div class="flex items-center justify-center gap-6">
          <a
            v-for="item in ['首页', '溯源', '项目', '技能']"
            :key="item"
            :href="'#' + (item === '首页' ? 'home' : item === '溯源' ? 'philosophy' : item)"
            class="font-mono text-xs tracking-wider text-white/50 uppercase transition-colors duration-300 hover:text-[#00f0ff]"
          >
            {{ item }}
          </a>
        </div>
        <!-- Social -->
        <div class="flex items-center justify-center gap-4 md:justify-end">
          <a
            v-for="link in SOCIAL_LINKS"
            :key="link.label"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
            class="flex h-10 w-10 items-center justify-center rounded-sm border text-white/50 transition-all duration-300 hover:border-[#ff0055] hover:text-[#ff0055]"
            style="border-color: rgba(255, 0, 85, 0.3)"
            :aria-label="link.label"
          >
            <component :is="link.icon" class="h-4 w-4" />
          </a>
        </div>
      </div>

      <div
        class="my-8 h-px w-full"
        style="background: linear-gradient(to right, transparent, rgba(255, 0, 85, 0.2), transparent)"
      />

      <div class="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div class="flex items-center gap-1 font-mono text-xs text-white/30">
          <span style="text-shadow: 0 -2px 1px red">&copy; {{ new Date().getFullYear() }} CHEN.MO</span>
          <span class="mx-2" style="color: rgba(255, 0, 85, 0.3)">|</span>
          <span class="flex items-center gap-1">
            Built with
            <Heart class="h-3 w-3 text-[#ff0055]" />
            and Neon
          </span>
        </div>
        <div class="flex items-center gap-2 font-mono text-[10px] text-white/20">
          <span class="h-2 w-2 animate-pulse rounded-full bg-[#00f0ff]" />
          <span>SYSTEM ONLINE</span>
          <span class="mx-2" style="color: rgba(255, 0, 85, 0.2)">|</span>
          <span style="color: rgba(0, 240, 255, 0.6)">v2.0.7</span>
        </div>
      </div>
    </div>

    <!-- Bottom neon硝基线 line -->
    <div
      class="absolute right-0 bottom-0 left-0 h-[1px]"
      style="
        background: linear-gradient(90deg, #ff0055, #00f0ff, #ffaa00, #ff0055);
        background-size: 200% 100%;
        animation: neonPulse 3s linear infinite;
      "
    />
  </footer>
</template>
