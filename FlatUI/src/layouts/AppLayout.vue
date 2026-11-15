<script setup lang="ts">
import SiteFooter from "@/components/SiteFooter.vue";
import SiteNav from "@/components/SiteNav.vue";
import { onMounted, ref } from "vue";
import "vue-sonner/style.css";
import { Toaster } from "@/components/ui/sonner";
// const views = ["home", "shelf", "feed"] as const;
// type View = (typeof views)[number]; // ts 映射语法： 将
// const current = ref<View>("home");
</script>

<template>
  <div class="layout">
    <!-- 布局包含： 导航栏， container容器， footer -->

    <SiteNav class="header"></SiteNav>
    <!-- 将v-if或component 动态组件更换为router-view路由出口 -->
    <main class="main">
      <RouterView></RouterView>
    </main>
    <Toaster position="top-center" :duration="3000" :richColors="true" />
    <SiteFooter class="footer" />
  </div>
</template>

<style lang="css">
.layout {
  display: grid;
  grid-template-areas:
    "header header"
    "main main"
    "footer footer";
  /* footer 需要容纳友链与健康状态两行，高度改为 auto */
  grid-template-rows: 64px 1fr auto;
  /* 变为单列*/
  /*grid-template-columns: 240px 1fr;*/
  gap: 8px;
  height: 100vh; /* 撑满视口*/
  width: 100vw;
}
.header {
  grid-area: header;
}
.sidebar {
  grid-area: sidebar;
  background-color: grey;
}
.main {
  grid-area: main;
  overflow: auto; /* ova */
}
.footer {
  grid-area: footer; /* ga*/
  /*background-color: blue; bc */
}

/*
* 如果使用flex进行布局需要多一层嵌套。 columns > rows
*/

.layout-flex {
  display: flex; /*dfx*/
  flex-direction: column; /* emment: fxdc*/
}
.header-flex {
  height: 64px; /* h40, 单位默认是px, 可以选其他单位*/
  flex-shrink: 0; /*带有数字的emment fxs0*/
}
.footer-flex {
  height: 64px;
  flex-shrink: 0;
}
.body-flex {
  display: flex;
  flex: 1;
  min-height: 0;
}
.sidebar-flex {
  width: 240px;
  flex-shrink: 0; /*空间不足时，不允许收缩*/
}
.main-flex {
  flex: 1;
  overflow: auto; /* 占满剩余宽度， 超出滚动*/
}
</style>
