<script setup lang="ts">
import Navbar from './components/Navbar.vue';
import TerminalThreads from './components/TerminalThreads.vue';
import HeroSection from './components/HeroSection.vue';
import ProjectSection from './components/ProjectSection.vue';
import SkillsSection from './components/SkillsSection.vue';
import Footer from './components/Footer.vue';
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
