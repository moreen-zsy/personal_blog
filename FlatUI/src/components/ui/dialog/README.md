# Dialog 对话框

模态对话框组件族，基于 `reka-ui`（Radix Vue 的社区延续）封装，带遮罩、居中弹出动画、右上角关闭按钮和无障碍属性。

## 文件组成

| 文件 | 导出名 | 说明 |
| --- | --- | --- |
| `Dialog.vue` | `Dialog` | 根组件，管理开合状态（`v-model:open`） |
| `DialogTrigger.vue` | `DialogTrigger` | 触发器（放在 Dialog 内） |
| `DialogContent.vue` | `DialogContent` | 弹窗内容面板（含 Portal + Overlay + 关闭按钮） |
| `DialogHeader.vue` | `DialogHeader` | 头部纵向布局 |
| `DialogTitle.vue` | `DialogTitle` | 标题（无障碍必需） |
| `DialogDescription.vue` | `DialogDescription` | 描述文字 |
| `DialogFooter.vue` | `DialogFooter` | 底部操作条（灰底 + 上边框，可选关闭按钮） |
| `DialogClose.vue` | `DialogClose` | 关闭按钮包装器 |
| `DialogOverlay.vue` | `DialogOverlay` | 半透明遮罩 |
| `DialogScrollContent.vue` | `DialogScrollContent` | 居中可滚动的另一种内容面板样式 |
| `index.ts` | — | 统一导出 |

## 导入

```ts
import {
  Dialog, DialogTrigger, DialogContent, DialogHeader,
  DialogTitle, DialogDescription, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
```

## 关键 Props

### Dialog（根）

| Prop | 类型 | 说明 |
| --- | --- | --- |
| `v-model:open` | `boolean` | 开合状态（受控） |
| `open` | `boolean` | 只读受控 |
| 其余 `DialogRootProps` | — | 如 `modal` 等，直接透传 |

### DialogContent

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `showCloseButton` | `boolean` | `true` | 右上角 × 关闭按钮 |
| `class` | `string \| class[]` | — | 追加/覆盖样式 |
| 其余 `DialogContentProps` | — | — | 如 `@pointer-down-outside` 等事件 |

### DialogFooter

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `showCloseButton` | `boolean` | `false` | 追加一个 "Close" 关闭按钮 |

## 用法

受控开合（项目中 [AuthDialog.vue](../../../components/AuthDialog.vue) 的实际写法）：

```vue
<script setup lang="ts">
import { ref } from "vue";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const open = ref(false);
</script>

<template>
  <Dialog v-model:open="open">
    <!-- 用 DialogTrigger 也可由内部元素触发开合 -->
    <DialogContent class="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto">
      <DialogHeader class="gap-1.5 pr-8 text-left">
        <DialogTitle class="font-mono text-xl font-bold">欢迎回来</DialogTitle>
        <DialogDescription>登录以继续阅读与收藏</DialogDescription>
      </DialogHeader>

      <!-- 表单、内容…… -->

      <DialogFooter>
        <Button variant="outline" @click="open = false">取消</Button>
        <Button @click="submit">确认</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
```

由内部按钮触发：

```vue
<Dialog>
  <DialogTrigger as-child>
    <Button variant="outline">打开</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogTitle>标题</DialogTitle>
    <DialogDescription>描述</DialogDescription>
  </DialogContent>
</Dialog>
```

## 注意事项

- `DialogContent` 默认自带右上角关闭按钮，不需要时传 `:show-close-button="false"`；`DialogTitle` 建议始终提供（无障碍要求）。
- 需要"内容超出可滚动 + 遮罩点击关闭"的样式时改用 `DialogScrollContent`。
- 弹窗通过 Portal 渲染到 `body`，`class` 只作用于内容面板本身；遮罩样式可用 `DialogOverlay` 单独覆盖。
- 内容面板固定 `max-w-sm`、`p-4`、`gap-4`，常用自定义：`class="gap-5 max-h-[calc(100dvh-2rem)] overflow-y-auto"`。
