# Button 按钮

shadcn 风格的按钮组件（Vue 版，基于 `reka-ui` 的 `Primitive` 渲染），支持多种外观变体与尺寸，并可通过 `class` 自定义样式。

## 文件组成

| 文件 | 说明 |
| --- | --- |
| `Button.vue` | 按钮组件本体 |
| `index.ts` | 导出 `Button`、`buttonVariants`（cva 样式生成器）及 `ButtonVariants` 类型 |

## 导入

```ts
import { Button } from "@/components/ui/button";
// 或仅取样式函数（用于给非 Button 元素套同样外观）
import { buttonVariants } from "@/components/ui/button";
```

## Props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `"default" \| "outline" \| "secondary" \| "ghost" \| "destructive" \| "link"` | `"default"` | 外观变体 |
| `size` | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` | 尺寸；`icon*` 为正方形图标按钮 |
| `as` | `string` | `"button"` | 渲染的根元素标签 |
| `asChild` | `boolean` | — | 合并到唯一子元素上（配合 `as` 使用，常用于包裹 `RouterLink`/`a`） |
| `class` | `string \| class[]` | — | 追加/覆盖 Tailwind 类 |

所有原生按钮属性（`type`、`disabled`、`@click` 等）均可直接透传。组件带 `data-slot="button"`、`data-variant`、`data-size`，可用于后代选择器样式。

## 用法

```vue
<script setup lang="ts">
import { Button } from "@/components/ui/button";
</script>

<template>
  <!-- 普通按钮 -->
  <Button @click="doSomething">提交</Button>

  <!-- 变体与尺寸 -->
  <Button variant="outline" size="sm">取消</Button>
  <Button variant="destructive">删除</Button>
  <Button variant="ghost" size="icon-sm" aria-label="设置">⚙</Button>

  <!-- as-child：渲染成链接（项目中 HomeView 的实际用法） -->
  <Button as-child class="h-12 px-7">
    <RouterLink to="/articles">浏览文章</RouterLink>
  </Button>

  <!-- 提交 / 禁用态 -->
  <Button type="submit" :disabled="isSubmitting">
    {{ isSubmitting ? "提交中…" : "登录" }}
  </Button>
</template>
```

## 注意事项

- `variant="destructive"` 是浅色底 + 红字的"扁平"破坏性样式，不是实心红底。
- 图标按钮建议使用 `size="icon*"` 系列；图标默认尺寸由样式控制，想指定尺寸给图标加 `size-*` 类即可（`[&_svg:not([class*=size-])]` 选择器不会覆盖已带 `size-` 的 svg）。
- 需要按钮组内圆角联动时，放在 `data-slot="button-group"` 容器内即可自动生效。
