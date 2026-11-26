<template>
  <div class="create-post-page">
    <div class="create-container">
      <div class="create-header">
        <button @click="requestDiscard" class="back-btn">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1>Create Post</h1>
        <button @click="publishPost" class="publish-btn" :disabled="isPublishing || !canPublish">
          {{ isPublishing ? 'Publishing...' : 'Share' }}
        </button>
      </div>

      <div class="create-body">
        <!-- User Info -->
        <div class="user-row">
          <img :src="currentUser?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="user-avatar" />
          <div class="user-details">
            <span class="user-name">{{ profile?.full_name }}</span>
            <select v-model="form.audience" class="audience-select">
              <option value="public">Public</option>
              <option value="followers">Followers only</option>
            </select>
          </div>
        </div>

        <!-- Caption -->
        <textarea 
          v-model="form.caption" 
          placeholder="Write a caption..." 
          class="caption-area"
          rows="4"
        ></textarea>

        <!-- Category -->
        <select v-model="form.category" class="category-select">
          <option value="">Select a category</option>
          <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
        </select>

        <!-- Media Preview with Editor -->
        <div v-if="mediaItems.length > 0" class="media-section">
          <div class="media-carousel">
            <div 
              v-for="(item, idx) in mediaItems" 
              :key="idx" 
              class="media-slide"
              :class="{ active: currentMediaIndex === idx }"
            >
              <ImageEditor 
                v-if="item.type === 'image' && currentMediaIndex === idx"
                :image-src="item.preview"
              />
              <video v-else-if="item.type === 'video' && currentMediaIndex === idx" :src="item.preview" controls class="video-preview"></video>
            </div>
          </div>
          
          <div v-if="mediaItems.length > 1" class="carousel-dots">
            <span 
              v-for="(_, idx) in mediaItems" 
              :key="idx" 
              class="dot" 
              :class="{ active: idx === currentMediaIndex }"
              @click="currentMediaIndex = idx"
            ></span>
          </div>
          
          <button @click="removeCurrentMedia" class="remove-media">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>

        <!-- Post Type Selector -->
        <div class="post-types">
          <button 
            v-for="type in postTypes" 
            :key="type.value"
            @click="form.postType = type.value"
            class="type-btn"
            :class="{ active: form.postType === type.value }"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" v-html="type.icon"></svg>
            <span>{{ type.label }}</span>
          </button>
        </div>

        <!-- Location -->
        <div class="location-row" v-if="form.location">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span class="location-text">{{ form.location }}</span>
          <button @click="form.location = ''" class="clear-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <!-- Poll Section -->
        <div v-if="form.postType === 'poll'" class="poll-section">
          <input v-model="form.pollQuestion" placeholder="Ask your community a question..." class="poll-input" />
          <div v-for="(opt, idx) in form.pollOptions" :key="idx" class="poll-option-row">
            <input v-model="form.pollOptions[idx]" :placeholder="`Option ${idx + 1}`" class="poll-option-input" />
            <button v-if="form.pollOptions.length > 2" @click="form.pollOptions.splice(idx, 1)" class="remove-opt">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <button v-if="form.pollOptions.length < 6" @click="form.pollOptions.push('')" class="add-opt">+ Add option</button>
        </div>

        <!-- Product Section -->
        <div v-if="form.postType === 'product'" class="product-section">
          <input v-model="form.productName" placeholder="Product name" class="product-input" />
          <input v-model.number="form.productPrice" type="number" placeholder="Price (RWF)" class="product-input" />
          <textarea v-model="form.productDescription" placeholder="Description" class="product-input" rows="2"></textarea>
        </div>
      </div>

      <!-- Bottom Toolbar -->
      <div class="bottom-toolbar">
        <label class="toolbar-btn">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          <span>Add Photos</span>
          <input type="file" accept="image/*" multiple @change="handleImageSelect" hidden />
        </label>
        <label class="toolbar-btn">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
          <span>Add Video</span>
          <input type="file" accept="video/*" @change="handleVideoSelect" hidden />
        </label>
        <button @click="getLocation" class="toolbar-btn">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>{{ form.location ? 'Location added' : 'Add Location' }}</span>
        </button>
        <button @click="form.postType = form.postType === 'poll' ? 'text' : 'poll'" class="toolbar-btn">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          <span>Add Poll</span>
        </button>
        <button @click="form.postType = form.postType === 'product' ? 'text' : 'product'" class="toolbar-btn">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          <span>Sell Product</span>
        </button>
      </div>
    </div>

    <DiscardModal 
      :is-open="showDiscardModal" 
      @discard="confirmDiscard" 
      @cancel="showDiscardModal = false" 
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth' // Added global auth
import ImageEditor from '../components/ImageEditor.vue'
import DiscardModal from '../components/DiscardModal.vue'

