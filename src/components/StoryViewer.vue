<template>
  <Transition name="fade">
    <div v-if="isOpen" class="story-viewer" @click="handleBackgroundClick">
      <!-- Progress Bars -->
      <div class="progress-container">
        <div v-for="(story, index) in stories" :key="story.id" class="progress-bar-bg">
          <div 
            class="progress-bar-fill" 
            :class="{ active: index === currentIndex, completed: index < currentIndex }"
            :style="index === currentIndex ? { width: `${progress}%` } : {}"
          ></div>
        </div>
      </div>

      <!-- Header -->
      <header class="story-header">
        <div class="story-user">
          <img :src="currentStory?.profiles?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="user-avatar" />
          <div class="user-info">
            <span class="user-name">{{ currentStory?.profiles?.full_name || 'User' }}</span>
            <span class="story-time">{{ formatTime(currentStory?.created_at) }}</span>
          </div>
        </div>
        <div class="header-actions">
          <!-- Viewers Button (Only visible to story owner) -->
          <button v-if="isOwner" @click.stop="toggleViewers" class="viewers-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            <span>{{ viewersCount }}</span>
          </button>
          <button @click.stop="closeViewer" class="close-btn">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </header>

      <!-- Story Content -->
      <div class="story-content" @click.stop="handleContentClick">
        <img v-if="currentStory?.media_url" :src="currentStory.media_url" class="story-media" />
        <div v-if="currentStory?.text_overlay" class="story-text-overlay">
          <p>{{ currentStory.text_overlay }}</p>
        </div>
      </div>

      <!-- Navigation Areas -->
      <div class="nav-area left" @click.stop="prevStory"></div>
      <div class="nav-area right" @click.stop="nextStory"></div>

      <!-- Viewers Modal -->
      <div v-if="showViewers" class="viewers-modal" @click.stop>
        <div class="viewers-header">
          <h3>Viewers</h3>
          <button @click="showViewers = false" class="close-modal-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="viewers-list">
          <div v-if="isLoadingViewers" class="loading-viewers">Loading...</div>
          <div v-else-if="viewersList.length === 0" class="empty-viewers">No views yet.</div>
          <div v-for="view in viewersList" :key="view.viewer_id" class="viewer-item">
            <img :src="view.profiles?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="viewer-avatar" />
            <span class="viewer-name">{{ view.profiles?.full_name || 'Anonymous' }}</span>
            <span class="viewer-time">{{ formatTime(view.viewed_at) }}</span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { supabase } from '../lib/supabase'

const props = defineProps({
  stories: { type: Array, default: () => [] },
  initialIndex: { type: Number, default: 0 },
  isOpen: { type: Boolean, default: false },
  currentUser: { type: Object, default: null }
})

const emit = defineEmits(['close'])

const currentIndex = ref(props.initialIndex)
const progress = ref(0)
const isPaused = ref(false)
const showViewers = ref(false)
const viewersList = ref([])
const isLoadingViewers = ref(false)
let timer = null
const DURATION = 5000

const currentStory = computed(() => props.stories[currentIndex.value])
const isOwner = computed(() => props.currentUser && currentStory.value && props.currentUser.id === currentStory.value.user_id)
const viewersCount = computed(() => viewersList.value.length)

const startTimer = () => {
  clearInterval(timer)
  progress.value = 0
  const startTime = Date.now()
  
  timer = setInterval(() => {
    if (!isPaused.value) {
      const elapsed = Date.now() - startTime
      progress.value = Math.min((elapsed / DURATION) * 100, 100)
      if (progress.value >= 100) nextStory()
    }
  }, 50)
}

const nextStory = () => {
  if (currentIndex.value < props.stories.length - 1) {
    currentIndex.value++
    startTimer()
  } else {
    closeViewer()
  }
}

const prevStory = () => {
  if (currentIndex.value > 0) {
    currentIndex.value--
    startTimer()
  } else {
    progress.value = 0
    startTimer()
  }
}

const registerView = async () => {
  if (!props.currentUser || !currentStory.value) return
  
  // Upsert ensures we don't get duplicate view errors if they watch it twice
  await supabase.from('story_views').upsert({
    story_id: currentStory.value.id,
    viewer_id: props.currentUser.id
  }, { onConflict: 'story_id,viewer_id' })
  
  // Refresh viewers list if owner
  if (isOwner.value) {
    await fetchViewers()
  }
}

const fetchViewers = async () => {
  if (!currentStory.value) return
  isLoadingViewers.value = true
  const { data } = await supabase
    .from('story_views')
    .select('viewer_id, viewed_at, profiles(full_name, avatar_url)')
    .eq('story_id', currentStory.value.id)
    .order('viewed_at', { ascending: false })
  
  viewersList.value = data || []
  isLoadingViewers.value = false
}

const toggleViewers = async () => {
  showViewers.value = !showViewers.value
  if (showViewers.value) {
    await fetchViewers()
  }
}

const handleContentClick = (e) => {
  const width = e.currentTarget.offsetWidth
  if (e.clientX < width / 2) prevStory()
  else nextStory()
}

