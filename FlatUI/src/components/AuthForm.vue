<script setup lang="ts">
import { computed, onScopeDispose, ref } from "vue";
import { toTypedSchema } from "@vee-validate/zod";
import { useForm } from "vee-validate";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/shared/PasswordInput.vue";
import { loginSchema, registerSchema } from "@blog/shared/schema";
import type { RegisterForm } from "@blog/shared/schema";
import { useLogin, useRegister, useSendCode } from "@/composables/trpc/useAuth";
import { applyTRPCFieldIssues, getTRPCErrorMessage } from "@/lib/trpc";

const props = defineProps<{
  mode: "login" | "register";
}>();

const emit = defineEmits<{
  submitted: [];
}>();

// 每次 mode 切换由父组件 :key 重挂载，保证 schema 与实例一一对应
// schema 来自 @blog/shared：与 API 路由校验同一份，前后端零漂移
const schema = props.mode === "register" ? registerSchema : loginSchema;

// 变量形式绕开字面量的多余属性检查；登录时多余的字段会被 zod 剥离
const initialValues = { username: "", nickname: "", email: "", code: "", password: "" };

const { handleSubmit, isSubmitting, values, setFieldError, validateField } = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues,
});

// FormValues 为 login|register 联合类型时，vee-validate 的 Path 会退化为两者的
// 公共字段（username|password），这里把 setFieldError 放宽到任意字段路径；
// 运行时按路径字符串写入，email 字段只在 register 模式下注册（已由 mode 守卫）。
const setAnyFieldError = setFieldError as unknown as (path: string, message: string) => void;

const loginMutation = useLogin();
const registerMutation = useRegister();
const sendCodeMutation = useSendCode();

const pending = computed(
  () => loginMutation.isPending.value || registerMutation.isPending.value
);

/** 字段级错误回填到表单，整体错误用 toast */
function reportError(error: unknown) {
  if (applyTRPCFieldIssues(error, setAnyFieldError)) return;
  toast.error(getTRPCErrorMessage(error));
}

const onSubmit = handleSubmit(async (formValues) => {
  try {
    if (props.mode === "register") {
      // 联合 schema 下 handleSubmit 的形参被推断成公共字段，这里按当前模式收窄
      const registerValues = formValues as unknown as RegisterForm;

      await registerMutation.mutateAsync({
        username: registerValues.username,
        password: registerValues.password,
        nickname: registerValues.nickname || undefined,
        email: registerValues.email,
        code: registerValues.code,
      });
      toast.success("注册成功，已自动登录");
    } else {
      await loginMutation.mutateAsync({
        username: String(formValues.username ?? ""),
        password: String(formValues.password ?? ""),
      });
      toast.success("登录成功");
    }

    emit("submitted");
  } catch (error) {
    reportError(error);
  }
});

/* ---------- 邮箱验证码 ---------- */
const sending = ref(false);
const countdown = ref(0);
let timer: number | undefined;

async function sendCode() {
  if (sending.value || countdown.value > 0 || props.mode !== "register") return;

  const validateAnyField = validateField as unknown as (
    path: string
  ) => Promise<{ valid: boolean; errors: string[] }>;

  // 先走 schema 校验，格式不合法时直接把错误展示在字段下方
  const { valid } = await validateAnyField("email");
  if (!valid) return;

  const email = String("email" in values ? (values.email ?? "") : "").trim();

  sending.value = true;
  try {
    await sendCodeMutation.mutateAsync({ email, type: "register" });
    toast.success("验证码已发送，请查收邮箱");

    countdown.value = 60;
    timer = window.setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0 && timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    }, 1000);
  } catch (error) {
    reportError(error);
  } finally {
    sending.value = false;
  }
}

onScopeDispose(() => {
  if (timer !== undefined) window.clearInterval(timer);
});
</script>

<template>
  <form class="grid gap-4" novalidate @submit="onSubmit">
    <!-- 用户名（登录 / 注册） -->
    <FormField v-slot="{ componentField }" name="username">
      <FormItem>
        <FormLabel>用户名</FormLabel>
        <FormControl>
          <Input placeholder="用户名" autocomplete="username" v-bind="componentField" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <!-- 昵称（仅注册，选填） -->
    <FormField v-if="mode === 'register'" v-slot="{ componentField }" name="nickname">
      <FormItem>
        <FormLabel>昵称（选填）</FormLabel>
        <FormControl>
          <Input placeholder="展示用，可稍后修改" autocomplete="nickname" v-bind="componentField" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <!-- 邮箱（仅注册） -->
    <FormField v-if="mode === 'register'" v-slot="{ componentField }" name="email">
      <FormItem>
        <FormLabel>邮箱</FormLabel>
        <FormControl>
          <Input type="email" placeholder="you@example.com" autocomplete="email" v-bind="componentField" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <!-- 邮箱验证码（仅注册） -->
    <FormField v-if="mode === 'register'" v-slot="{ componentField }" name="code">
      <FormItem>
        <FormLabel>邮箱验证码</FormLabel>
        <div class="grid grid-cols-[1fr_auto] gap-2.5">
          <FormControl>
            <Input
              inputmode="numeric"
              maxlength="6"
              placeholder="6 位数字"
              autocomplete="one-time-code"
              v-bind="componentField"
            />
          </FormControl>
          <Button
            type="button"
            variant="outline"
            class="h-11 px-4 whitespace-nowrap"
            :disabled="sending || countdown > 0"
            @click="sendCode"
          >
            {{ sending ? "发送中…" : countdown > 0 ? `${countdown}s` : "发送验证码" }}
          </Button>
        </div>
        <FormMessage />
      </FormItem>
    </FormField>

    <!-- 密码 -->
    <FormField v-slot="{ componentField }" name="password">
      <FormItem>
        <FormLabel>密码</FormLabel>
        <FormControl>
          <PasswordInput
            :placeholder="mode === 'register' ? '至少 6 位' : '输入密码'"
            :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
            v-bind="componentField"
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <Button type="submit" class="mt-1 h-11 w-full" :disabled="isSubmitting || pending">
      {{ isSubmitting ? "提交中…" : mode === "register" ? "创建账户" : "登录" }}
    </Button>
  </form>
</template>
