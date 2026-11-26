<template>
  <Transition name="fade">
    <div v-if="isOpen" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Create Story</h3>
          <button @click="closeModal" class="close-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div class="modal-body">
          <div v-if="!selectedFile && !isUploading" class="upload-area">
            <label class="upload-label">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <p>Click to select a photo from your farm</p>
              <input type="file" accept="image/*" @change="handleFileSelect" hidden />
            </label>
          </div>

          <div v-else-if="imagePreview && !isUploading" class="preview-area">
            <img :src="imagePreview" class="story-preview" />
            <textarea v-model="textOverlay" placeholder="Add a caption to your story..." class="story-text-input"></textarea>
          </div>

          <div v-if="isUploading" class="loading-area">
            <div class="spinner"></div>
            <p>Publishing your story...</p>
          </div>
        </div>

        <div class="modal-footer" v-if="imagePreview && !isUploading">
          <button @click="resetSelection" class="btn-secondary">Cancel</button>
          <button @click="publishStory" class="btn-primary" :disabled="!imagePreview">Share to Story</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

const props = defineProps({
  isOpen: Boolean,
  currentUser: Object
})

const emit = defineEmits(['close', 'story-created'])

const selectedFile = ref(null)
const imagePreview = ref(null)
const textOverlay = ref('')
const isUploading = ref(false)

const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    selectedFile.value = file
    imagePreview.value = URL.createObjectURL(file)
  }
}

const resetSelection = () => {
  selectedFile.value = null
  imagePreview.value = null
  textOverlay.value = ''
}

const publishStory = async () => {
  if (!selectedFile.value || !props.currentUser) return
  isUploading.value = true

  try {
    const fileExt = selectedFile.value.name.split('.').pop()
    const fileName = `${props.currentUser.id}-${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('story-media')
      .upload(fileName, selectedFile.value)

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from('story-media').getPublicUrl(fileName)

    const { error: dbError } = await supabase.from('stories').insert({
      user_id: props.currentUser.id,
      media_url: data.publicUrl,
      media_type: 'image',
      text_overlay: textOverlay.value
    })

    if (dbError) throw dbError

    emit('story-created')
    resetSelection()
    closeModal()
  } catch (error) {
    console.error('Error creating story:', error)
    alert('Failed to create story. Please try again.')
  } finally {
    isUploading.value = false
  }
}

const closeModal = () => emit('close')
</script>

<style scoped>
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 1000; backdrop-filter: blur(4px); }
.modal-content { background: var(--color-white); border-radius: var(--radius-lg); width: 90%; max-width: 450px; overflow: hidden; box-shadow: var(--shadow-lg); }
.modal-header { padding: 1.25rem; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; }
.modal-header h3 { margin: 0; font-size: 1.1rem; font-weight: 700; color: var(--color-text-dark); }
.close-btn { background: none; border: none; cursor: pointer; color: var(--color-text-muted); padding: 0.25rem; }
.modal-body { padding: 1.5rem; min-height: 300px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.upload-area { text-align: center; width: 100%; }
.upload-label { cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 2rem; border: 2px dashed var(--color-border); border-radius: var(--radius-md); transition: all 0.2s; }
.upload-label:hover { border-color: var(--color-primary); background: #F0FDF4; }
.upload-label p { color: var(--color-text-muted); font-size: 0.9rem; margin: 0; }
.preview-area { width: 100%; position: relative; }
.story-preview { width: 100%; max-height: 400px; object-fit: cover; border-radius: var(--radius-md); }
.story-text-input { width: 100%; margin-top: 1rem; padding: 0.75rem; border: 1px solid var(--color-border); border-radius: var(--radius-md); font-family: inherit; resize: none; outline: none; }
.story-text-input:focus { border-color: var(--color-primary); }
.loading-area { text-align: center; }
.spinner { width: 40px; height: 40px; border: 3px solid var(--color-cream); border-top-color: var(--color-primary); border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 1rem; }
@keyframes spin { to { transform: rotate(360deg); } }
.modal-footer { padding: 1rem 1.25rem; border-top: 1px solid var(--color-border); display: flex; justify-content: flex-end; gap: 0.75rem; }
.btn-primary, .btn-secondary { padding: 0.6rem 1.25rem; border-radius: var(--radius-md); font-weight: 600; font-size: 0.9rem; cursor: pointer; border: none; transition: all 0.2s; }
.btn-primary { background: var(--color-primary); color: white; }
.btn-primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-secondary { background: var(--color-cream); color: var(--color-text-dark); }
.btn-secondary:hover { background: #E2E8E4; }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>