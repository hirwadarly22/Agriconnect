<template>
  <Transition name="fade">
    <div v-if="isOpen" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Create Post</h3>
          <button @click="closeModal" class="close-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div class="modal-body">
          <div class="user-info-row">
            <img :src="currentUser?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="user-avatar" />
            <div>
              <p class="user-name">{{ currentUser?.full_name }}</p>
              <select v-model="form.category" class="category-select">
                <option value="">Select category</option>
                <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>
          </div>

          <textarea 
            v-model="form.caption" 
            placeholder="What is happening on your farm today? Use #hashtags." 
            class="caption-input"
            rows="4"
          ></textarea>

          <div v-if="selectedFiles.length > 0" class="media-preview-grid">
            <div v-for="(file, idx) in selectedFiles" :key="idx" class="preview-item">
              <img v-if="file.type.startsWith('image/')" :src="file.preview" class="preview-image" />
              <video v-else :src="file.preview" class="preview-video" controls></video>
              <button @click="removeMedia(idx)" class="remove-media-btn">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>

          <div class="input-row" v-if="form.location">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span class="location-text">{{ form.location }}</span>
            <button @click="form.location = ''" class="clear-location">x</button>
          </div>

          <div class="toolbar">
            <label class="tool-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span>Photo</span>
              <input type="file" accept="image/*" multiple @change="handleMediaSelect" hidden />
            </label>
            <label class="tool-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
              <span>Video (Max 290MB)</span>
              <input type="file" accept="video/*" @change="handleVideoSelect" hidden />
            </label>
            <button class="tool-btn" @click="getLocation">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>{{ form.location ? 'Update Location' : 'Add Location' }}</span>
            </button>
          </div>
        </div>

        <div class="modal-footer">
          <button @click="closeModal" class="btn-secondary">Cancel</button>
          <button @click="publishPost" class="btn-primary" :disabled="isPublishing || (!form.caption.trim() && selectedFiles.length === 0)">
            {{ isPublishing ? 'Publishing...' : 'Publish' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch } from 'vue'
import { supabase } from '../lib/supabase'

const props = defineProps({
  isOpen: Boolean,
  currentUser: Object
})

const emit = defineEmits(['close', 'post-created'])

const categories = [
  'Crop farming', 'Livestock', 'Poultry', 'Fish farming', 'Dairy',
  'Irrigation', 'Organic farming', 'Technology', 'Harvest',
  'Market prices', 'Education', 'Questions', 'Success stories', 'Agricultural business'
]

const form = ref({
  caption: '',
  category: '',
  location: ''
})

const selectedFiles = ref([])
const isPublishing = ref(false)

const handleMediaSelect = (event) => {
  const files = Array.from(event.target.files)
  files.forEach(file => {
    selectedFiles.value.push({
      file,
      type: file.type,
      preview: URL.createObjectURL(file)
    })
  })
}

const handleVideoSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    if (file.size > 290 * 1024 * 1024) {
      alert('Video is too large. Maximum size is 290MB.')
      return
    }
    selectedFiles.value.push({
      file,
      type: file.type,
      preview: URL.createObjectURL(file)
    })
  }
}

const removeMedia = (idx) => {
  selectedFiles.value.splice(idx, 1)
}

const getLocation = () => {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.')
    return
  }
  
  form.value.location = 'Locating...'
  
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords
      // In a real app, you would send these coordinates to a reverse geocoding API (like Google Maps or OpenStreetMap)
      // For now, we will save the exact coordinates so it is real data.
      form.value.location = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
    },
    (error) => {
      form.value.location = ''
      if (error.code === 1) alert('Location permission denied. Please enable location access in your browser settings.')
      else alert('Unable to retrieve your location.')
    }
  )
}

