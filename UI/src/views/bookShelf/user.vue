<template>
  <div>用户个人中心{{ route.params?.id }}</div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
const route = useRoute();
const router = useRouter();
</script>
