<template>
    <div
        class="relative w-full h-8 overflow-hidden border-b"
        style="
            background: rgba(10, 10, 10, 0.95);
            border-color: rgba(255, 0, 85, 0.1);
        "
    >
        <div
            class="absolute inset-0 flex items-center whitespace-nowrap animate-binary"
        >
            <span
                class="font-mono text-[10px] tracking-wider mr-0"
                style="color: rgba(0, 240, 255, 0.3)"
                >{{ binaryText }}</span
            >
            <span
                class="font-mono text-[10px] tracking-wider"
                style="color: rgba(0, 240, 255, 0.3)"
                >{{ binaryText }}</span
            >
        </div>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { generateBinary } from "../../composables/animate/generateBinary";
import { animate } from "animejs";

const binaryText = ref("");
// footerRef拿到footer元素
interface Props {
    footerRef: HTMLElement | null;
}

const props = defineProps<Props>();

let observer: IntersectionObserver | null = null;
let intervalId: number | undefined;

onMounted(() => {
    binaryText.value = generateBinary(500);

    // 启动二进制刷新循环（始终运行，避免页面刷新时丢失效果）
    intervalId = window.setInterval(() => {
        binaryText.value = generateBinary(500);
    }, 100);

    // 如果 footerRef 已经存在，立即启动观察器；否则监听它何时出现
    const startObserver = (el: HTMLElement | null) => {
        if (!el || observer) return;
        observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        //animate
                        animate(el, {
                            opacity: [0, 1],
                            translateY: [30, 0],
                            duration: 800,
                            easing: "easeOutExpo",
                        });
                        observer?.disconnect();
                    }
                });
            },
            { threshold: 0.3 }
        );
        observer.observe(el);
    };

    if (props.footerRef) startObserver(props.footerRef);
});
// 清理循环器
onBeforeUnmount(() => {
    observer?.disconnect();
    if (intervalId !== undefined) {
        window.clearInterval(intervalId);
    }
});
</script>

<style scoped>
/* Binary ticker animation */
@keyframes binaryScroll {
    0% {
        transform: translateX(0);
    }
    100% {
        transform: translateX(-50%);
    }
}
.animate-binary {
    animation: binaryScroll 20s linear infinite;
}
</style>
