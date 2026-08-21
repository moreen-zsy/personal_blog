<script setup lang="ts">
import Navbar from "@/Navbar.vue";
import TerminalThreads from "@/TerminalThreads.vue";
import HeroSection from "@/HeroSection.vue";
import ProjectSection from "@/ProjectSection.vue";
import SkillsSection from "@/SkillsSection.vue";
import Footer from "@/footer/Footer.vue";
</script>

<template>
  <div class="relative min-h-screen bg-[#050505] text-white overflow-x-hidden">
    <!-- Scanline overlay -->
    <div class="scanline-overlay" />

    <!-- Navigation -->
    <Navbar />

    <!-- Main content -->
    <main class="relative">
      <TerminalThreads />
      <HeroSection />
      <ProjectSection />
      <SkillsSection />
    </main>
    <!-- Footer -->
    <Footer />
  </div>
</template>
