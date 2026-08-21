<template>
    <div style="font: italic 900 4rem/4rem monospace">动画组件</div>
    <span v-if="accessToken">{{ accessToken }}</span>
    <span v-else>token获取失败</span>

    <p>{{ books }}</p>
    <Github color="red" :size="123"></Github>
</template>

<script setup lang="ts">
/**
 * 纯类型声明没有问题，不带: 的始终是字符串常量，带: 才是Js表达式求值
 */
import { onMounted, ref, toRefs, useAttrs } from "vue";
import Github from "../assets/icons/Github.vue";
import { useAuthStore } from "../stores/authStore.ts";
import { storeToRefs } from "pinia";

import { usePublishedArticles } from "../composables/fetchClient/useAriticles.ts";

const useAuth = useAuthStore();
//使用storeToRefs 解构出响应式state/getters
const { accessToken } = storeToRefs(useAuth);

// 组件顶层就开始
const { data: books } = usePublishedArticles({ page: 1, pageSize: 10 });

//
</script>

<style scoped></style>
