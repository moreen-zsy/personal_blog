<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { animate, createTimeline } from "animejs";
import { PowerGlitch } from "powerglitch";

const TECH_TAGS = [
  "React",
  "TypeScript",
  "Node.js",
  "Three.js",
  "WebGL",
  "GraphQL",
  "Rust",
  "Docker",
  "Kubernetes",
  "WebAssembly",
  "Next.js",
  "TailwindCSS",
  "PostgreSQL",
  "Redis",
  "WebSocket",
  "GSAP",
  "Anime.js",
  "Figma",
  "Git",
  "CI/CD",
];

const PHILOSOPHY_TEXTS = [
  "我相信代码是一种现代巫术",
  "每一行代码都在重写现实的底层逻辑",
  "从硅基芯片到神经网络，我在数字世界中构建秩序",
  "全栈开发不只是技术栈的堆叠，而是系统思维的极致体现",
  "我用 TypeScript 的类型系统编织确定性",
  "用 WebGL 的着色器绘制梦境",
  "用 Node.js 的事件循环编排异步交响乐",
  "在赛博空间，每一次编译都是一次创世",
];

const titleRef = ref<HTMLHeadingElement | null>(null);
const textRefs = ref<HTMLParagraphElement[]>([]);
const tagsRef = ref<HTMLDivElement | null>(null);
const avatarRef = ref<HTMLDivElement | null>(null);
const typedText = ref("");

onMounted(() => {
  // Avatar glitch
  if (avatarRef.value) {
    PowerGlitch.glitch(avatarRef.value, {
      playMode: "always",
      timing: { duration: 4000, iterations: Infinity, easing: "ease-in-out" },
      glitchTimeSpan: { start: 0.5, end: 0.7 },
      shake: { velocity: 2, amplitudeX: 0.05, amplitudeY: 0.05 },
      slice: {
        count: 2,
        velocity: 2,
        minHeight: 0.01,
        maxHeight: 0.08,
        hueRotate: true,
      },
    });
  }

  // Entrance animations
  const tl = createTimeline({ easing: "easeOutExpo" });

  if (titleRef.value) {
    tl.add(titleRef.value, {
      opacity: [0, 1],
      translateY: [50, 0],
      filter: ["blur(20px)", "blur(0px)"],
      duration: 1500,
    });
  }

  const validTexts = textRefs.value.filter(Boolean);
  if (validTexts.length > 0) {
    tl.add(
      validTexts,
      {
        opacity: [0, 1],
        translateY: [30, 0],
        filter: ["blur(10px) brightness(30%)", "blur(0px) brightness(100%)"],
        duration: 800,
        delay: (_el: unknown, i: number) => i * 100,
      },
      "-=800",
    );
  }

  if (tagsRef.value) {
    tl.add(
      tagsRef.value.children,
      {
        opacity: [0, 1],
        translateY: [20, 0],
        scale: [0.8, 1],
        duration: 400,
        delay: (_el: unknown, i: number) => i * 30,
        easing: "easeOutBack",
      },
      "-=400",
    );
  }

  // Typewriter
  const texts = [
    "构建数字世界的秩序...",
    "在赛博空间中编写命运...",
    "全栈架构师 | 视觉黑客",
  ];
  let textIdx = 0,
    charIdx = 0,
    deleting = false,
    stopped = false;
  function tick() {
    if (stopped) return;
    const cur = texts[textIdx];
    if (!deleting) {
      typedText.value = cur.substring(0, charIdx + 1);
      charIdx++;
      if (charIdx === cur.length) {
        deleting = true;
        setTimeout(tick, 1500);
        return;
      }
    } else {
      typedText.value = cur.substring(0, charIdx - 1);
      charIdx--;
      if (charIdx === 0) {
        deleting = false;
        textIdx = (textIdx + 1) % texts.length;
      }
    }
    setTimeout(tick, deleting ? 50 : 100 + Math.random() * 50);
  }
  const timer = setTimeout(tick, 500);

  onUnmounted(() => {
    stopped = true;
    clearTimeout(timer);
    tl.pause();
  });
});

