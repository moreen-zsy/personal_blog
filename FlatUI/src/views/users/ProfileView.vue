<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { CalendarDays, KeyRound, LogOut, Mail, Pencil, ShieldCheck, Sparkles } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { qk } from "@/lib/queryKeys";
import { useAuthDialog } from "@/composables/useAuthDialog";
import { useAuthStore } from "@/stores/authStore";
import EditProfileDialog from "@/components/shared/EditProfileDialog.vue";
import ChangePasswordDialog from "@/components/shared/ChangePasswordDialog.vue";

const router = useRouter();
const authStore = useAuthStore();
const queryClient = useQueryClient();
const { open: authOpen } = useAuthDialog();

const editOpen = ref(false);
const passwordOpen = ref(false);

/* ---------- 当前用户 ---------- */
const {
  data: me,
  isPending,
  isError,
  error,
} = useQuery({
  queryKey: qk.auth.me,
  queryFn: () => trpc.auth.me.query(),
  // computed 保持响应：在本页登录后 enabled 变 true 会自动拉取
  enabled: computed(() => authStore.isLoggedIn),
  retry: false,
});

// token 失效（401）时清掉本地登录态
watch(error, (e) => {
  const code = (e as { data?: { code?: string } } | null)?.data?.code;
  if (code === "UNAUTHORIZED" || code === "UNAUTHORIZED_TOKEN") {
    authStore.clearAuth();
    toast.error("登录已过期，请重新登录");
  }
});

const isAdmin = computed(() => authStore.isAdmin);

/** 邮箱打码：moreen521@qq.com → mo*****@qq.com */
const maskedEmail = computed(() => {
  const email = me.value?.email;
  if (!email) return "未绑定";
  const at = email.indexOf("@");
  if (at <= 0) return email;
  const name = email.slice(0, at);
  const head = name.slice(0, Math.min(2, name.length));
  return `${head}${"*".repeat(Math.max(3, name.length - head.length))}${email.slice(at)}`;
});

const joinedAt = computed(() => {
  const v = me.value?.createdAt;
  if (!v) return "—";
  return String(v).slice(0, 10);
});

