# Textarea 多行文本框

多行输入组件，支持 `v-model` 双向绑定，高度随内容自适应（`field-sizing-content`），内置与 Input 一致的扁平化样式与错误/禁用态。

## 文件组成

| 文件 | 说明 |
| --- | --- |
| `Textarea.vue` | 文本框组件本体 |
| `index.ts` | 导出 `Textarea` |

## 导入

```ts
import { Textarea } from "@/components/ui/textarea";
```

## Props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `string \| number` | — | 双向绑定值 |
| `defaultValue` | `string \| number` | — | 非受控初始值 |
| `class` | `string \| class[]` | — | 追加/覆盖 Tailwind 类 |

其余原生属性（`placeholder`、`rows`、`maxlength`、`disabled` 等）直接透传。事件：`update:modelValue`。组件带 `data-slot="textarea"`，`aria-invalid` 时显示错误色。

## 用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Textarea } from "@/components/ui/textarea";

const content = ref("");
</script>

<template>
  <Textarea
    v-model="content"
    placeholder="说点什么…（最多 1000 字）"
    maxlength="1000"
    rows="3"
  />

  <!-- 错误态 -->
  <Textarea aria-invalid="true" placeholder="内容不能为空" />
</template>
```

与表单校验配合：

```vue
<FormField v-slot="{ componentField }" name="bio">
  <FormItem>
    <FormLabel>简介</FormLabel>
    <FormControl>
      <Textarea placeholder="一句话介绍自己（最多 500 字）" maxlength="500" rows="3" v-bind="componentField" />
    </FormControl>
    <FormMessage />
  </FormItem>
</FormField>
```

## 注意事项

- 默认 `min-h-16` 且随内容增高；需要固定高度滚动时加 `class="h-40 resize-y"`。
- `field-sizing-content` 依赖较新的 CSS 支持，旧浏览器会回退到 `rows` 指定的高度。