const extractHashtags = (text) => {
  const matches = text.match(/#[\w\u00C0-\u024F]+/g)
  return matches ? matches.map(h => h.substring(1).toLowerCase()) : []
}

const publishPost = async () => {
  if (!props.currentUser) return
  if (!form.value.caption.trim() && selectedFiles.value.length === 0) return
  
  isPublishing.value = true
  
  try {
    const hashtags = extractHashtags(form.value.caption)
    
    const { data: postData, error: postError } = await supabase
      .from('posts')
      .insert({
        user_id: props.currentUser.id,
        content: form.value.caption.trim(),
        post_type: selectedFiles.value[0]?.type.startsWith('video/') ? 'video' : 'photo',
        category: form.value.category || null,
        location: form.value.location || null,
        hashtags
      })
      .select()
      .single()

    if (postError) throw postError

    const mediaUrls = []
    for (const item of selectedFiles.value) {
      const fileExt = item.file.name.split('.').pop()
      const fileName = `${props.currentUser.id}-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      
      const { error: uploadError } = await supabase.storage
        .from('post-images')
        .upload(fileName, item.file)
      
      if (uploadError) throw uploadError
      
      const { data } = supabase.storage.from('post-images').getPublicUrl(fileName)
      mediaUrls.push({ url: data.publicUrl, type: item.type.startsWith('video/') ? 'video' : 'image' })
    }

    if (mediaUrls.length > 0) {
      const mediaRecords = mediaUrls.map((m, idx) => ({
        post_id: postData.id,
        media_url: m.url,
        media_type: m.type,
        sort_order: idx
      }))
      
      const { error: mediaError } = await supabase.from('post_media').insert(mediaRecords)
      if (mediaError) throw mediaError
    }

    emit('post-created')
    resetForm()
    closeModal()
  } catch (error) {
    console.error('Error creating post:', error)
    alert('Failed to create post: ' + error.message)
  } finally {
    isPublishing.value = false
  }
}

const resetForm = () => {
  form.value = { caption: '', category: '', location: '' }
  selectedFiles.value = []
}

const closeModal = () => emit('close')

watch(() => props.isOpen, (val) => {
  if (val) resetForm()
})
</script>

<style scoped>
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 1000; backdrop-filter: blur(4px); }
.modal-content { background: var(--color-white); border-radius: var(--radius-lg); width: 95%; max-width: 550px; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-lg); }
.modal-header { padding: 1.25rem; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; background: var(--color-white); z-index: 10; }
.modal-header h3 { margin: 0; font-size: 1.1rem; font-weight: 700; color: var(--color-text-dark); }
.close-btn { background: none; border: none; cursor: pointer; color: var(--color-text-muted); padding: 0.25rem; }
.modal-body { padding: 1.25rem; }

.user-info-row { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
.user-avatar { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; }
.user-name { font-weight: 600; font-size: 0.95rem; margin: 0 0 0.25rem 0; color: var(--color-text-dark); }
.category-select { padding: 0.35rem 0.5rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); font-size: 0.8rem; color: var(--color-text-muted); background: var(--color-white); cursor: pointer; }

.caption-input { width: 100%; border: none; resize: none; font-family: inherit; font-size: 1rem; outline: none; color: var(--color-text-dark); min-height: 80px; margin-bottom: 1rem; }
.caption-input::placeholder { color: var(--color-text-muted); }

.media-preview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-bottom: 1rem; }
.preview-item { position: relative; aspect-ratio: 1; border-radius: var(--radius-sm); overflow: hidden; background: #000; }
.preview-image, .preview-video { width: 100%; height: 100%; object-fit: cover; }
.remove-media-btn { position: absolute; top: 4px; right: 4px; background: rgba(0,0,0,0.7); color: white; border: none; width: 24px; height: 24px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; }

.input-row { display: flex; align-items: center; gap: 0.5rem; padding: 0.6rem 0.75rem; background: var(--color-cream); border-radius: var(--radius-md); margin-bottom: 1rem; color: var(--color-text-muted); }
.location-text { flex: 1; font-size: 0.9rem; color: var(--color-text-dark); }
.clear-location { background: none; border: none; color: var(--color-text-muted); cursor: pointer; font-weight: bold; }

.toolbar { display: flex; gap: 0.5rem; padding-top: 1rem; border-top: 1px solid var(--color-border); flex-wrap: wrap; }
.tool-btn { display: flex; align-items: center; gap: 0.4rem; padding: 0.5rem 0.75rem; background: var(--color-cream); border: none; color: var(--color-text-dark); cursor: pointer; font-size: 0.85rem; border-radius: var(--radius-sm); transition: all 0.2s; }
.tool-btn:hover { background: #E2E8E4; }

.modal-footer { padding: 1rem 1.25rem; border-top: 1px solid var(--color-border); display: flex; justify-content: flex-end; gap: 0.75rem; position: sticky; bottom: 0; background: var(--color-white); }
.btn-primary, .btn-secondary { padding: 0.6rem 1.25rem; border-radius: var(--radius-md); font-weight: 600; font-size: 0.9rem; cursor: pointer; border: none; transition: all 0.2s; }
.btn-primary { background: var(--color-primary); color: white; }
.btn-primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-secondary { background: var(--color-cream); color: var(--color-text-dark); }
.btn-secondary:hover { background: #E2E8E4; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>