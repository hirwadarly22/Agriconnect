<template>
  <div class="clips-container">
    <div v-if="isLoading" class="loading">Loading Clips...</div>
    <div v-else-if="clips.length === 0" class="empty">No clips yet. Be the first to post a video!</div>
    
    <div 
      v-for="(clip, index) in clips" 
      :key="clip.id" 
      class="clip-wrapper"
    >
      <video 
        ref="videoRefs"
        :src="clip.post_media[0].media_url" 
        class="clip-video"
        loop 
        playsinline
        :muted="isMuted[clip.id]" 
        @click="togglePlay(index)"
      ></video>

      <!-- Mute/Unmute Button (Starts UNMUTED) -->
      <button class="mute-btn" @click="toggleMute(index)">
        <svg v-if="isMuted[clip.id]" width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
        <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
      </button>

      <div class="play-icon" v-if="pausedState[clip.id]">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
      </div>

      <div class="clip-overlay">
        <div class="user-info">
          <img :src="clip.profiles?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="clip-avatar" />
          <span class="clip-username">@{{ clip.profiles?.full_name }}</span>
        </div>
        <p class="clip-caption">{{ clip.content }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { supabase } from '../lib/supabase'

const clips = ref([])
const isLoading = ref(true)
const isMuted = ref({})
const pausedState = ref({})
const videoRefs = ref([])

onMounted(async () => {
  const { data } = await supabase
    .from('posts')
    .select(`*, profiles(full_name, avatar_url), post_media(*)`)
    .order('created_at', { ascending: false })

  if (data) {
    clips.value = data.filter(p => p.post_media?.some(m => m.media_type === 'video'))
    
    clips.value.forEach((clip) => {
      // DEFAULT TO SOUND ON
      isMuted.value[clip.id] = false 
      pausedState.value[clip.id] = false
    })
    
    await nextTick()
    observeVideos()
  }
  isLoading.value = false
})

const observeVideos = () => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const video = entry.target
      const clipId = video.dataset.id
      
      if (entry.isIntersecting) {
        // Attempt to play with sound
        video.play().catch((err) => {
          // If browser blocks unmuted autoplay, force mute and play
          console.warn('Autoplay blocked, muting to play:', err)
          video.muted = true
          isMuted.value[clipId] = true
          video.play().catch(() => {})
        })
        pausedState.value[clipId] = false
      } else {
        video.pause()
      }
    })
  }, { threshold: 0.6 })

  document.querySelectorAll('.clip-video').forEach(v => {
    observer.observe(v)
  })
}

const togglePlay = (index) => {
  const video = videoRefs.value[index]
  const clipId = clips.value[index].id
  
  if (video.paused) {
    video.play().catch(() => {})
    pausedState.value[clipId] = false
  } else {
    video.pause()
    pausedState.value[clipId] = true
  }
}

const toggleMute = (index) => {
  const video = videoRefs.value[index]
  const clipId = clips.value[index].id
  video.muted = !video.muted
  isMuted.value[clipId] = video.muted
}
</script>

<style scoped>
.clips-container {
  height: 100vh;
  overflow-y: scroll;
  scroll-snap-type: y mandatory;
  background: #000;
  margin-left: -260px;
  padding-left: 260px;
}

@media (max-width: 768px) {
  .clips-container { margin-left: 0; padding-left: 0; }
}

.clip-wrapper {
  height: 100vh;
  width: 100%;
  scroll-snap-align: start;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.clip-video {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  cursor: pointer;
}

.mute-btn {
  position: absolute;
  top: 2rem;
  right: 2rem;
  background: rgba(0, 0, 0, 0.5);
  border: none;
  padding: 0.75rem;
  border-radius: 50%;
  cursor: pointer;
  z-index: 10;
  transition: transform 0.2s;
}
.mute-btn:hover { transform: scale(1.1); }

.play-icon {
  position: absolute;
  pointer-events: none;
  opacity: 0.8;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 0.8; transform: scale(1); }
}

.clip-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 2rem;
  background: linear-gradient(transparent, rgba(0,0,0,0.8));
  color: white;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.user-info { display: flex; align-items: center; gap: 0.75rem; }
.clip-avatar { width: 40px; height: 40px; border-radius: 50%; border: 2px solid white; object-fit: cover; }
.clip-username { font-weight: 700; font-size: 1.1rem; }
.clip-caption { font-size: 1rem; line-height: 1.4; max-width: 80%; }

.loading, .empty { display: flex; align-items: center; justify-content: center; height: 100vh; color: white; font-size: 1.5rem; }
</style>