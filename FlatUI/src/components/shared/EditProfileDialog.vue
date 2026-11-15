<script setup lang="ts">
import { watch } from "vue";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { toTypedSchema } from "@vee-validate/zod";
import { useForm } from "vee-validate";
import { toast } from "vue-sonner";
import { z } from "zod";
import { Save } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc, applyTRPCFieldIssues, getTRPCErrorMessage } from "@/lib/trpc";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";

/** 编辑资料弹窗：主页面只留按钮，表单全部收进 modal */
const open = defineModel<boolean>("open", { default: false });

const props = defineProps<{
  me: {
    id?: number;
    nickname?: string | null;
    email?: string | null;
    avatar?: string | null;
    bio?: string | null;
  } | null | undefined;
}>();

const authStore = useAuthStore();
const queryClient = useQueryClient();

const profileSchema = z.object({
  nickname: z.string().trim().max(50, "昵称最多 50 个字符"),
  email: z.string().trim().max(200, "邮箱过长").refine((v) => v === "" || z.email().safeParse(v).success, {
    message: "邮箱格式不正确",
  }),
  avatar: z.string().trim().max(500, "地址过长").refine((v) => v === "" || z.url().safeParse(v).success, {
    message: "头像地址不合法",
  }),
  bio: z.string().trim().max(500, "简介最多 500 字"),
});

const {
  handleSubmit,
  isSubmitting,
  setFieldError,
  setValues,
  resetForm,
} = useForm({
  validationSchema: toTypedSchema(profileSchema),
  initialValues: { nickname: "", email: "", avatar: "", bio: "" },
});

/** 用最新用户数据回填表单（打开时 / me 刷新时） */
function fillFromMe() {
  if (!props.me) return;
  setValues({
    nickname: props.me.nickname ?? "",
    email: props.me.email ?? "",
    avatar: props.me.avatar ?? "",
    bio: props.me.bio ?? "",
  });
}

watch(open, (v) => {
  if (v) {
    fillFromMe();
  } else {
    // 关闭即复位，避免残留校验错误
    resetForm({ values: { nickname: "", email: "", avatar: "", bio: "" } });
  }
});
watch(() => props.me, fillFromMe);

const setAnyFieldError = setFieldError as unknown as (path: string, message: string) => void;

const updateMutation = useMutation({
  mutationFn: (input: { nickname?: string; email?: string; avatar?: string; bio?: string }) => {
    if (!props.me?.id) throw new Error("缺少用户 ID");
    return trpc.user.update.mutate({ id: Number(props.me.id), ...input });
  },
  onSuccess: (updated) => {
    toast.success("资料已更新");
    // 同步本地登录态，导航头像/昵称立即生效
    if (authStore.user && updated) {
      authStore.setAuth(authStore.token, {
        ...authStore.user,
        nickname: updated.nickname ?? null,
        email: updated.email ?? null,
        avatar: updated.avatar ?? null,
      });
    }
    queryClient.invalidateQueries({ queryKey: qk.auth.me });
    open.value = false;
  },
  onError: (e) => {
    if (!applyTRPCFieldIssues(e, setAnyFieldError)) toast.error(getTRPCErrorMessage(e));
  },
});

const onSubmit = handleSubmit(async (values) => {
  try {
    await updateMutation.mutateAsync({
      nickname: values.nickname,
      email: values.email,
      avatar: values.avatar,
      bio: values.bio,
    });
  } catch {
    /* 错误已在 onError 处理 */
  }
});
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto">
      <!-- 顶部色条：与 AuthDialog 一致的扁平装饰语言 -->
      <div class="absolute inset-x-0 top-0 h-1.5 bg-primary" aria-hidden="true"></div>

      <DialogHeader class="gap-1.5 pr-8 text-left">
        <DialogTitle class="font-mono text-xl font-bold tracking-tight">编辑资料</DialogTitle>
        <DialogDescription>修改昵称、邮箱、头像与简介</DialogDescription>
      </DialogHeader>

      <form class="grid gap-4" novalidate @submit="onSubmit">
        <FormField v-slot="{ componentField }" name="nickname">
          <FormItem>
            <FormLabel>昵称</FormLabel>
            <FormControl>
              <Input placeholder="展示用昵称" autocomplete="nickname" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>邮箱</FormLabel>
            <FormControl>
              <Input type="email" placeholder="you@example.com" autocomplete="email" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="avatar">
          <FormItem>
            <FormLabel>头像 URL</FormLabel>
            <FormControl>
              <Input placeholder="https://…/avatar.png" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="bio">
          <FormItem>
            <FormLabel>简介</FormLabel>
            <FormControl>
              <Textarea placeholder="一句话介绍自己（最多 500 字）" maxlength="500" rows="3" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <Button type="submit" class="mt-1 h-11 w-full" :disabled="isSubmitting || updateMutation.isPending.value">
          <Save class="size-4" aria-hidden="true" />
          {{ isSubmitting ? "保存中…" : "保存资料" }}
        </Button>
      </form>
    </DialogContent>
  </Dialog>
</template>
