<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { Menu, X, Github, Terminal } from 'lucide-vue-next';
import { PowerGlitch } from 'powerglitch';
import { animate } from 'animejs';

const NAV_ITEMS = [
  { label: '首页', href: '#home' },
  { label: '溯源', href: '#philosophy' },
  { label: '项目', href: '#projects' },
  { label: '技能', href: '#skills' },
];

const isScrolled = ref(false);
const isMobileOpen = ref(false);
const activeItem = ref('首页');
const logoRef = ref<HTMLDivElement | null>(null);

let stopLogo: (() => void) | null = null;

function handleScroll() {
  isScrolled.value = window.scrollY > 80;
}

function handleNavClick(e: MouseEvent, label: string, href: string) {
  e.preventDefault();
  activeItem.value = label;
  isMobileOpen.value = false;
  animate('body', { opacity: [1, 0.3, 1], duration: 300, easing: 'steps(3)' });
  setTimeout(() => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, 150);
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true });
  if (logoRef.value) {
    const r = PowerGlitch.glitch(logoRef.value, {
      playMode: 'hover',
      timing: { duration: 500, iterations: 1, easing: 'ease-in-out' },
      shake: { velocity: 8, amplitudeX: 0.1, amplitudeY: 0.1 },
      slice: { count: 4, velocity: 8, minHeight: 0.02, maxHeight: 0.15, hueRotate: true },
    });
    stopLogo = r.stopGlitch;
  }
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
  stopLogo?.();
});
</script>

<template>
  <nav
    :class="[
      'fixed top-0 left-0 right-0 z-50 transition-all duration-500',
      isScrolled ? 'glass-panel border-b' : 'bg-transparent'
    ]"
    :style="isScrolled ? { borderColor: 'rgba(255,0,85,0.3)', boxShadow: '0 0 10px rgba(255,0,85,0.3), 0 0 30px rgba(255,0,85,0.1)' } : {}"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <!-- Logo -->
        <div ref="logoRef" class="flex items-center gap-2 cursor-pointer select-none">
          <Terminal class="w-5 h-5 text-[#ff0055]" />
          <span
            class="font-mono text-sm font-bold tracking-[0.2em] uppercase text-white"
            style="text-shadow: 0 0 5px #ff0055, 0 0 10px #ff0055;"
          >CHEN.MO</span>
        </div>

        <!-- Desktop Nav -->
        <div class="hidden md:flex items-center gap-1">
          <a
            v-for="item in NAV_ITEMS"
            :key="item.label"
            :href="item.href"
            @click="(e: MouseEvent) => handleNavClick(e, item.label, item.href)"
            class="relative px-4 py-2 font-mono text-xs tracking-[0.15em] uppercase transition-all duration-300 group"
            :class="activeItem === item.label ? 'text-[#ff0055]' : 'text-white/70 hover:text-white'"
          >
            {{ item.label }}
            <span
              class="absolute bottom-0 left-1/2 -translate-x-1/2 h-[1px] bg-[#ff0055] transition-all duration-300"
              :class="activeItem === item.label ? 'w-3/4' : 'w-0 group-hover:w-1/2'"
              style="box-shadow: 0 0 5px #ff0055;"
            />
          </a>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            class="ml-4 flex items-center gap-2 px-3 py-1.5 border rounded font-mono text-xs text-[#00f0ff] hover:bg-[#00f0ff]/10 hover:border-[#00f0ff] transition-all duration-300"
            style="border-color: rgba(0,240,255,0.5); box-shadow: 0 0 5px rgba(0,240,255,0.2);"
          >
            <Github class="w-3.5 h-3.5" />
            <span>Github</span>
          </a>
        </div>

        <!-- Mobile Toggle -->
        <button @click="isMobileOpen = !isMobileOpen" class="md:hidden p-2 text-[#00f0ff]">
          <X v-if="isMobileOpen" class="w-5 h-5" />
          <Menu v-else class="w-5 h-5" />
        </button>
      </div>
    </div>

    <!-- Mobile Menu -->
    <div
      class="md:hidden glass-panel border-t transition-all duration-300 overflow-hidden"
      :class="isMobileOpen ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'"
      style="border-color: rgba(255,0,85,0.2);"
    >
      <div class="px-4 py-3 space-y-1">
        <a
          v-for="item in NAV_ITEMS"
          :key="item.label"
          :href="item.href"
          @click="(e: MouseEvent) => handleNavClick(e, item.label, item.href)"
          class="block px-4 py-3 font-mono text-sm tracking-wider uppercase transition-colors"
          :class="activeItem === item.label ? 'text-[#ff0055] bg-[rgba(255,0,85,0.05)]' : 'text-white/70 hover:text-white hover:bg-white/5'"
        >
          {{ item.label }}
        </a>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer" class="flex items-center gap-2 px-4 py-3 font-mono text-sm text-[#00f0ff]">
          <Github class="w-4 h-4" />
          <span>Github</span>
        </a>
      </div>
    </div>
  </nav>
</template>
