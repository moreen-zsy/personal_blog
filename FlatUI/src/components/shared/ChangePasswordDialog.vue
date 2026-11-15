<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { toTypedSchema } from "@vee-validate/zod";
import { useForm } from "vee-validate";
import { toast } from "vue-sonner";
import { z } from "zod";
import { KeyRound } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { trpc, applyTRPCFieldIssues, getTRPCErrorMessage } from "@/lib/trpc";
import PasswordInput from "@/components/shared/PasswordInput.vue";

/** 修改密码弹窗（三个密码框均带显隐切换） */
const open = defineModel<boolean>("open", { default: false });

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, "请输入旧密码"),
    newPassword: z.string().min(6, "新密码至少 6 位").max(72, "密码过长"),
    confirmPassword: z.string().min(1, "请再次输入新密码"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

const { handleSubmit, isSubmitting, setFieldError, resetForm } = useForm({
  validationSchema: toTypedSchema(passwordSchema),
  initialValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
});

const setAnyFieldError = setFieldError as unknown as (path: string, message: string) => void;

const passwordMutation = useMutation({
  mutationFn: (input: { oldPassword: string; newPassword: string }) => trpc.auth.changePassword.mutate(input),
  onSuccess: () => {
    toast.success("密码修改成功");
    resetForm({ values: { oldPassword: "", newPassword: "", confirmPassword: "" } });
    open.value = false;
  },
  onError: (e) => {
    if (!applyTRPCFieldIssues(e, setAnyFieldError)) toast.error(getTRPCErrorMessage(e));
  },
});

const onSubmit = handleSubmit(async (values) => {
  try {
    await passwordMutation.mutateAsync({ oldPassword: values.oldPassword, newPassword: values.newPassword });
  } catch {
    /* 错误已在 onError 处理 */
  }
});
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto">
      <!-- 顶部色条：与 AuthDialog 一致 -->
      <div class="absolute inset-x-0 top-0 h-1.5 bg-primary" aria-hidden="true"></div>

      <DialogHeader class="gap-1.5 pr-8 text-left">
        <DialogTitle class="font-mono text-xl font-bold tracking-tight">修改密码</DialogTitle>
        <DialogDescription>修改后请使用新密码登录</DialogDescription>
      </DialogHeader>

      <form class="grid gap-4" novalidate @submit="onSubmit">
        <FormField v-slot="{ componentField }" name="oldPassword">
          <FormItem>
            <FormLabel>旧密码</FormLabel>
            <FormControl>
              <PasswordInput v-bind="componentField" placeholder="当前密码" autocomplete="current-password" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="newPassword">
          <FormItem>
            <FormLabel>新密码</FormLabel>
            <FormControl>
              <PasswordInput v-bind="componentField" placeholder="至少 6 位" autocomplete="new-password" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="confirmPassword">
          <FormItem>
            <FormLabel>确认新密码</FormLabel>
            <FormControl>
              <PasswordInput v-bind="componentField" placeholder="再次输入新密码" autocomplete="new-password" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <Button type="submit" class="mt-1 h-11 w-full" :disabled="isSubmitting || passwordMutation.isPending.value">
          <KeyRound class="size-4" aria-hidden="true" />
          {{ isSubmitting ? "提交中…" : "确认修改" }}
        </Button>
      </form>
    </DialogContent>
  </Dialog>
</template>
