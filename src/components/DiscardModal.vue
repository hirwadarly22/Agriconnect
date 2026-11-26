<template>
  <Transition name="fade">
    <div v-if="isOpen" class="discard-overlay" @click.self="emit('cancel')">
      <div class="discard-modal">
        <h2 class="discard-title">Discard post?</h2>
        <p class="discard-subtitle">If you leave, your edits won't be saved.</p>
        <div class="discard-actions">
          <button @click="emit('discard')" class="discard-btn">Discard</button>
          <div class="divider"></div>
          <button @click="emit('cancel')" class="cancel-btn">Cancel</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
defineProps({ isOpen: Boolean })
const emit = defineEmits(['discard', 'cancel'])
</script>

<style scoped>
.discard-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.discard-modal {
  background: #262626;
  border-radius: 12px;
  width: 90%;
  max-width: 400px;
  overflow: hidden;
  text-align: center;
}

.discard-title {
  color: #ffffff;
  font-size: 1.1rem;
  font-weight: 700;
  margin: 1.25rem 0 0.5rem;
}

.discard-subtitle {
  color: #a8a8a8;
  font-size: 0.9rem;
  margin: 0 1rem 1rem;
}

.discard-actions {
  border-top: 1px solid #363636;
}

.discard-btn, .cancel-btn {
  width: 100%;
  padding: 1rem;
  background: none;
  border: none;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.discard-btn {
  color: #ed4956;
}

.discard-btn:hover {
  background: #363636;
}

.divider {
  height: 1px;
  background: #363636;
}

.cancel-btn {
  color: #ffffff;
}

.cancel-btn:hover {
  background: #363636;
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>