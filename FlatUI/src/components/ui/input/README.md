# Input 输入框

单行输入框，支持 `v-model` 双向绑定，内置扁平化样式、focus 环、错误态（`aria-invalid`）与禁用态。

## 文件组成

| 文件 | 说明 |
| --- | --- |
| `Input.vue` | 输入框组件本体 |
| `index.ts` | 导出 `Input` |

## 导入

```ts
import { Input } from "@/components/ui/input";
```

## Props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `string \| number` | — | 双向绑定值 |
| `defaultValue` | `string \| number` | — | 非受控初始值 |
| `class` | `string \| class[]` | — | 追加/覆盖 Tailwind 类 |

其余为原生 `<input>` 属性（`type`、`placeholder`、`maxlength`、`autocomplete`、`inputmode` 等）直接透传。事件：`update:modelValue`。

组件带 `data-slot="input"`；当 `aria-invalid="true"` 时自动显示红色边框与 ring（配合表单校验错误）。

## 用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Input } from "@/components/ui/input";

const username = ref("");
</script>

<template>
  <!-- 受控绑定 -->
  <Input v-model="username" placeholder="用户名" autocomplete="username" />

  <!-- 常用类型 -->
  <Input type="password" placeholder="输入密码" />
  <Input type="email" placeholder="you@example.com" />
  <Input inputmode="numeric" maxlength="6" placeholder="6 位数字" />

  <!-- 禁用 / 错误态 -->
  <Input disabled placeholder="不可用" />
  <Input aria-invalid="true" placeholder="格式错误" />
</template>
```

与 `form` 组件配合（表单校验场景）：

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

## 注意事项

- 需要右侧内嵌按钮（如密码可见切换）时，外层套 `relative` 容器、按钮绝对定位，参考 [PasswordInput.vue](../../shared/PasswordInput.vue) 的 `pr-11` + 绝对定位写法。
- 样式高度为 `h-8`（md 断点前 `text-base`，之后 `text-sm`），如需更高可加 `class="h-11"`。
