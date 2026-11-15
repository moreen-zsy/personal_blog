<template>
  <div class="flex h-screen w-screen flex-col items-center justify-center">
    <div class="flex flex-col items-center">
      <div class="text-3xl font-bold">ERROR</div>
      <div
        ref="notFound"
        class="neon-3d-pink -translate-x-1 -translate-y-1.25 text-6xl leading-loose font-black text-white md:text-9xl"
      >
        404
      </div>
      <div class="text-2xl font-bold">PAGE NOT FOUND</div>
    </div>
    <router-link
      to="/"
      class="mt-8 rounded-full border border-pink-500 px-6 py-2 text-pink-400 transition-colors hover:bg-pink-500/20"
    >
      返回首页
    </router-link>
    <button ref="sonner" type="button" class="mt-3 border px-6 py-2 text-3xl font-bold">sonner 体验</button>
  </div>
</template>

<script setup lang="ts">
/**
 * 页面未找到， 404页面。
 * 页面元素：
 * - ERROR
 * - 404
 * - PAGE NOT FOUND
 * - 返回首页- button
 */
import { PowerGlitch } from "powerglitch";
import { onMounted, onUnmounted, useTemplateRef } from "vue";
import { toast } from "vue-sonner";
import { readClipboard } from "../../lib/clipboard";

/**vue3.5+, 使用useTemplateRef专用API */
const notFound = useTemplateRef<HTMLElement>("notFound");
const sonner = useTemplateRef<HTMLElement>("sonner");
let controller: AbortController | null = null;

onMounted(() => {
  //abortController 在setup 顶层创建时， 它的signal 的 this 上下文与Vue 内部处理
  // 生命周期钩子的时机产生了冲突。
  controller = new AbortController();
  // 直接添加, 重新render 之后导致的Error 偏移。
  if (notFound.value) PowerGlitch.glitch(notFound.value);
  //
  sonner.value?.addEventListener(
    "click",
    () => {
      toast.info("测试sonner");
      toast.error("测试红色toast");
      readClipboard();
    },
    {
      passive: true,
      signal: controller.signal,
    }
  );
});
onUnmounted(() => {
  controller?.abort();
});
</script>

<style lang="css" module>
/**行高推荐使用无单位的数字 */
</style>
