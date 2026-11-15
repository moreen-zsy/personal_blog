# Sonner 轻提示（Toast）

Toast 轻提示组件，对 [vue-sonner](https://vue-sonner.zerofs.dev/)（shadcn 官方同款 Sonner 的 Vue 移植）做了主题定制：颜色跟随 CSS 变量、圆角 2xl、内置 Lucide 图标。

## 文件组成

| 文件 | 导出名 | 说明 |
| --- | --- | --- |
| `Sonner.vue` | `Toaster` | Toaster 容器组件（文件名与导出名不同） |
| `index.ts` | `Toaster` | 统一导出 |

## 导入

```ts
import { Toaster } from "@/components/ui/sonner";
import { toast } from "vue-sonner"; // 触发提示的 API
```

## 用法

### 1. 在布局中挂载一次 Toaster

项目在 [AppLayout.vue](../../../layouts/AppLayout.vue) 中全局挂载：

```vue
<script setup lang="ts">
import { Toaster } from "@/components/ui/sonner";
</script>

<template>
  <main><!-- 页面 --></main>
  <Toaster position="top-center" :duration="3000" :rich-colors="true" />
</template>
```

### 2. 在任意位置触发提示

```ts
import { toast } from "vue-sonner";

toast.success("登录成功");
toast.error("验证码已过期");
toast.info("该标签已存在");
toast.warning("即将跳转");
toast.loading("提交中…");
toast.dismiss(); // 关闭全部
```

带操作按钮 / 自定义时长：

```ts
toast.success("已保存", { duration: 5000 });

toast.error("删除失败", {
  action: {
    label: "重试",
    onClick: () => retry(),
  },
});
```

## Props

`Toaster` 透传 `vue-sonner` 的 `ToasterProps`，常用项：

| Prop | 类型 | 说明 |
| --- | --- | --- |
| `position` | `"top-left" \| "top-center" \| "top-right" \| "bottom-left" \| "bottom-center" \| "bottom-right"` | 弹出位置 |
| `duration` | `number` | 默认停留时长（ms） |
| `richColors` | `boolean` | 成功/错误等使用语义色 |
| `theme` | `"light" \| "dark" \| "system"` | 主题（默认跟随系统） |
| `toastOptions` | `object` | 覆盖单条 toast 的 class/style |

组件内置：`--normal-bg/text/border` 等变量映射到 `--popover` 等主题色，图标插槽使用 `CircleCheckIcon` / `InfoIcon` / `TriangleAlertIcon` / `OctagonXIcon` / `Loader2Icon`（旋转）/ `XIcon`。

## 注意事项

- **Toaster 只需挂载一次**（通常在根布局），重复挂载会叠出多套容器。
- 该目录导出名是 `Toaster` 而不是 `Sonner`：`import { Toaster } from "@/components/ui/sonner"`。
- 触发 API 来自 `vue-sonner` 包本身，不由本目录导出。
- 项目当前统一配置：`position="top-center"`、`duration=3000`、`richColors`，新增页面直接 `toast.*` 即可，无需再传位置参数。
