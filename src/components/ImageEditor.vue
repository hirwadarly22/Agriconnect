<template>
  <div class="image-editor-container">
    <img :src="imageSrc" alt="Post preview" class="image-preview" />
  </div>
</template>

<script setup>
defineProps({
  imageSrc: {
    type: String,
    required: true
  }
})
</script>

<style scoped>
.image-editor-container {
  width: 100%;
  background: #000;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: var(--radius-md);
  overflow: hidden;
  min-height: 200px;
}

.image-preview {
  max-width: 100%;
  max-height: 500px;
  object-fit: contain;
  display: block;
}
</style>