/* ---------- 退出登录 ---------- */
function logout() {
  authStore.clearAuth();
  queryClient.clear();
  toast.success("已退出登录");
  router.push("/");
}
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6 pb-16">
    <!-- Page head -->
    <header class="border-b-2 border-border pt-16 pb-10">
      <p class="mb-4 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">// ACCOUNT</p>
      <h1 class="text-[clamp(2.4rem,6vw,4rem)] leading-[1.05] font-bold tracking-[-0.04em]">个人中心</h1>
    </header>

    <!-- 未登录 -->
    <div v-if="!authStore.isLoggedIn" class="border-b border-line py-20 text-center">
      <p class="font-mono text-sm text-muted-foreground">尚未登录</p>
      <Button class="mt-5 h-11" @click="authOpen = true">登录 / 注册</Button>
    </div>

    <!-- 加载中 -->
    <div v-else-if="isPending" class="py-20 text-center font-mono text-sm text-muted-foreground">加载中…</div>

    <!-- 加载失败 -->
    <div v-else-if="isError || !me" class="py-20 text-center font-mono text-sm text-muted-foreground">
      用户信息加载失败
      <Button variant="outline" class="ml-3 h-10" @click="authStore.clearAuth()">重新登录</Button>
    </div>

    <div v-else class="grid gap-8 pt-10 lg:grid-cols-[1fr_320px]">
      <!-- ===== 左栏：个人信息卡片 ===== -->
      <section aria-label="个人信息" class="border-2 border-border bg-background">
        <!-- 顶部强调色条 -->
        <div class="h-2 bg-primary" aria-hidden="true"></div>

        <div class="p-6 md:p-8">
          <!-- 身份区：头像 + 昵称 + 角色 -->
          <div class="flex items-center gap-5">
            <img
              v-if="me.avatar"
              :src="me.avatar"
              alt=""
              class="size-16 shrink-0 border-2 border-border object-cover"
            />
            <span
              v-else
              class="grid size-16 shrink-0 place-items-center border-2 border-border bg-primary font-mono text-2xl font-bold text-primary-foreground"
              aria-hidden="true"
            >
              {{ (me.nickname || me.username).charAt(0).toUpperCase() }}
            </span>

            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-3">
                <h2 class="truncate text-2xl font-bold tracking-tight">{{ me.nickname || me.username }}</h2>
                <!-- 角色徽章：管理员=主色实心，读者=描边 -->
                <span
                  class="inline-flex items-center gap-1.5 border-2 px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.08em] uppercase"
                  :class="
                    isAdmin
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground'
                  "
                >
                  <ShieldCheck class="size-3.5" aria-hidden="true" />
                  {{ isAdmin ? "管理员" : "读者" }}
                </span>
              </div>
              <p class="mt-1 font-mono text-sm text-muted-foreground">@{{ me.username }}</p>
            </div>
          </div>

          <!-- 信息行：图标 + 标签 + 值，色条分隔 -->
          <dl class="mt-7 grid gap-px border-2 border-border bg-line sm:grid-cols-2">
            <div class="flex items-center gap-3 bg-background px-4 py-3.5">
              <Mail class="size-4 shrink-0 text-brand" aria-hidden="true" />
              <div class="min-w-0">
                <dt class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">Email</dt>
                <dd class="truncate font-mono text-sm font-semibold" :title="me.email || ''">{{ maskedEmail }}</dd>
              </div>
            </div>
            <div class="flex items-center gap-3 bg-background px-4 py-3.5">
              <CalendarDays class="size-4 shrink-0 text-brand" aria-hidden="true" />
              <div class="min-w-0">
                <dt class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">加入</dt>
                <dd class="truncate font-mono text-sm font-semibold tabular-nums">{{ joinedAt }}</dd>
              </div>
            </div>
            <div class="flex items-center gap-3 bg-background px-4 py-3.5">
              <Sparkles class="size-4 shrink-0 text-brand" aria-hidden="true" />
              <div class="min-w-0">
                <dt class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">UID</dt>
                <dd class="truncate font-mono text-sm font-semibold tabular-nums">{{ me.id }}</dd>
              </div>
            </div>
            <div class="flex items-center gap-3 bg-background px-4 py-3.5">
              <span class="grid size-4 shrink-0 place-items-center" aria-hidden="true">
                <span class="block size-2.5 bg-[var(--block-3)]"></span>
              </span>
              <div class="min-w-0">
                <dt class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">状态</dt>
                <dd class="truncate font-mono text-sm font-semibold">正常</dd>
              </div>
            </div>
          </dl>

          <!-- 简介 -->
          <div class="mt-5 border-l-4 border-primary bg-muted px-4 py-3">
            <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">BIO</span>
            <p class="mt-1 text-sm leading-relaxed" :class="me.bio ? '' : 'text-muted-foreground italic'">
              {{ me.bio || "这个人很懒，还没有写下简介" }}
            </p>
          </div>

          <!-- 编辑入口：拆成两个按钮，各弹各的 modal -->
          <div class="mt-6 flex flex-wrap gap-3">
            <Button class="h-11" @click="editOpen = true">
              <Pencil class="size-4" aria-hidden="true" />
              编辑资料
            </Button>
            <Button variant="outline" class="h-11" @click="passwordOpen = true">
              <KeyRound class="size-4" aria-hidden="true" />
              修改密码
            </Button>
          </div>

          <!-- 内容管理入口 -->
          <div class="mt-6 grid gap-2 border-t-2 border-border pt-5 sm:grid-cols-2">
            <RouterLink
              to="/me/articles"
              class="flex items-center justify-between border-2 border-border px-4 py-3 font-mono text-xs font-bold tracking-[0.04em] transition-colors hover:bg-muted"
            >
              文章管理
              <span aria-hidden="true">→</span>
            </RouterLink>
            <RouterLink
              to="/me/books"
              class="flex items-center justify-between border-2 border-border px-4 py-3 font-mono text-xs font-bold tracking-[0.04em] transition-colors hover:bg-muted"
            >
              书籍管理
              <span aria-hidden="true">→</span>
            </RouterLink>
            <RouterLink
              v-if="isAdmin"
              to="/admin"
              class="flex items-center justify-between border-2 border-foreground bg-foreground px-4 py-3 font-mono text-xs font-bold tracking-[0.04em] text-background transition-colors hover:border-primary hover:bg-primary sm:col-span-2"
            >
              管理后台
              <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>
      </section>

      <!-- ===== 右栏：会话信息 ===== -->
      <aside class="flex flex-col gap-5">
        <div class="border-2 border-border bg-background p-5">
          <h3 class="font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">Session</h3>
          <p class="mt-2 text-sm leading-relaxed text-muted-foreground">
            当前身份
            <b class="font-semibold text-foreground">{{ isAdmin ? "管理员" : "读者" }}</b>
            ，登录凭证仅保存在本机。
          </p>
          <div class="mt-4 flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span class="block size-2.5 bg-[var(--block-3)]" aria-hidden="true"></span>
            已登录 · UID {{ me.id }}
          </div>
        </div>

        <div class="border-2 border-border bg-muted p-5">
          <h3 class="font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">Tips</h3>
          <ul class="mt-3 grid gap-2.5 text-sm text-muted-foreground">
            <li class="flex gap-2.5">
              <span class="mt-1.5 block size-2 shrink-0 bg-primary" aria-hidden="true"></span>
              昵称与头像会同步显示在导航栏
            </li>
            <li class="flex gap-2.5">
              <span class="mt-1.5 block size-2 shrink-0 bg-primary" aria-hidden="true"></span>
              修改密码后需要重新登录
            </li>
            <li class="flex gap-2.5">
              <span class="mt-1.5 block size-2 shrink-0 bg-primary" aria-hidden="true"></span>
              邮箱仅自己可见，不会公开展示
            </li>
          </ul>
        </div>
      </aside>
    </div>

    <!-- ===== 底部：退出登录（全宽收尾） ===== -->
    <div v-if="authStore.isLoggedIn && me" class="mt-14 border-t-2 border-border pt-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <p class="max-w-[52ch] text-sm text-muted-foreground">退出后将清除本机保存的登录凭证，下次需要重新登录。</p>
        <Button variant="outline" class="h-12 border-destructive px-8 text-destructive" @click="logout">
          <LogOut class="size-4" aria-hidden="true" />
          退出登录
        </Button>
      </div>
    </div>

    <!-- Modal 表单 -->
    <EditProfileDialog v-model:open="editOpen" :me="me" />
    <ChangePasswordDialog v-model:open="passwordOpen" />
  </div>
</template>
