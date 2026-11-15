# Label 标签

表单标签组件，基于 `reka-ui` 的 `Label` 封装，自带扁平化排版样式，并对禁用状态（`peer-disabled` / `group-data-disabled`）自动降透明度。

## 文件组成

| 文件 | 说明 |
| --- | --- |
| `Label.vue` | 标签组件本体 |
| `index.ts` | 导出 `Label` |

## 导入

```ts
import { Label } from "@/components/ui/label";
```

## Props

继承 `reka-ui` 的 `LabelProps`（如 `for`、`id`），另加：

| Prop | 类型 | 说明 |
| --- | --- | --- |
| `class` | `string \| class[]` | 追加/覆盖 Tailwind 类 |

原生属性与事件直接透传，组件带 `data-slot="label"`。

## 用法

```vue
<script setup lang="ts">
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
</script>

<template>
  <!-- 手动关联控件 -->
  <div class="grid gap-2">
    <Label for="email">邮箱</Label>
    <Input id="email" type="email" placeholder="you@example.com" />
  </div>

  <!-- 包裹控件（复选框场景） -->
  <Label class="flex items-center gap-2">
    <input type="checkbox" />
    记住我
  </Label>
</template>
```

## 注意事项

- 在 `form` 表单体系中**不要直接使用本组件**，请用 `FormLabel`（[../form](../form/README.md)），它会自动绑定 `for` 到字段 id 并在出错时变红。
- 样式为 `text-sm font-medium`，需要更大标题级标签时用 `class="text-base"` 覆盖。
