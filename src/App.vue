<template>
  <!-- Loading Screen -->
  <div v-if="isLoading" class="app-loader">
    <img src="/AgriConnect Community Farm Logo.png" alt="AgriConnect Loading" class="loader-logo" />
    <p class="loader-text">Loading...</p>
  </div>

  <!-- Main App with Page Transitions -->
  <router-view v-slot="{ Component }">
    <transition name="page" mode="out-in">
      <!-- ADDED "&& Component" HERE TO PREVENT THE CRASH -->
      <component v-if="!isLoading && Component" :is="Component" />
    </transition>
  </router-view>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const isLoading = ref(true)

onMounted(() => {
  // Slight delay to allow auth to settle before rendering
  setTimeout(() => {
    isLoading.value = false
  }, 500)
})
</script>

<style>
/* Loader Styles */
.app-loader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 50%, #a5d6a7 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loader-logo {
  width: 120px;
  height: auto;
  animation: pulseLogo 1s infinite ease-in-out;
  margin-bottom: 1rem;
}

.loader-text {
  color: #2e7d32;
  font-size: 1.1rem;
  font-weight: 600;
  letter-spacing: 0.05em;
}

@keyframes pulseLogo {
  0%, 100% { transform: scale(1); opacity: 0.9; }
  50% { transform: scale(1.05); opacity: 1; }
}

/* Page Transition Animations */
.page-enter-active,
.page-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>