function handleTagHover(e: MouseEvent) {
  const target = e.currentTarget as HTMLSpanElement;
  animate(target, {
    translateX: [0, -2, 2, -1, 1, 0],
    duration: 200,
    easing: "steps(5)",
  });
  target.style.boxShadow = "0 0 10px currentColor, 0 0 20px currentColor";
  target.style.color = "#ff0055";
}
function handleTagLeave(e: MouseEvent) {
  const target = e.currentTarget as HTMLSpanElement;
  target.style.boxShadow = "none";
  target.style.color = "#00f0ff";
}
</script>

<template>
  <section
    id="philosophy"
    class="relative min-h-screen w-full flex flex-col items-center justify-center bg-[#050505] py-20 overflow-hidden"
  >
    <!-- Circuit board texture -->
    <div
      class="absolute inset-0 opacity-10"
      style="
        background-image: url(&quot;data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg stroke='%2300f0ff' stroke-width='0.5'%3E%3Cpath d='M30 0v60M0 30h60M15 0v60M45 0v60M0 15h60M0 45h60'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E&quot;);
      "
    />

    <!-- Left pink indicator line -->
    <div
      class="absolute left-4 top-1/2 -translate-y-1/2 w-[3px] h-40 bg-[#ff0055] hidden lg:block"
      style="box-shadow: 0 0 10px #ff0055"
    />

    <div
      class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-12 items-center w-full"
    >
      <!-- Avatar -->
      <div class="flex justify-center lg:justify-start">
        <div
          ref="avatarRef"
          class="relative w-48 h-48 sm:w-64 sm:h-64 rounded-full overflow-hidden"
          style="
            box-shadow:
              0 0 20px #00f0ff,
              0 0 40px rgba(0, 240, 255, 0.3),
              inset 0 0 30px rgba(0, 240, 255, 0.1);
            border: 2px solid #00f0ff;
          "
        >
          <img
            src="/avatar.jpg"
            alt="moreen"
            class="w-full h-full object-cover"
            style="filter: contrast(1.2) brightness(0.8)"
          />
          <div
            class="absolute inset-0 pointer-events-none"
            style="
              background: repeating-linear-gradient(
                0deg,
                transparent,
                transparent 2px,
                rgba(0, 240, 255, 0.05) 2px,
                rgba(0, 240, 255, 0.05) 4px
              );
            "
          />
        </div>
      </div>

      <!-- Center content -->
      <div class="lg:col-span-2 space-y-8">
        <h2
          ref="titleRef"
          class="text-4xl sm:text-5xl font-bold tracking-tight"
          style="
            color: #ff0055;
            text-shadow:
              0 0 5px #ff0055,
              0 0 10px #ff0055,
              0 0 20px #ff0055;
          "
        >
          溯源协议
        </h2>

        <div class="font-mono text-sm text-[#00f0ff] h-6">
          <span>{{ typedText }}</span>
          <span
            class="inline-block w-[2px] h-4 bg-[#00f0ff] ml-1 animate-pulse"
          />
        </div>

        <div class="space-y-4">
          <p
            v-for="(text, i) in PHILOSOPHY_TEXTS"
            :key="i"
            ref="(el) => { if (el) textRefs[i] = el as HTMLParagraphElement }"
            class="text-sm sm:text-base leading-relaxed text-white/80"
            style="
              border-left: 2px solid rgba(255, 0, 85, 0.3);
              padding-left: 12px;
            "
          >
            {{ text }}
          </p>
        </div>
      </div>
    </div>

    <!-- Tech Stack Tag Cloud -->
    <div
      class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 w-full"
    >
      <h3
        class="text-lg font-bold font-mono tracking-[0.2em] uppercase text-[#ffaa00] mb-6"
        style="text-shadow: 0 0 5px #ffaa00"
      >
        技术栈矩阵
      </h3>
      <div ref="tagsRef" class="flex flex-wrap gap-3">
        <span
          v-for="tag in TECH_TAGS"
          :key="tag"
          @mouseenter="handleTagHover"
          @mouseleave="handleTagLeave"
          class="px-4 py-2 border rounded-sm font-mono text-xs text-[#00f0ff] cursor-pointer transition-all duration-300 hover:border-[#ff0055] hover:text-[#ff0055]"
          style="
            border-color: rgba(0, 240, 255, 0.4);
            text-shadow: 0 0 5px rgba(0, 240, 255, 0.5);
            background: rgba(0, 240, 255, 0.05);
          "
        >
          {{ tag }}
        </span>
      </div>
    </div>
  </section>
</template>
