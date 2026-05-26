<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Github, Twitter, Mail, Terminal, Heart } from 'lucide-vue-next';
import { animate } from 'animejs';

const SOCIAL_LINKS = [
  { icon: Github, href: 'https://github.com', label: 'Github' },
  { icon: Twitter, href: 'https://twitter.com', label: 'Twitter' },
  { icon: Mail, href: 'mailto:chen@example.com', label: 'Email' },
];

const footerRef = ref<HTMLElement | null>(null);
const binaryText = ref('');

function generateBinary(length: number): string {
  let result = '';
  for (let i = 0; i < length; i++) result += Math.random() > 0.5 ? '1' : '0';
  return result;
}

onMounted(() => {
  binaryText.value = generateBinary(500);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && footerRef.value) {
        animate(footerRef.value, { opacity: [0, 1], translateY: [30, 0], duration: 800, easing: 'easeOutExpo' });
        observer.disconnect();
      }
    });
  }, { threshold: 0.3 });
  if (footerRef.value) observer.observe(footerRef.value);

  const interval = setInterval(() => {
    binaryText.value = generateBinary(500);
  }, 100);
});
</script>

<template>
  <footer ref="footerRef" class="relative w-full bg-[#050505] border-t overflow-hidden" style="border-color: rgba(255,0,85,0.15);">
    <!-- Binary ticker -->
    <div class="relative w-full h-8 overflow-hidden border-b" style="background: rgba(10,10,10,0.95); border-color: rgba(255,0,85,0.1);">
      <div class="absolute inset-0 flex items-center whitespace-nowrap animate-binary">
        <span class="font-mono text-[10px] tracking-wider mr-0" style="color: rgba(0,240,255,0.3);">{{ binaryText }}</span>
        <span class="font-mono text-[10px] tracking-wider" style="color: rgba(0,240,255,0.3);">{{ binaryText }}</span>
      </div>
    </div>

    <!-- Main footer content -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
        <!-- Brand -->
        <div class="flex flex-col items-center md:items-start gap-3">
          <div class="flex items-center gap-2">
            <Terminal class="w-5 h-5 text-[#ff0055]" />
            <span class="font-mono text-lg font-bold tracking-[0.2em] uppercase" style="color: #ff0055; text-shadow: 0 0 5px #ff0055, 0 0 10px #ff0055;">CHEN.MO</span>
          </div>
          <p class="text-xs text-white/40 font-mono text-center md:text-left">赛博空间建筑师 / 全栈开发工程师</p>
        </div>

        <!-- Links -->
        <div class="flex items-center justify-center gap-6">
          <a v-for="item in ['首页', '溯源', '项目', '技能']" :key="item"
            :href="'#' + (item === '首页' ? 'home' : item === '溯源' ? 'philosophy' : item)"
            class="font-mono text-xs text-white/50 hover:text-[#00f0ff] transition-colors duration-300 uppercase tracking-wider">
            {{ item }}
          </a>
        </div>

        <!-- Social -->
        <div class="flex items-center justify-center md:justify-end gap-4">
          <a v-for="link in SOCIAL_LINKS" :key="link.label" :href="link.href" target="_blank" rel="noopener noreferrer"
            class="w-10 h-10 rounded-sm border flex items-center justify-center text-white/50 hover:text-[#ff0055] hover:border-[#ff0055] transition-all duration-300"
            style="border-color: rgba(255,0,85,0.3);" :aria-label="link.label">
            <component :is="link.icon" class="w-4 h-4" />
          </a>
        </div>
      </div>

      <div class="my-8 h-[1px] w-full" style="background: linear-gradient(to right, transparent, rgba(255,0,85,0.2), transparent);" />

      <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-1 text-xs text-white/30 font-mono">
          <span>&copy; {{ new Date().getFullYear() }} CHEN.MO</span>
          <span class="mx-2" style="color: rgba(255,0,85,0.3);">|</span>
          <span class="flex items-center gap-1">Built with <Heart class="w-3 h-3 text-[#ff0055]" /> and Neon</span>
        </div>
        <div class="flex items-center gap-2 font-mono text-[10px] text-white/20">
          <span class="w-2 h-2 rounded-full bg-[#00f0ff] animate-pulse" />
          <span>SYSTEM ONLINE</span>
          <span class="mx-2" style="color: rgba(255,0,85,0.2);">|</span>
          <span style="color: rgba(0,240,255,0.6);">v2.0.7</span>
        </div>
      </div>
    </div>

    <!-- Bottom neon line -->
    <div class="absolute bottom-0 left-0 right-0 h-[1px]"
      style="background: linear-gradient(90deg, #ff0055, #00f0ff, #ffaa00, #ff0055); background-size: 200% 100%; animation: neonPulse 3s linear infinite;" />
  </footer>
</template>
