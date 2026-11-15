<template>
    <div style="font: italic 900 4rem/4rem monospace">动画组件</div>
    <span v-if="accessToken">{{ accessToken }}</span>
    <span v-else>token获取失败</span>

    <div v-if="books">
        <p v-for="article in books.list" :key="article.id">
            {{ article.title }}
        </p>
    </div>
    <p v-else>文章列表加载中...</p>

    <hr />

    <div v-if="getFirstArticle">
        <h2>{{ getFirstArticle.title }}</h2>
        <p>字数：{{ getFirstArticle.wordCount }} · 预计阅读 {{ getFirstArticle.readingTime }} 分钟</p>
        <p>作者：{{ getFirstArticle.authorName }} · 分类：{{ getFirstArticle.categoryName }}</p>
        <p v-if="getFirstArticle.tagNames.length">标签：{{ getFirstArticle.tagNames.join(" / ") }}</p>
        <p>{{ getFirstArticle.content }}</p>
    </div>
    <p v-else-if="isLoading">文章详情加载中...</p>
    <Github color="red" :size="123"></Github>
</template>

<script setup lang="ts">
/**
 * 纯类型声明没有问题，不带: 的始终是字符串常量，带: 才是Js表达式求值
 */
import Github from "../assets/icons/Github.vue";
import { useAuthStore } from "../stores/authStore.ts";
import { storeToRefs } from "pinia";

import { useArticleById, usePublishedArticles } from "../composables/fetchClient/useAriticles.ts";

const useAuth = useAuthStore();
//使用storeToRefs 解构出响应式state/getters
const { accessToken } = storeToRefs(useAuth);

// 组件顶层就开始
const { data: books } = usePublishedArticles({ page: 1, pageSize: 10 });

//
//获取id为1的文章的详细内容

const { data: getFirstArticle, isLoading } = useArticleById(1);
// 无法等到获取成功，直接赋值为undefined
</script>

<style scoped></style>
