<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

import AppLayout from "./layouts/AppLayout.vue";
</script>

<template>
  <!-- 注册sonner,toast,message全局组件，使用provide/inject传递状态 -->

  <RouterView></RouterView>
</template>