const router = useRouter()
const { user, profile } = useAuth() // Use global auth

const isPublishing = ref(false)
const showDiscardModal = ref(false)
const currentMediaIndex = ref(0)
const mediaItems = ref([])

const categories = [
  'Crop farming', 'Livestock', 'Poultry', 'Fish farming', 'Dairy',
  'Irrigation', 'Organic farming', 'Technology', 'Harvest',
  'Market prices', 'Education', 'Questions', 'Success stories', 'Agricultural business'
]

const postTypes = [
  { value: 'text', label: 'Text', icon: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>' },
  { value: 'photo', label: 'Photo', icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>' },
  { value: 'video', label: 'Video', icon: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>' },
  { value: 'poll', label: 'Poll', icon: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>' },
  { value: 'product', label: 'Product', icon: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>' }
]

const form = ref({
  caption: '',
  category: '',
  postType: 'text',
  location: '',
  audience: 'public',
  pollQuestion: '',
  pollOptions: ['', ''],
  productName: '',
  productPrice: null,
  productDescription: ''
})

const canPublish = computed(() => {
  return form.value.caption.trim() || mediaItems.value.length > 0
})

// We removed the manual fetch since useAuth handles it globally
onMounted(() => {
  if (!user.value) router.push('/login')
})

const handleImageSelect = (event) => {
  const files = Array.from(event.target.files)
  files.forEach(file => {
    mediaItems.value.push({
      file,
      type: 'image',
      preview: URL.createObjectURL(file)
    })
  })
  if (files.length > 0 && form.value.postType === 'text') {
    form.value.postType = 'photo'
  }
}

const handleVideoSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    if (file.size > 290 * 1024 * 1024) {
      alert('Video exceeds 290MB limit.')
      return
    }
    mediaItems.value.push({
      file,
      type: 'video',
      preview: URL.createObjectURL(file)
    })
    form.value.postType = 'video'
  }
}

const removeCurrentMedia = () => {
  mediaItems.value.splice(currentMediaIndex.value, 1)
  if (currentMediaIndex.value >= mediaItems.value.length) {
    currentMediaIndex.value = Math.max(0, mediaItems.value.length - 1)
  }
}

const getLocation = () => {
  if (!navigator.geolocation) {
    alert('Geolocation not supported.')
    return
  }
  form.value.location = 'Locating...'
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords
      form.value.location = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
    },
    (error) => {
      form.value.location = ''
      if (error.code === 1) alert('Location permission denied.')
      else alert('Unable to retrieve location.')
    }
  )
}

const requestDiscard = () => {
  if (canPublish.value) {
    showDiscardModal.value = true
  } else {
    router.back()
  }
}

const confirmDiscard = () => {
  showDiscardModal.value = false
  router.back()
}

const extractHashtags = (text) => {
  const matches = text.match(/#[\w\u00C0-\u024F]+/g)
  return matches ? matches.map(h => h.substring(1).toLowerCase()) : []
}

const publishPost = async () => {
  if (!canPublish.value || !user.value) return // Updated to use user.value
  isPublishing.value = true
  
  try {
    const hashtags = extractHashtags(form.value.caption)
    const postType = mediaItems.value[0]?.type === 'video' ? 'video' : form.value.postType
    
    const { data: postData, error: postError } = await supabase
      .from('posts')
      .insert({
        user_id: user.value.id, // Updated to use user.value.id
        content: form.value.caption.trim(),
        post_type: postType,
        category: form.value.category || null,
        location: form.value.location || null,
        hashtags,
        audience: form.value.audience,
        poll_question: form.value.postType === 'poll' ? form.value.pollQuestion : null,
        poll_options: form.value.postType === 'poll' ? JSON.stringify(form.value.pollOptions.filter(o => o.trim())) : null,
        product_name: form.value.postType === 'product' ? form.value.productName : null,
        product_price: form.value.postType === 'product' ? form.value.productPrice : null,
        product_description: form.value.postType === 'product' ? form.value.productDescription : null
      })
      .select()
      .single()

    if (postError) throw postError

    const mediaRecords = []
    for (let i = 0; i < mediaItems.value.length; i++) {
      const item = mediaItems.value[i]
      const fileExt = item.file.name.split('.').pop()
      // Updated to use user.value.id
      const fileName = `${user.value.id}-${Date.now()}-${i}.${fileExt}`
      
      const { error: uploadError } = await supabase.storage
        .from('post-images')
        .upload(fileName, item.file)
      
      if (uploadError) throw uploadError
      
      const { data } = supabase.storage.from('post-images').getPublicUrl(fileName)
      mediaRecords.push({
        post_id: postData.id,
        media_url: data.publicUrl,
        media_type: item.type,
        sort_order: i
      })
    }

    if (mediaRecords.length > 0) {
      const { error: mediaError } = await supabase.from('post_media').insert(mediaRecords)
      if (mediaError) throw mediaError
    }

    router.push('/app/feed')
  } catch (error) {
    console.error('Publish error:', error)
    alert('Failed to publish: ' + error.message)
  } finally {
    isPublishing.value = false
  }
}
</script>

<style scoped>
.create-post-page {
  min-height: 100vh;
  background: var(--color-cream);
  padding-bottom: 2rem;
}

.create-container {
  max-width: 600px;
  margin: 0 auto;
  background: var(--color-white);
  min-height: 100vh;
}

.create-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  border-bottom: 1px solid var(--color-border);
  position: sticky;
  top: 0;
  background: var(--color-white);
  z-index: 10;
}

.create-header h1 {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-text-dark);
  margin: 0;
}

