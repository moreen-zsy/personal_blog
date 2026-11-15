# Carousel 轮播

轮播组件族，底层基于 [embla-carousel-vue](https://www.embla-carousel.com/)，通过 provide/inject 在子组件间共享 embla 实例，支持横/纵向、插件、键盘翻页与自定义按钮。

## 文件组成

| 文件 | 导出名 | 说明 |
| --- | --- | --- |
| `Carousel.vue` | `Carousel` | 根组件：初始化 embla、提供注入状态、键盘翻页 |
| `CarouselContent.vue` | `CarouselContent` | 滑动视口（`ref` 绑定 embla 节点） |
| `CarouselItem.vue` | `CarouselItem` | 单个幻灯片 |
| `CarouselPrevious.vue` | `CarouselPrevious` | "上一个"按钮（自动禁用） |
| `CarouselNext.vue` | `CarouselNext` | "下一个"按钮（自动禁用） |
| `useCarousel.ts` | `useCarousel` | 在子组件中读取轮播状态的组合式函数 |
| `interface.ts` | `CarouselApi` 等类型 | Props / Emits / API 类型定义 |
| `index.ts` | — | 统一导出 |

## 导入

```ts
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import type { CarouselApi } from "@/components/ui/carousel";
```

## Props / Emits

### Carousel

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `opts` | `EmblaOptions` | — | embla 配置（`loop`、`align`、`slidesToScroll` 等） |
| `plugins` | `EmblaPlugin[]` | — | embla 插件 |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | 滑动方向 |
| `class` | `string \| class[]` | — | 追加样式 |

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `init-api` | `CarouselApi` | embla 实例就绪后触发，用于读取当前页/监听变化 |

`Carousel` 也会向默认插槽透出 `{ carouselApi, canScrollPrev, canScrollNext, scrollPrev, scrollNext, orientation }`，并通过 `defineExpose` 暴露同名属性。

### CarouselPrevious / CarouselNext

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `ButtonVariants["variant"]` | `"outline"` | 内部 Button 变体 |
| `size` | `ButtonVariants["size"]` | `"icon-sm"` | 内部 Button 尺寸 |

内容可用默认插槽替换（默认是 Chevron 图标 + `sr-only` 文案）。

## 用法

项目中 [HomeView.vue](../../../views/HomeView.vue) 的实际写法：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import type { CarouselApi } from "@/components/ui/carousel";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";

const currentSlide = ref(0);
const totalSlides = ref(projects.length);

function onInitApi(api: CarouselApi | undefined) {
  if (!api) return;
  const sync = () => { currentSlide.value = api.selectedScrollSnap(); };
  api.on("select", sync);
  sync();
}
</script>

<template>
  <Carousel :opts="{ loop: true }" @init-api="onInitApi">
    <!-- 按钮可放在任意位置（默认绝对定位，用 class 改成 static 即可） -->
    <div class="flex gap-2">
      <CarouselPrevious class="static my-auto size-11 rounded-none">←</CarouselPrevious>
      <CarouselNext class="static my-auto size-11 rounded-none">→</CarouselNext>
    </div>

    <CarouselContent class="mt-6">
      <CarouselItem v-for="p in projects" :key="p.title" class="md:basis-1/2 lg:basis-1/3">
        <Card class="gap-0 rounded-none border-2 border-border py-0">
          <CardContent>
            <CardTitle>{{ p.title }}</CardTitle>
            <CardDescription>{{ p.desc }}</CardDescription>
          </CardContent>
        </Card>
      </CarouselItem>
    </CarouselContent>
  </Carousel>
</template>
```

自定义每屏数量：给 `CarouselItem` 加 basis 类（`basis-full` / `md:basis-1/2` / `lg:basis-1/3`），或在 `opts` 里配 `slidesToScroll`。

## 注意事项

- `useCarousel()` 必须在 `<Carousel>` 内部调用，否则抛出 `useCarousel must be used within a <Carousel />`。
- `CarouselContent` 的每个 `CarouselItem` 自带 `pl-4`（纵向为 `pt-4`）作为间距，无需再加 margin。
- 默认按钮绝对定位在视口左/右侧（`-left-12` / `-top-12`）；像首页那样放到标题栏里时用 `class="static ..."` 覆盖定位。
- 根元素可聚焦并支持 ←/→（横向）或 ↑/↓（纵向）键盘翻页。
- 纵向轮播需给容器显式高度（如 `class="h-80"`）。
