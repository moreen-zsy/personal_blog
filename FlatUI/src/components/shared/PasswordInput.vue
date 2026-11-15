<script setup lang="ts">
import { ref } from "vue";
import { Eye, EyeOff } from "@lucide/vue";
import { Input } from "@/components/ui/input";

/**
 * 密码输入框 + 显隐切换
 *
 * - inheritAttrs: false：vee-validate componentField（modelValue/事件）
 *   与外部 class 通过 $attrs 原样转发给内部 Input
 * - 仅切换 type，不干扰表单状态
 */
defineOptions({ inheritAttrs: false });

const visible = ref(false);
</script>

<template>
  <div class="relative">
    <Input v-bind="$attrs" :type="visible ? 'text' : 'password'" class="pr-11" />
    <button
      type="button"
      class="text-muted-foreground absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
      :aria-label="visible ? '隐藏密码' : '显示密码'"
      :title="visible ? '隐藏密码' : '显示密码'"
      @click="visible = !visible"
    >
      <EyeOff v-if="visible" class="size-4" aria-hidden="true" />
      <Eye v-else class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
