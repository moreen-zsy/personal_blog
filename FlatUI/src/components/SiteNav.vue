<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import {
  Moon,
  Sun,
  CircleUserRound,
  UserRound,
  LogOut,
  FileText,
  LibraryBig,
  Settings,
} from "@lucide/vue";
import { toast } from "vue-sonner";
import AuthDialog from "@/components/AuthDialog.vue";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthDialog } from "@/composables/useAuthDialog";
import { useAuthStore } from "@/stores/authStore";

//nav组件，
const isDark = ref(document.documentElement.classList.contains("dark"));
const authStore = useAuthStore();
const router = useRouter();
const { open: authOpen } = useAuthDialog();

/** 头像兜底：取昵称/用户名首字母 */
const initial = computed(() => {
  const name = authStore.user?.nickname || authStore.user?.username || "?";
  return name.charAt(0).toUpperCase();
});

function toggleTheme() {
  isDark.value = !isDark.value;
  document.documentElement.classList.toggle("dark", isDark.value); //classList 移除dark
  localStorage.setItem("flat-theme", isDark.value ? "dark" : "light");
}

function logout() {
  authStore.clearAuth();
  toast.success("已退出登录");
  router.push("/");
}
</script>

<template>
  <nav aria-label="主导航" class="sticky top-0 z-50 border-b-2 border-border bg-background">
    <div class="mx-auto flex h-[60px] max-w-[1080px] items-center gap-8 px-6">
      <span class="block size-[22px] bg-primary" aria-hidden="true"></span>
      <RouterLink to="/" class="flex cursor-pointer items-center gap-2.5 font-mono text-lg font-bold tracking-tight">
        MOREEN.SPACE
      </RouterLink>
      <ul class="ml-auto flex list-none gap-1">
        <li>
          <!-- router-link 默认渲染 <a>，并且 自动 在 active 时加上 aria-current="page" -->
          <RouterLink to="/" class="link">首页</RouterLink>
        </li>
        <li>
          <RouterLink to="/shelf" class="link">书架</RouterLink>
        </li>
        <li>
          <RouterLink to="/articles" class="link">文章</RouterLink>
        </li>
      </ul>

      <!-- 未登录：打开登录注册弹窗 -->
      <button
        v-if="!authStore.isLoggedIn"
        class="flex size-9 cursor-pointer items-center justify-center text-brand transition-colors duration-150 hover:text-foreground"
        title="登录|注册"
        aria-label="登录或注册"
        @click="authOpen = true"
      >
        <CircleUserRound class="size-5"></CircleUserRound>
      </button>

      <!-- 已登录：用户下拉菜单 -->
      <DropdownMenu v-else>
        <DropdownMenuTrigger
          class="flex size-9 cursor-pointer items-center justify-center border-2 border-border bg-primary font-mono text-sm font-bold text-primary-foreground transition-colors duration-150 hover:bg-foreground hover:text-background"
          aria-label="用户菜单"
        >
          <img v-if="authStore.user?.avatar" :src="authStore.user.avatar" alt="" class="size-full object-cover" />
          <span v-else aria-hidden="true">{{ initial }}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="min-w-44">
          <DropdownMenuLabel class="truncate">
            {{ authStore.user?.nickname || authStore.user?.username }}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem class="cursor-pointer" @click="router.push('/me')">
            <UserRound class="size-4" aria-hidden="true" />
            个人中心
          </DropdownMenuItem>
          <DropdownMenuItem class="cursor-pointer" @click="router.push('/me/articles')">
            <FileText class="size-4" aria-hidden="true" />
            我的文章
          </DropdownMenuItem>
          <DropdownMenuItem class="cursor-pointer" @click="router.push('/me/books')">
            <LibraryBig class="size-4" aria-hidden="true" />
            我的书籍
          </DropdownMenuItem>
          <DropdownMenuItem
            v-if="authStore.isAdmin"
            class="cursor-pointer"
            @click="router.push('/admin')"
          >
            <Settings class="size-4" aria-hidden="true" />
            管理后台
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem class="cursor-pointer" @click="logout">
            <LogOut class="size-4" aria-hidden="true" />
            退出登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <button
        class="grid size-9 cursor-pointer place-items-center border-2 border-border bg-transparent text-foreground transition-colors duration-150 hover:bg-foreground hover:text-background"
        :aria-label="isDark ? '切换浅色模式' : '切换深色模式'"
        :title="isDark ? '切换浅色模式' : '切换深色模式'"
        @click="toggleTheme"
      >
        <Sun v-if="isDark" class="size-4" aria-hidden="true" />
        <Moon v-else class="size-4" aria-hidden="true" />
      </button>
    </div>

    <AuthDialog v-model:open="authOpen" />
  </nav>
</template>

<style>
/* SFC 的 <style> 是独立编译单元，@apply 需要引用主样式表才能拿到工具类 */
@reference "../style.css";

.link {
  /* 建议css, tailwindcss混写*/
  @apply block cursor-pointer border-2 border-transparent px-3.5 py-2 font-mono text-xs font-medium tracking-[0.06em] uppercase transition-colors duration-150 hover:bg-foreground hover:text-background;
}
</style>
