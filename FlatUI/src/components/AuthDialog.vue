<script setup lang="ts">
import { ref } from "vue";
import AuthForm from "@/components/AuthForm.vue";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const open = defineModel<boolean>("open", { default: false });
const mode = ref<"login" | "register">("login");

function switchMode(next: "login" | "register") {
  if (mode.value === next) return;
  mode.value = next;
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto">
      <!-- 顶部色条：扁平风的装饰语言 -->
      <div class="absolute inset-x-0 top-0 h-1.5 bg-primary" aria-hidden="true"></div>

      <DialogHeader class="gap-1.5 pr-8 text-left">
        <DialogTitle class="font-mono text-xl font-bold tracking-tight">
          {{ mode === "register" ? "创建账户" : "欢迎回来" }}
        </DialogTitle>
        <DialogDescription>
          {{ mode === "register" ? "注册后可评论、收藏与订阅更新" : "登录以继续阅读与收藏" }}
        </DialogDescription>
      </DialogHeader>

      <!-- 登录 / 注册 分段切换 -->
      <div class="flex border-2 border-border" role="group" aria-label="切换登录或注册">
        <button
          type="button"
          class="flex-1 cursor-pointer border-r-2 border-border py-2.5 font-mono text-xs font-bold tracking-[0.08em] uppercase transition-colors duration-150"
          :aria-pressed="mode === 'login'"
          :class="mode === 'login' ? 'bg-foreground text-background' : 'bg-background text-foreground hover:bg-line'"
          @click="switchMode('login')"
        >
          登录
        </button>
        <button
          type="button"
          class="flex-1 cursor-pointer py-2.5 font-mono text-xs font-bold tracking-[0.08em] uppercase transition-colors duration-150"
          :aria-pressed="mode === 'register'"
          :class="mode === 'register' ? 'bg-foreground text-background' : 'bg-background text-foreground hover:bg-line'"
          @click="switchMode('register')"
        >
          注册
        </button>
      </div>

      <!-- key 重挂载：切换模式时重建 vee-validate 表单与 zod schema -->
      <AuthForm :key="mode" :mode="mode" @submitted="open = false" />
    </DialogContent>
  </Dialog>
</template>
