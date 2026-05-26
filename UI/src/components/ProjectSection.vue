<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { animate } from 'animejs';
import { ExternalLink, Github, Zap, Shield, Globe, Cpu } from 'lucide-vue-next';

const PROJECTS = [
  { id: 1, title: 'NeuroLink 数据可视化平台', cover: '/project1.jpg', tags: ['React', 'Three.js', 'WebGL', 'D3.js'], description: '基于 WebGL 的实时大数据可视化引擎，支持百万级数据点的流畅渲染，提供交互式3D地球、热力图和网络拓扑图。', github: 'https://github.com', preview: 'https://example.com', icon: Globe, color: '#00f0ff' },
  { id: 2, title: 'Sentinel 安全监控系统', cover: '/project2.jpg', tags: ['Node.js', 'Rust', 'Redis', 'Kafka'], description: '分布式网络安全监控与威胁检测系统，实时分析网络流量，智能识别攻击模式，支持自动化防御响应。', github: 'https://github.com', preview: 'https://example.com', icon: Shield, color: '#ff0055' },
  { id: 3, title: 'CyberDeck 终端框架', cover: '/project1.jpg', tags: ['TypeScript', 'WebAssembly', 'GraphQL'], description: '下一代 Web 终端框架，提供赛博朋克风格的 UI 组件库，支持自定义着色器和实时特效渲染。', github: 'https://github.com', preview: 'https://example.com', icon: Cpu, color: '#ffaa00' },
  { id: 4, title: 'PulseNet 实时通信引擎', cover: '/abstract-cyber.jpg', tags: ['WebSocket', 'Go', 'Docker', 'Kubernetes'], description: '高性能实时通信中间件，支持百万并发连接，提供低延迟的消息推送和状态同步服务。', github: 'https://github.com', preview: 'https://example.com', icon: Zap, color: '#00f0ff' },
];

const sectionRef = ref<HTMLDivElement | null>(null);
const cardsRef = ref<HTMLDivElement[]>([]);

onMounted(() => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const valid = cardsRef.value.filter(Boolean);
        if (valid.length > 0) {
          animate(valid, {
            opacity: [0, 1], translateY: [60, 0], scale: [0.95, 1],
            duration: 800, delay: (_el: unknown, i: number) => i * 150, easing: 'easeOutExpo',
          });
        }
        observer.disconnect();
      }
    });
  }, { threshold: 0.2 });
  if (sectionRef.value) observer.observe(sectionRef.value);
});

function handleCardHover(e: MouseEvent, color: string) {
  const card = e.currentTarget as HTMLDivElement;
  animate(card, { translateY: -8, duration: 300, easing: 'easeOutCubic' });
  card.style.boxShadow = `0 0 20px ${color}40, 0 0 40px ${color}20`;
  card.style.borderColor = color;
  animate(card, { translateX: [0, -2, 2, -1, 1, 0], duration: 200, easing: 'steps(5)' });
}
function handleCardLeave(e: MouseEvent) {
  const card = e.currentTarget as HTMLDivElement;
  animate(card, { translateY: 0, duration: 300, easing: 'easeOutCubic' });
  card.style.boxShadow = 'none';
  card.style.borderColor = 'rgba(255,0,85,0.2)';
}
</script>

<template>
  <section id="projects" ref="sectionRef" class="relative min-h-screen w-full bg-[#050505] py-20 overflow-hidden">
    <div class="absolute inset-0 opacity-5"
      style="background-image: url(&quot;data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%2300f0ff' stroke-width='0.3'%3E%3Cpath d='M10 10h80v80h-80z'/%3E%3Cpath d='M30 10v80M50 10v80M70 10v80M10 30h80M10 50h80M10 70h80'/%3E%3C/g%3E%3C/svg%3E&quot;);" />

    <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="mb-16">
        <h2 class="text-4xl sm:text-5xl font-bold tracking-tight inline-block" style="color: #ff0055; text-shadow: 0 0 5px #ff0055, 0 0 10px #ff0055, 0 0 20px #ff0055;">
          实战档案
        </h2>
        <div class="mt-4 flex items-center gap-4">
          <div class="h-[1px] w-24 bg-[#ff0055]" style="box-shadow: 0 0 5px #ff0055;" />
          <span class="font-mono text-xs text-[#00f0ff] tracking-[0.2em] uppercase">项目展示区</span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        <div v-for="(project, index) in PROJECTS" :key="project.id"
          :ref="(el) => { if (el) cardsRef[index] = el as HTMLDivElement }"
          @mouseenter="(e: MouseEvent) => handleCardHover(e, project.color)"
          @mouseleave="handleCardLeave"
          class="group relative rounded-lg overflow-hidden cursor-pointer transition-all duration-300"
          style="background: rgba(10,10,10,0.9); border: 1px solid rgba(255,0,85,0.2);">

          <div class="relative h-48 sm:h-56 overflow-hidden">
            <img :src="project.cover" :alt="project.title" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" style="filter: brightness(0.7) contrast(1.1);" />
            <div class="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent" />
            <div class="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center" style="background: rgba(0,0,0,0.7); border: 1px solid v-bind('project.color'); box-shadow: 0 0 10px v-bind('project.color + '40'');">
              <component :is="project.icon" class="w-5 h-5" :style="{ color: project.color }" />
            </div>
          </div>

          <div class="p-5 space-y-4">
            <h3 class="text-lg font-bold font-mono tracking-wide" :style="{ color: project.color }">{{ project.title }}</h3>
            <div class="flex flex-wrap gap-2">
              <span v-for="tag in project.tags" :key="tag" class="px-2 py-0.5 text-[10px] font-mono rounded-sm"
                :style="{ color: project.color, border: '1px solid ' + project.color + '40', background: project.color + '10' }">
                {{ tag }}
              </span>
            </div>
            <p class="text-sm text-white/60 leading-relaxed">{{ project.description }}</p>
            <div class="flex gap-3 pt-2">
              <a :href="project.github" target="_blank" rel="noopener noreferrer" @click.stop
                class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border rounded-sm transition-all duration-300 hover:bg-white/5"
                :style="{ color: project.color, borderColor: project.color + '40' }">
                <Github class="w-3.5 h-3.5" /><span>源码</span>
              </a>
              <a :href="project.preview" target="_blank" rel="noopener noreferrer" @click.stop
                class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border rounded-sm transition-all duration-300 hover:bg-white/5"
                :style="{ color: project.color, borderColor: project.color + '40' }">
                <ExternalLink class="w-3.5 h-3.5" /><span>预览</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
