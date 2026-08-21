<script setup lang="ts">
import { ref, onMounted } from "vue";
import { animate } from "animejs";

const SKILLS = [
  "React",
  "TypeScript",
  "Node.js",
  "Three.js",
  "WebGL",
  "GraphQL",
  "Rust",
  "Docker",
  "Next.js",
  "TailwindCSS",
  "PostgreSQL",
  "Redis",
  "WebSocket",
  "GSAP",
  "WebAssembly",
  "Python",
  "Go",
  "Kubernetes",
  "MongoDB",
  "Elasticsearch",
  "Figma",
  "Blender",
  "Unity",
  "C++",
  "CUDA",
];

const containerRef = ref<HTMLDivElement | null>(null);
const leftRef = ref<HTMLDivElement | null>(null);
const rightRef = ref<HTMLDivElement | null>(null);
const isReady = ref(false);

function getRandomNeonColor(): string {
  const colors = ["#ff0055", "#00f0ff", "#ffaa00"];
  return colors[Math.floor(Math.random() * colors.length)];
}

function createFragments(tag: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const rect = tag.getBoundingClientRect();
    const container = containerRef.value;
    if (!container) {
      resolve();
      return;
    }
    const tagColor = getRandomNeonColor();
    tag.style.opacity = "0.5";

    const fragments: HTMLDivElement[] = [];
    for (let i = 0; i < 12; i++) {
      const frag = document.createElement("div");
      frag.className = "tag-fragment";
      const w = Math.round(rect.width / 3);
      frag.style.cssText = `
        position: fixed; width: ${w}px; height: ${w}px; top: 0; left: 0;
        pointer-events: none; z-index: 10; border: 2px solid ${tagColor};
        background: ${tagColor}10; opacity: 0;
        transform: translate3d(${rect.left + rect.width / 2 - w / 2}px, ${rect.top + rect.height / 2 - w / 2}px, 0) scale(0);
      `;
      container.appendChild(frag);
      fragments.push(frag);
    }

    animate(fragments, {
      opacity: { from: 0, to: 1, duration: 100 },
      translateX: () => rect.left + (Math.random() - 0.5) * 40,
      translateY: () => rect.top + (Math.random() - 0.5) * 40,
      scale: { from: 0, to: 1, duration: 100 },
      duration: 400,
      easing: "easeOutQuad",
      onComplete: () => {
        fragments.forEach((f) => {
          try {
            f.remove();
          } catch {
            /* ignore */
          }
        });
        resolve();
      },
    });
  });
}

onMounted(() => {
  const container = containerRef.value;
  const left = leftRef.value;
  if (!container || !left) return;

  const tags = left.querySelectorAll<HTMLElement>(".kinetic-tag");
  if (tags.length === 0) return;

  const burstPromises = Array.from(tags).map((tag) => createFragments(tag));

  Promise.all(burstPromises).then(() => {
    container.style.pointerEvents = "all";
    isReady.value = true;
    animate(tags, {
      opacity: [0.5, 1],
      duration: 300,
      delay: (_el: unknown, i: number) => i * 20,
    });
  });

  // Left mouse repel
  const handleLeftMove = (e: MouseEvent) => {
    if (!isReady.value) return;
    const rect = left.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    tags.forEach((tag) => {
      const tr = tag.getBoundingClientRect();
      const tx = tr.left - rect.left + tr.width / 2;
      const ty = tr.top - rect.top + tr.height / 2;
      const dx = tx - mx,
        dy = ty - my;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 150) {
        const force = (1 - dist / 150) * 30;
        const angle = Math.atan2(dy, dx);
        tag.style.transform = `translate(${Math.cos(angle) * force}px, ${Math.sin(angle) * force}px)`;
      } else {
        tag.style.transform = "translate(0, 0)";
      }
    });
  };

  // Right mouse attract
  const handleRightMove = (e: MouseEvent) => {
    if (!isReady.value) return;
    const right = rightRef.value;
    if (!right) return;
    const rect = right.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const leftRect = left.getBoundingClientRect();
    tags.forEach((tag) => {
      const tr = tag.getBoundingClientRect();
      const tx = tr.left - leftRect.left + tr.width / 2;
      const ty = tr.top - leftRect.top + tr.height / 2;
      const dx = mx - tx,
        dy = my - ty;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 300) {
        const force = (1 - dist / 300) * 20;
        const angle = Math.atan2(dy, dx);
        tag.style.transform = `translate(${Math.cos(angle) * force}px, ${Math.sin(angle) * force}px)`;
      }
    });
  };

  left.addEventListener("mousemove", handleLeftMove);
  if (rightRef.value) {
    rightRef.value.addEventListener("mousemove", handleRightMove);
  }
});
</script>

<template>
  <section
    id="skills"
    ref="containerRef"
    class="relative min-h-screen w-full bg-[#050505] overflow-hidden"
    style="pointer-events: none"
  >
    <div class="absolute top-8 left-8 z-10">
      <h2
        class="text-3xl sm:text-4xl font-bold tracking-tight"
        style="
          color: #ff0055;
          text-shadow:
            0 0 5px #ff0055,
            0 0 10px #ff0055;
        "
      >
        技能矩阵
      </h2>
      <div class="mt-2 flex items-center gap-3">
        <div
          class="h-[1px] w-16 bg-[#00f0ff]"
          style="box-shadow: 0 0 5px #00f0ff"
        />
        <span
          class="font-mono text-xs text-[#00f0ff]/60 tracking-wider uppercase"
          >移动鼠标体验交互</span
        >
      </div>
    </div>

    <div class="flex h-screen w-full">
      <!-- Left side - tags -->
      <div
        ref="leftRef"
        class="relative w-1/2 h-full bg-[#0a0a0a] overflow-hidden"
        style="border-right: 1px solid rgba(255, 0, 85, 0.15)"
      >
        <span
          v-for="(skill, i) in SKILLS"
          :key="skill"
          class="kinetic-tag px-4 py-2 font-mono text-sm font-bold rounded-sm transition-transform duration-150"
          :style="{
            position: 'absolute',
            top: 15 + (i % 5) * 18 + Math.random() * 5 + '%',
            left: 10 + (i % 3) * 30 + Math.random() * 10 + '%',
            color:
              i % 3 === 0 ? '#ff0055' : i % 3 === 1 ? '#00f0ff' : '#ffaa00',
            border:
              '1px solid ' +
              (i % 3 === 0 ? '#ff0055' : i % 3 === 1 ? '#00f0ff' : '#ffaa00') +
              '40',
            background:
              (i % 3 === 0 ? '#ff0055' : i % 3 === 1 ? '#00f0ff' : '#ffaa00') +
              '10',
            textShadow:
              '0 0 5px ' +
              (i % 3 === 0 ? '#ff0055' : i % 3 === 1 ? '#00f0ff' : '#ffaa00'),
          }"
        >
          {{ skill }}
        </span>
      </div>

      <!-- Right side - interactive area -->
      <div
        ref="rightRef"
        class="relative w-1/2 h-full bg-[#050505] cursor-crosshair"
      >
        <div
          class="absolute inset-0 opacity-5"
          style="
            background-image:
              linear-gradient(rgba(0, 240, 255, 0.2) 1px, transparent 1px),
              linear-gradient(
                90deg,
                rgba(0, 240, 255, 0.2) 1px,
                transparent 1px
              );
            background-size: 40px 40px;
          "
        />
        <div class="absolute inset-0 flex items-center justify-center">
          <span
            class="font-mono text-xs text-white/10 tracking-[0.5em] uppercase rotate-90"
            >交互区域</span
          >
        </div>
      </div>
    </div>
  </section>
</template>
