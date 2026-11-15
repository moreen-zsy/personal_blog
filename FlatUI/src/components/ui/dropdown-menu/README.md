# Dropdown Menu 下拉菜单

下拉菜单组件族，基于 `reka-ui` 封装，支持普通菜单项、勾选项、单选组、子菜单、分组、分隔线与快捷键提示，带定位 Portal、开合动画与无障碍支持。

## 文件组成

| 文件 | 导出名 | 说明 |
| --- | --- | --- |
| `DropdownMenu.vue` | `DropdownMenu` | 根组件（管理开合） |
| `DropdownMenuTrigger.vue` | `DropdownMenuTrigger` | 触发器 |
| `DropdownMenuContent.vue` | `DropdownMenuContent` | 菜单面板（Portal + 定位 + 动画） |
| `DropdownMenuItem.vue` | `DropdownMenuItem` | 菜单项 |
| `DropdownMenuLabel.vue` | `DropdownMenuLabel` | 分组标题 |
| `DropdownMenuSeparator.vue` | `DropdownMenuSeparator` | 分隔线 |
| `DropdownMenuGroup.vue` | `DropdownMenuGroup` | 菜单项分组 |
| `DropdownMenuCheckboxItem.vue` | `DropdownMenuCheckboxItem` | 可勾选项（带 ✓ 指示器） |
| `DropdownMenuRadioGroup.vue` | `DropdownMenuRadioGroup` | 单选组 |
| `DropdownMenuRadioItem.vue` | `DropdownMenuRadioItem` | 单选项 |
| `DropdownMenuSub.vue` / `SubTrigger.vue` / `SubContent.vue` | — | 二级子菜单 |
| `DropdownMenuShortcut.vue` | `DropdownMenuShortcut` | 右侧快捷键提示文字 |
| `index.ts` | — | 统一导出（含从 reka-ui 转出的 `DropdownMenuPortal`） |

## 导入

```ts
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
```

## 关键 Props

### DropdownMenuContent

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `align` | `"start" \| "center" \| "end"` | `"start"` | 相对触发器的对齐 |
| `sideOffset` | `number` | `4` | 与触发器的间距（px） |
| 其余 `DropdownMenuContentProps` | — | — | 如 `side`、`avoidCollisions` 等 |

### DropdownMenuItem

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `"default" \| "destructive"` | `"default"` | 破坏性项（红色文字，用于删除/退出） |
| `inset` | `boolean` | — | 左侧缩进（与带图标的项对齐） |

### DropdownMenuLabel / SubTrigger

- 均支持 `inset?: boolean` 缩进对齐。

### CheckboxItem / RadioItem

- `CheckboxItem` 接受 `v-model:checked`；`RadioGroup` 接受 `v-model:value`，内部放 `RadioItem`（`value` 必填）。
- 指示器图标可通过 `#indicator-icon` 插槽替换，默认 `CheckIcon`。

## 用法

普通菜单（项目中 [SiteNav.vue](../../../components/SiteNav.vue) 的实际写法）：

```vue
<script setup lang="ts">
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger class="..." aria-label="用户菜单">
      <img :src="avatar" alt="" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="min-w-44">
      <DropdownMenuLabel class="truncate">{{ nickname }}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem class="cursor-pointer" @click="go('/me')">
        <UserRound class="size-4" aria-hidden="true" />
        个人中心
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" class="cursor-pointer" @click="logout">
        <LogOut class="size-4" aria-hidden="true" />
        退出登录
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
```

勾选 / 单选 / 子菜单：

```vue
<DropdownMenuContent>
  <DropdownMenuCheckboxItem v-model:checked="dark">深色模式</DropdownMenuCheckboxItem>

  <DropdownMenuRadioGroup v-model:value="theme">
    <DropdownMenuRadioItem value="light">浅色</DropdownMenuRadioItem>
    <DropdownMenuRadioItem value="dark">深色</DropdownMenuRadioItem>
  </DropdownMenuRadioGroup>

  <DropdownMenuSub>
    <DropdownMenuSubTrigger>更多</DropdownMenuSubTrigger>
    <DropdownMenuSubContent>
      <DropdownMenuItem>子项 A</DropdownMenuItem>
      <DropdownMenuItem>子项 B</DropdownMenuItem>
    </DropdownMenuSubContent>
  </DropdownMenuSub>

  <DropdownMenuSeparator />
  <DropdownMenuItem>
    保存
    <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
  </DropdownMenuItem>
</DropdownMenuContent>
```

## 注意事项

- `DropdownMenuContent` 自带 Portal，必须放在 `DropdownMenu` 根内；面板宽度默认跟随触发器宽度（`--reka-dropdown-menu-trigger-width`）。
- 破坏性项用 `variant="destructive"`，不要只靠手写红色类（focus 态也会联动变红）。
- 面板最大高度受可视区域约束并自动滚动（`max-h-(--reka-dropdown-menu-content-available-height)`）。
- 键盘导航（↑↓、Esc、Enter）由 reka-ui 提供，无需自行处理。
