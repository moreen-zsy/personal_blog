<template>
  <div class="relative min-h-screen overflow-x-hidden bg-[#050505] text-white">
    <!-- Scanline overlay -->
    <div class="scanline-overlay" />
    <!--通用导航栏，-->
    >
    <Navbar></Navbar>

    <RouterView></RouterView>

    <!--通用一个页脚-->
    <Footer />
  </div>
</template>

<script setup lang="ts">
import Navbar from "@/views/landPage/Navbar.vue";
import Footer from "../../views/landPage/Footer.vue";
</script>

<style scoped></style>
