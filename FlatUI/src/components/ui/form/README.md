# Form 表单

表单组件族，基于 **vee-validate** + **zod**（`@vee-validate/zod`）实现声明式校验。本目录提供与 shadcn 对齐的 `FormItem` / `FormLabel` / `FormControl` / `FormDescription` / `FormMessage` 五个布局/无障碍组件，并从 vee-validate 转出 `Form`、`FormField`、`FormFieldArray`。

## 文件组成

| 文件 | 导出名 | 说明 |
| --- | --- | --- |
| `index.ts` | `Form`、`FormField`、`FormFieldArray` | 直接转出自 vee-validate（`Field` → `FormField`） |
| `FormItem.vue` | `FormItem` | 字段容器：生成唯一 id 并 provide 给子组件 |
| `FormLabel.vue` | `FormLabel` | 标签：自动 `for` 绑定，出错变红 |
| `FormControl.vue` | `FormControl` | 控件包装：注入 id、`aria-invalid`、`aria-describedby` |
| `FormDescription.vue` | `FormDescription` | 字段说明文字 |
| `FormMessage.vue` | `FormMessage` | 错误信息（渲染 vee-validate 的 `ErrorMessage`） |
| `useFormField.ts` | `useFormField` | 读取字段上下文（id、error、dirty、touched 等） |
| `injectionKeys.ts` | `FORM_ITEM_INJECTION_KEY` | `FormItem` 提供的注入键 |
| `README.md` | — | 本文档 |

## 依赖

- `vee-validate`：表单状态与校验引擎
- `@vee-validate/zod`：`toTypedSchema` 桥接 zod schema（schema 通常来自 `@blog/shared/schema`，与后端校验同源）

## 基本结构

```vue
<FormField v-slot="{ componentField }" name="username">
  <FormItem>
    <FormLabel>用户名</FormLabel>
    <FormControl>
      <Input placeholder="用户名" v-bind="componentField" />
    </FormControl>
    <FormMessage />
  </FormItem>
</FormField>
```

必须按 `FormField → FormItem → FormLabel / FormControl / FormMessage` 的层级组织：

- **FormField**（vee-validate `Field`）：`name` 对应 schema 字段；作用域插槽给出 `componentField`，用 `v-bind` 挂到 Input/Textarea 等控件上（提供 `value`、`onInput`、`onBlur`）。
- **FormItem**：生成唯一 id 并 provide，是内部 `useFormField()` 的前提。
- **FormControl**：把 id / `aria-invalid` / `aria-describedby` 合并到唯一子元素（即控件）。
- **FormLabel / FormDescription / FormMessage**：通过注入的 id 自动关联，错误出现时 Label 变红、Message 显示文案。

## 完整示例

项目中 [AuthForm.vue](../../../components/AuthForm.vue) 的实际写法（节选）：

```vue
<script setup lang="ts">
import { toTypedSchema } from "@vee-validate/zod";
import { useForm } from "vee-validate";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { loginSchema } from "@blog/shared/schema";

const { handleSubmit, isSubmitting, setFieldError } = useForm({
  validationSchema: toTypedSchema(loginSchema),
  initialValues: { username: "", password: "" },
});

const onSubmit = handleSubmit(async (values) => {
  try {
    await loginMutation.mutateAsync(values);
    toast.success("登录成功");
  } catch (error) {
    // 字段级错误回填，整体错误用 toast
    if (!applyTRPCFieldIssues(error, setFieldError)) {
      toast.error(getTRPCErrorMessage(error));
    }
  }
});
</script>

<template>
  <form class="grid gap-4" novalidate @submit="onSubmit">
    <FormField v-slot="{ componentField }" name="username">
      <FormItem>
        <FormLabel>用户名</FormLabel>
        <FormControl>
          <Input placeholder="用户名" autocomplete="username" v-bind="componentField" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <FormField v-slot="{ componentField }" name="password">
      <FormItem>
        <FormLabel>密码</FormLabel>
        <FormControl>
          <Input type="password" placeholder="输入密码" v-bind="componentField" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <Button type="submit" class="mt-1 h-11 w-full" :disabled="isSubmitting">
      {{ isSubmitting ? "提交中…" : "登录" }}
    </Button>
  </form>
</template>
```

### 手动设置字段错误

```ts
const { setFieldError, validateField } = useForm({ ... });

// 按路径写入（类型为联合类型时可先放宽为 string）
setFieldError("email", "验证码已过期");

// 先校验单个字段再执行副作用
const { valid } = await validateField("email");
if (!valid) return;
```

### 可选插槽内容

`FormDescription`（字段说明）与 `FormMessage`（错误）都放在 `FormItem` 内、`FormControl` 之后：

```vue
<FormItem>
  <FormLabel>邮箱</FormLabel>
  <FormControl>
    <Input type="email" v-bind="componentField" />
  </FormControl>
  <FormDescription>用于接收验证码</FormDescription>
  <FormMessage />
</FormItem>
```

## useFormField()

在自定义表单控件组件内读取上下文：

```ts
import { useFormField } from "@/components/ui/form";

const { id, name, formItemId, formDescriptionId, formMessageId, error, valid, isDirty, isTouched } = useFormField();
```

- 必须位于 `<FormField>` 内，否则抛出 `useFormField should be used within <FormField>`。
- 必须位于 `<FormItem>` 内才能拿到 `formItemId`（id 由其 provide）。

## 注意事项

- `FormField` 的 `name` 必须存在于 zod schema 中，否则 vee-validate 不会注册该字段。
- 切换表单形态（如登录/注册）时用 `:key` 强制重挂载，保证 schema 与 `useForm` 实例一一对应（见 AuthDialog 的 `<AuthForm :key="mode" :mode="mode" />`）。
- 表单容器建议加 `novalidate`，交由 vee-validate 统一校验，避免浏览器原生气泡提示。
- 服务端返回的字段级错误（tRPC/Zod issues）通过 `applyTRPCFieldIssues(error, setFieldError)` 回填到对应字段。