.back-btn, .publish-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.95rem;
  padding: 0.5rem;
}

.back-btn { color: var(--color-text-dark); }
.publish-btn { color: var(--color-primary); }
.publish-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.create-body { padding: 1rem; }

.user-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.user-details {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.user-name {
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--color-text-dark);
}

.audience-select {
  font-size: 0.8rem;
  color: var(--color-text-muted);
  border: none;
  background: none;
  cursor: pointer;
  padding: 0;
}

.caption-area {
  width: 100%;
  border: none;
  resize: none;
  font-family: inherit;
  font-size: 1rem;
  outline: none;
  color: var(--color-text-dark);
  margin-bottom: 1rem;
  min-height: 100px;
}

.caption-area::placeholder { color: var(--color-text-muted); }

.category-select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  color: var(--color-text-dark);
  background: var(--color-white);
  margin-bottom: 1rem;
  cursor: pointer;
}

.media-section {
  position: relative;
  margin-bottom: 1rem;
}

.media-carousel {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-md);
}

.media-slide { display: none; }
.media-slide.active { display: block; }

.video-preview {
  width: 100%;
  max-height: 400px;
  border-radius: var(--radius-md);
}

.carousel-dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 0.75rem;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-border);
  cursor: pointer;
  transition: background 0.2s;
}

.dot.active { background: var(--color-primary); }

.remove-media {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(0,0,0,0.7);
  color: white;
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.post-types {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 1rem;
  margin-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}

.type-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.9rem;
  background: var(--color-cream);
  border: 1px solid var(--color-border);
  border-radius: 20px;
  font-size: 0.85rem;
  color: var(--color-text-dark);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.type-btn.active {
  background: var(--color-primary);
  color: white;
  border-color: var(--color-primary);
}

.location-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background: var(--color-cream);
  border-radius: var(--radius-md);
  margin-bottom: 1rem;
  color: var(--color-text-muted);
}

.location-text {
  flex: 1;
  font-size: 0.9rem;
  color: var(--color-text-dark);
}

.clear-btn {
  background: none;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  padding: 0.25rem;
}

.poll-section, .product-section {
  background: var(--color-cream);
  padding: 1rem;
  border-radius: var(--radius-md);
  margin-bottom: 1rem;
}

.poll-input, .product-input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  margin-bottom: 0.5rem;
  font-family: inherit;
  font-size: 0.9rem;
  background: var(--color-white);
}

.poll-option-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.poll-option-input {
  flex: 1;
  padding: 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
}

.remove-opt {
  background: #fee2e2;
  border: none;
  color: #dc2626;
  width: 32px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.add-opt {
  background: none;
  border: 1px dashed var(--color-primary);
  color: var(--color-primary);
  padding: 0.5rem 1rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 0.85rem;
}

.bottom-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 1rem;
  border-top: 1px solid var(--color-border);
  background: var(--color-white);
  position: sticky;
  bottom: 0;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.6rem 0.9rem;
  background: var(--color-cream);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-dark);
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 0.2s;
}

.toolbar-btn:hover {
  background: #e2e8e4;
  border-color: var(--color-primary);
}
</style>