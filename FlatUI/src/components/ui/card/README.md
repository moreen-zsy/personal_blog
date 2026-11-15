# Card 卡片

卡片容器组件族，由 7 个子组件拼装出典型卡片结构（头部 / 标题 / 描述 / 操作区 / 内容 / 底部），全部基于 Tailwind 扁平化样式。

## 文件组成

| 文件 | 导出名 | 说明 |
| --- | --- | --- |
| `Card.vue` | `Card` | 卡片根容器，提供 `size` 变体 |
| `CardHeader.vue` | `CardHeader` | 头部区域（含操作区时自动分两列） |
| `CardTitle.vue` | `CardTitle` | 标题 |
| `CardDescription.vue` | `CardDescription` | 描述文字 |
| `CardAction.vue` | `CardAction` | 头部右侧操作按钮区（自动定位到右上角） |
| `CardContent.vue` | `CardContent` | 内容区 |
| `CardFooter.vue` | `CardFooter` | 底部条（灰底 + 上边框） |
| `index.ts` | — | 统一导出以上组件 |

## 导入

```ts
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from "@/components/ui/card";
```

## Props

所有子组件都只接受 `class`。`Card` 额外接受：

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `size` | `"default" \| "sm"` | `"default"` | 紧凑模式（更小的间距与字号） |
| `class` | `string \| class[]` | — | 追加/覆盖 Tailwind 类 |

`Card` 根元素带 `data-slot="card"` 和 `data-size`，并通过 `group/card` 让子区域响应 `size`；存在 `CardFooter` 时自动去掉根容器底部内边距。

## 用法

```vue
<script setup lang="ts">
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>文章标题</CardTitle>
      <CardDescription>发布于 2026-11-15 · 阅读 1.2k</CardDescription>
      <CardAction>
        <Button variant="ghost" size="icon-sm">⋯</Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      正文内容……
    </CardContent>
    <CardFooter>
      <Button size="sm">阅读全文</Button>
    </CardFooter>
  </Card>

  <!-- 紧凑卡片 -->
  <Card size="sm">
    <CardHeader><CardTitle>小卡片</CardTitle></CardHeader>
    <CardContent>…</CardContent>
  </Card>
</template>
```

项目实例：[HomeView.vue](../../../views/HomeView.vue) 中的项目卡片——在 `CarouselItem` 里用 `Card` 承载封面图 + `CardContent` + `CardTitle` / `CardDescription`，并通过 `class` 覆盖成 2px 描边的硬阴影扁平风格：

```vue
<Card class="gap-0 rounded-none border-2 border-border bg-background py-0 ring-0">
  <img class="aspect-4/3 w-full border-b-2 border-border object-cover" />
  <CardContent class="flex flex-1 flex-col gap-2.5 px-4 py-4">
    <CardTitle class="text-[17px] font-semibold tracking-tight">{{ p.title }}</CardTitle>
    <CardDescription class="leading-relaxed">{{ p.desc }}</CardDescription>
  </CardContent>
</Card>
```

## 注意事项

- 直接作为 `Card` 首/末子元素的 `<img>` 会自动圆角（`rounded-t-xl` / `rounded-b-xl`）。
- `CardHeader` 检测到 `CardAction` 时自动变为 `[1fr auto]` 两列布局，`CardAction` 无需额外定位类。
- `CardFooter` 自带灰底上边框，放在最后会自动衔接圆角。