const handleBackgroundClick = () => {
  // Prevents closing when clicking content
}

const closeViewer = () => {
  emit('close')
  clearInterval(timer)
}

const handleKeydown = (e) => {
  if (e.key === 'Escape') closeViewer()
  if (e.key === 'ArrowRight') nextStory()
  if (e.key === 'ArrowLeft') prevStory()
}

watch(() => props.isOpen, (val) => {
  if (val) {
    currentIndex.value = props.initialIndex
    document.body.style.overflow = 'hidden'
    registerView() // Register view immediately when opened
    startTimer()
    window.addEventListener('keydown', handleKeydown)
  } else {
    document.body.style.overflow = ''
    window.removeEventListener('keydown', handleKeydown)
    showViewers.value = false
  }
})

// Re-register view and fetch viewers when story index changes
watch(currentIndex, () => {
  registerView()
  if (isOwner.value) fetchViewers()
})

onUnmounted(() => {
  clearInterval(timer)
  document.body.style.overflow = ''
})

const formatTime = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const diff = (new Date() - date) / 1000
  if (diff < 60) return 'Just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return date.toLocaleDateString()
}
</script>

<style scoped>
.story-viewer { position: fixed; inset: 0; background: #000; z-index: 1000; display: flex; flex-direction: column; color: white; }
.progress-container { display: flex; gap: 4px; padding: 12px 12px 0; position: absolute; top: 0; left: 0; right: 0; z-index: 10; }
.progress-bar-bg { flex: 1; height: 3px; background: rgba(255, 255, 255, 0.3); border-radius: 2px; overflow: hidden; }
.progress-bar-fill { height: 100%; background: white; width: 0; }

.story-header { display: flex; justify-content: space-between; align-items: center; padding: 16px; position: absolute; top: 20px; left: 0; right: 0; z-index: 10; background: linear-gradient(to bottom, rgba(0,0,0,0.6), transparent); }
.story-user { display: flex; align-items: center; gap: 12px; }
.user-avatar { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid white; }
.user-info { display: flex; flex-direction: column; }
.user-name { font-weight: 600; font-size: 0.95rem; }
.story-time { font-size: 0.75rem; opacity: 0.8; }

.header-actions { display: flex; align-items: center; gap: 1rem; }
.viewers-btn { background: rgba(255,255,255,0.2); border: none; color: white; padding: 0.4rem 0.8rem; border-radius: 20px; display: flex; align-items: center; gap: 0.4rem; font-size: 0.85rem; font-weight: 600; cursor: pointer; backdrop-filter: blur(4px); }
.viewers-btn:hover { background: rgba(255,255,255,0.3); }
.close-btn { background: none; border: none; color: white; cursor: pointer; padding: 8px; border-radius: 50%; transition: background 0.2s; }
.close-btn:hover { background: rgba(255,255,255,0.1); }

.story-content { flex: 1; display: flex; align-items: center; justify-content: center; position: relative; }
.story-media { max-width: 100%; max-height: 100%; object-fit: contain; }
.story-text-overlay { position: absolute; bottom: 100px; left: 0; right: 0; text-align: center; padding: 1rem; font-size: 1.2rem; font-weight: 600; text-shadow: 0 2px 4px rgba(0,0,0,0.8); color: white; }

.nav-area { position: absolute; top: 0; bottom: 0; width: 30%; z-index: 5; cursor: pointer; }
.nav-area.left { left: 0; }
.nav-area.right { right: 0; width: 70%; }

/* Viewers Modal */
.viewers-modal { position: absolute; bottom: 0; left: 0; right: 0; background: var(--color-white); color: var(--color-text-dark); border-radius: 16px 16px 0 0; max-height: 60vh; display: flex; flex-direction: column; z-index: 20; animation: slideUp 0.3s ease; }
@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
.viewers-header { padding: 1rem 1.25rem; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; }
.viewers-header h3 { margin: 0; font-size: 1rem; font-weight: 700; }
.close-modal-btn { background: none; border: none; cursor: pointer; color: var(--color-text-muted); }
.viewers-list { flex: 1; overflow-y: auto; padding: 0.5rem 0; }
.viewer-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1.25rem; transition: background 0.2s; }
.viewer-item:hover { background: var(--color-cream); }
.viewer-avatar { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; }
.viewer-name { flex: 1; font-weight: 600; font-size: 0.9rem; }
.viewer-time { font-size: 0.75rem; color: var(--color-text-muted); }
.loading-viewers, .empty-viewers { text-align: center; padding: 2rem; color: var(--color-text-muted); font-size: 0.9rem; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (min-width: 768px) {
  .story-viewer { background: rgba(0,0,0,0.9); align-items: center; justify-content: center; }
  .story-content { max-width: 450px; max-height: 800px; background: #111; border-radius: 12px; overflow: hidden; position: relative; }
  .progress-container, .story-header { max-width: 450px; left: 50%; transform: translateX(-50%); }
  .viewers-modal { max-width: 450px; left: 50%; transform: translateX(-50%); border-radius: 12px; bottom: 20px; max-height: 70vh; }
}
</style>