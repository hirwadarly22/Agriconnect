<template>
  <article class="post-card">
    <!-- Header -->
    <header class="post-header">
      <div class="post-author">
        <router-link :to="`/app/profile/${post.user_id}`">
          <img :src="post.profiles?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="post-avatar" loading="lazy" />
        </router-link>
        <div class="author-details">
          <router-link :to="`/app/profile/${post.user_id}`" class="author-name">
            {{ post.profiles?.full_name || 'Anonymous' }}
          </router-link>
          <div class="post-meta">
            <span v-if="post.category" class="category-badge">{{ post.category }}</span>
            <span v-if="post.location">📍 {{ post.location }}</span>
            <span>•</span>
            <span>{{ formatTime(post.created_at) }}</span>
          </div>
        </div>
      </div>
      <div class="post-menu-container">
        <button @click="toggleMenu" class="menu-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
        </button>
        <div v-if="menuOpen" class="dropdown-menu">
          <template v-if="isOwnPost">
            <button class="menu-item" @click="editPost">✏️ Edit</button>
            <button class="menu-item" @click="togglePin">{{ post.is_pinned ? '📌 Unpin' : '📌 Pin to profile' }}</button>
            <button class="menu-item danger" @click="deletePost">🗑️ Delete</button>
          </template>
          <template v-else>
            <button class="menu-item" @click="savePost">🔖 {{ post.isSaved ? 'Unsave' : 'Save' }}</button>
            <button class="menu-item" @click="copyLink">🔗 Copy link</button>
            <button class="menu-item" @click="sharePost">📤 Share</button>
            <button class="menu-item danger" @click="reportPost">🚩 Report</button>
          </template>
        </div>
      </div>
    </header>

    <!-- Media (Carousel) -->
    <div v-if="mediaItems.length > 0" class="post-media-container">
      <div class="carousel" :style="{ transform: `translateX(-${currentMediaIndex * 100}%)` }">
        <div v-for="(media, idx) in mediaItems" :key="idx" class="carousel-slide">
          <img v-if="media.media_type === 'image'" :src="media.media_url" class="post-image" loading="lazy" @dblclick="toggleLike" />
          
          <!-- VIDEO PLAYER -->
          <div v-else class="video-wrapper">
            <video 
              ref="videoRefs"
              :src="media.media_url" 
              class="post-video" 
              loop 
              playsinline
              @click="toggleVideoPlay"
              @play="isPlaying = true"
              @pause="isPlaying = false"
            ></video>
            
            <!-- Play/Pause Overlay Icon -->
            <div v-if="!isPlaying" class="play-overlay" @click="toggleVideoPlay">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="white" opacity="0.8"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </div>

            <!-- Mute/Unmute Button -->
            <button class="mute-btn" @click.stop="toggleMute">
              <svg v-if="feedMuted" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
              <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
          </div>
        </div>
      </div>
      
      <div v-if="mediaItems.length > 1" class="carousel-controls">
        <button v-if="currentMediaIndex > 0" @click="currentMediaIndex--" class="carousel-btn prev">‹</button>
        <button v-if="currentMediaIndex < mediaItems.length - 1" @click="currentMediaIndex++" class="carousel-btn next">›</button>
        <div class="carousel-dots">
          <span v-for="(_, idx) in mediaItems" :key="idx" class="dot" :class="{ active: idx === currentMediaIndex }"></span>
        </div>
      </div>
    </div>

    <!-- Poll -->
    <div v-if="post.post_type === 'poll' && post.poll_options" class="poll-container">
      <h4 class="poll-question">{{ post.poll_question }}</h4>
      <div 
        v-for="(option, idx) in parsedPollOptions" 
        :key="idx" 
        class="poll-option" 
        :class="{ 'voted': hasVoted }"
        @click="vote(idx)"
      >
        <div v-if="hasVoted" class="poll-bar" :style="{ width: getPollPercentage(idx) + '%' }"></div>
        <span class="poll-label">
          {{ option }} 
          <span v-if="hasVoted && userVotedIndex === idx" style="color: var(--color-primary);">✓</span>
        </span>
        <span v-if="hasVoted" class="poll-percent">{{ getPollPercentage(idx) }}%</span>
      </div>
      <p class="poll-total">{{ pollVotes.length }} votes</p>
    </div>

    <!-- Product Info -->
    <div v-if="post.post_type === 'product'" class="product-info">
      <h4 class="product-name">{{ post.product_name }}</h4>
      <p class="product-price">{{ formatPrice(post.product_price) }}</p>
      <p v-if="post.product_description" class="product-desc">{{ post.product_description }}</p>
    </div>

    <!-- Actions -->
    <div class="post-actions">
      <div class="action-group">
        <button @click="toggleLike" class="action-btn" :class="{ active: post.isLiked }">
          <svg v-if="post.isLiked" width="24" height="24" viewBox="0 0 24 24" fill="#DC2626" stroke="#DC2626" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
        <button @click="toggleComments" class="action-btn">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </button>
        <button @click="sharePost" class="action-btn">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
        </button>
      </div>
      <button @click="toggleSave" class="action-btn" :class="{ active: post.isSaved }">
        <svg v-if="post.isSaved" width="24" height="24" viewBox="0 0 24 24" fill="var(--color-forest)" stroke="var(--color-forest)" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
      </button>
    </div>

    <!-- Likes & Caption -->
    <div class="post-content">
      <p class="likes-count"><strong>{{ post.likeCount || 0 }} likes</strong></p>
      <p class="caption">
        <router-link :to="`/app/profile/${post.user_id}`" class="author-name">{{ post.profiles?.full_name }}</router-link>
        <span v-html="renderCaption(post.content)"></span>
      </p>
      <button v-if="post.commentCount > 0" @click="toggleComments" class="view-comments">
        View all {{ post.commentCount }} comments
      </button>
    </div>

    <!-- Comments Section -->
    <div v-if="showComments" class="comments-section">
      <div v-if="commentsLoading" class="loading-comments">Loading comments...</div>
      <div v-else-if="comments.length === 0" class="no-comments">No comments yet. Be the first!</div>
      <div v-for="comment in comments" :key="comment.id" class="comment-item">
        <img :src="comment.profiles?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="comment-avatar" loading="lazy" />
        <div class="comment-body">
          <p class="comment-text">
            <strong>{{ comment.profiles?.full_name }}</strong> {{ comment.content }}
          </p>
          <div class="comment-meta">
            <span>{{ formatTime(comment.created_at) }}</span>
            <button v-if="comment.user_id === profile?.id" @click="deleteComment(comment.id)" class="comment-action">Delete</button>
          </div>
        </div>
      </div>
      
      <div class="add-comment">
        <img :src="profile?.avatar_url || 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'Me') + '&background=B7E4A0&color=163D2A'" class="comment-avatar" loading="lazy" />
        <input 
          v-model="newComment" 
          placeholder="Add a comment..." 
          @keyup.enter="addComment" 
          class="comment-input" 
        />
        <button @click="addComment" :disabled="!newComment.trim()" class="post-comment-btn">Post</button>
      </div>
    </div>
  </article>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth'

const props = defineProps({
  post: Object
})

const emit = defineEmits(['post-deleted', 'post-updated'])
const { user, profile } = useAuth()

const menuOpen = ref(false)
const showComments = ref(false)
const comments = ref([])
const commentsLoading = ref(false)
const newComment = ref('')
const currentMediaIndex = ref(0)

// --- VIDEO LOGIC ---
const feedMuted = ref(false) // Sound ON by default
const isPlaying = ref(false)
const videoRefs = ref([])
let observer = null

onMounted(() => {
  // Wait for the DOM to render, then attach the observer
  nextTick(() => {
    observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const video = entry.target
        
        if (entry.isIntersecting) {
          // Attempt to play with sound
          video.muted = false
          feedMuted.value = false
          
          video.play().catch((err) => {
            // If the browser blocks autoplay with sound, force mute and play
            console.warn('Autoplay with sound blocked, forcing mute:', err)
            video.muted = true
            feedMuted.value = true
            video.play().catch(e => console.log('Autoplay completely blocked', e))
          })
        } else {
          video.pause()
        }
      })
    }, { threshold: 0.6 }) // Video must be 60% visible to play

    // Attach observer to all videos inside this post
    videoRefs.value.forEach(v => {
      if (v) observer.observe(v)
    })
  })
})

onUnmounted(() => {
  if (observer) observer.disconnect()
})

const toggleVideoPlay = (e) => {
  const video = e.target
  if (video.paused) {
    video.play().catch(() => {})
  } else {
    video.pause()
  }
}

const toggleMute = (e) => {
  const video = e.target.closest('.video-wrapper').querySelector('video')
  if (video) {
    video.muted = !video.muted
    feedMuted.value = video.muted
  }
}
// -------------------

const isOwnPost = computed(() => user.value && props.post.user_id === user.value.id)
const mediaItems = computed(() => props.post.media || [])
const parsedPollOptions = computed(() => {
  try {
    return JSON.parse(props.post.poll_options || '[]')
  } catch { return [] }
})

// --- Poll Logic ---
const pollVotes = ref([])
const isVoting = ref(false)

onMounted(() => {
  fetchPollVotes()
})

const fetchPollVotes = async () => {
  if (props.post.post_type !== 'poll') return
  const { data } = await supabase.from('poll_votes').select('*').eq('post_id', props.post.id)
  pollVotes.value = data || []
}

const hasVoted = computed(() => {
  if (!user.value) return false
  return pollVotes.value.some(v => v.user_id === user.value.id)
})

const userVotedIndex = computed(() => {
  if (!user.value) return -1
  const vote = pollVotes.value.find(v => v.user_id === user.value.id)
  return vote ? vote.option_index : -1
})

const getPollPercentage = (idx) => {
  if (pollVotes.value.length === 0) return 0
  const votesForOption = pollVotes.value.filter(v => v.option_index === idx).length
  return Math.round((votesForOption / pollVotes.value.length) * 100)
}

const vote = async (idx) => {
  if (!user.value || isVoting.value) return
  if (hasVoted.value && userVotedIndex.value === idx) return

  isVoting.value = true
  const { error } = await supabase.from('poll_votes').upsert({
    post_id: props.post.id,
    user_id: user.value.id,
    option_index: idx
  }, { onConflict: 'post_id,user_id' })

  if (!error) {
    await fetchPollVotes()
  }
  isVoting.value = false
}

// --- Actions ---
const toggleMenu = () => { menuOpen.value = !menuOpen.value }

const toggleLike = async () => {
  if (!user.value) return
  if (props.post.isLiked) {
    await supabase.from('likes').delete().eq('post_id', props.post.id).eq('user_id', user.value.id)
    props.post.isLiked = false
    props.post.likeCount = Math.max(0, (props.post.likeCount || 1) - 1)
  } else {
    await supabase.from('likes').insert({ post_id: props.post.id, user_id: user.value.id })
    props.post.isLiked = true
    props.post.likeCount = (props.post.likeCount || 0) + 1

    if (props.post.user_id !== user.value.id) {
      await supabase.from('notifications').insert({
        user_id: props.post.user_id,
        source_user_id: user.value.id,
        type: 'like'
      })
    }
  }
}

const toggleSave = async () => {
  if (!user.value) return
  if (props.post.isSaved) {
    await supabase.from('post_saves').delete().eq('post_id', props.post.id).eq('user_id', user.value.id)
    props.post.isSaved = false
  } else {
    await supabase.from('post_saves').insert({ post_id: props.post.id, user_id: user.value.id })
    props.post.isSaved = true
  }
}

const savePost = toggleSave

const toggleComments = async () => {
  showComments.value = !showComments.value
  if (showComments.value && comments.value.length === 0) {
    await loadComments()
  }
}

const loadComments = async () => {
  commentsLoading.value = true
  const { data } = await supabase
    .from('comments')
    .select('*, profiles(full_name, avatar_url)')
    .eq('post_id', props.post.id)
    .order('created_at', { ascending: true })
  comments.value = data || []
  commentsLoading.value = false
}

const addComment = async () => {
  if (!newComment.value.trim() || !user.value) return
  const { data, error } = await supabase
    .from('comments')
    .insert({
      post_id: props.post.id,
      user_id: user.value.id,
      content: newComment.value.trim()
    })
    .select('*, profiles(full_name, avatar_url)')
    .single()
  
  if (!error && data) {
    comments.value.push(data)
    props.post.commentCount = (props.post.commentCount || 0) + 1
    newComment.value = ''

    if (props.post.user_id !== user.value.id) {
      await supabase.from('notifications').insert({
        user_id: props.post.user_id,
        source_user_id: user.value.id,
        type: 'comment'
      })
    }
  }
}

const deleteComment = async (commentId) => {
  if (!confirm('Delete this comment?')) return
  await supabase.from('comments').delete().eq('id', commentId)
  comments.value = comments.value.filter(c => c.id !== commentId)
  props.post.commentCount = Math.max(0, (props.post.commentCount || 1) - 1)
}

const deletePost = async () => {
  if (!confirm('Delete this post permanently?')) return
  await supabase.from('posts').delete().eq('id', props.post.id)
  emit('post-deleted', props.post.id)
}

const editPost = () => {
  alert('Edit feature: Coming in next update. For now, delete and recreate.')
}

const togglePin = async () => {
  await supabase.from('posts').update({ is_pinned: !props.post.is_pinned }).eq('id', props.post.id)
  props.post.is_pinned = !props.post.is_pinned
}

const copyLink = () => {
  navigator.clipboard.writeText(`${window.location.origin}/app/feed`)
  alert('Link copied!')
}

const sharePost = async () => {
  if (!user.value) return
  await supabase.from('post_shares').insert({
    post_id: props.post.id,
    user_id: user.value.id,
    shared_to_feed: false
  })
  alert('Post shared to your activity!')
}

const reportPost = () => {
  alert('Report submitted. Our team will review this post.')
}

const formatPrice = (price) => {
  if (!price) return ''
  return new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF' }).format(price)
}

const renderCaption = (text) => {
  if (!text) return ''
  return text.replace(/#(\w+)/g, '<span class="hashtag">#$1</span>')
}

const formatTime = (dateString) => {
  if (!dateString) return ''
  const diff = (new Date() - new Date(dateString)) / 1000
  if (diff < 60) return 'Just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return new Date(dateString).toLocaleDateString()
}

watch(menuOpen, (val) => {
  if (val) {
    setTimeout(() => {
      document.addEventListener('click', closeMenuOutside)
    }, 0)
  } else {
    document.removeEventListener('click', closeMenuOutside)
  }
})

const closeMenuOutside = (e) => {
  if (!e.target.closest('.post-menu-container')) {
    menuOpen.value = false
  }
}
</script>

<style scoped>
/* CSS styling is unchanged */
.post-card { background: var(--color-white); border: 1px solid var(--color-border); border-radius: 12px; margin-bottom: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); overflow: hidden; }
.post-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 1rem 1.25rem; }
.post-author { display: flex; align-items: center; gap: 0.75rem; }
.post-avatar { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
.author-details { display: flex; flex-direction: column; }
.author-name { font-weight: 600; font-size: 0.95rem; color: var(--color-text-dark); text-decoration: none; }
.author-name:hover { text-decoration: underline; }
.post-meta { font-size: 0.75rem; color: var(--color-text-muted); display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap; }
.category-badge { background: #F0FDF4; color: var(--color-primary); padding: 0.15rem 0.5rem; border-radius: 10px; font-weight: 600; font-size: 0.7rem; }
.post-menu-container { position: relative; }
.menu-btn { background: none; border: none; cursor: pointer; color: var(--color-text-muted); padding: 0.25rem; border-radius: 50%; }
.menu-btn:hover { background: var(--color-cream); color: var(--color-text-dark); }
.dropdown-menu { position: absolute; top: 100%; right: 0; background: var(--color-white); border: 1px solid var(--color-border); border-radius: var(--radius-sm); box-shadow: var(--shadow-lg); min-width: 180px; z-index: 10; overflow: hidden; margin-top: 0.5rem; }
.menu-item { display: block; width: 100%; padding: 0.75rem 1rem; font-size: 0.9rem; color: var(--color-text-dark); text-align: left; background: none; border: none; cursor: pointer; }
.menu-item:hover { background: var(--color-cream); }
.menu-item.danger { color: var(--color-danger); }
.post-media-container { position: relative; overflow: hidden; background: #000; display: flex; justify-content: center; max-height: 700px; }
.carousel { display: flex; transition: transform 0.3s ease; width: 100%; }
.carousel-slide { min-width: 100%; display: flex; justify-content: center; align-items: center; }
.post-image { width: 100%; max-height: 700px; object-fit: cover; display: block; }
.video-wrapper { position: relative; width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; cursor: pointer; }
.post-video { width: 100%; max-height: 700px; object-fit: contain; display: block; }
.play-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; animation: fadeIn 0.2s ease; }
.mute-btn { position: absolute; top: 1rem; right: 1rem; background: rgba(0,0,0,0.6); border: none; padding: 0.5rem; border-radius: 50%; cursor: pointer; z-index: 10; display: flex; align-items: center; justify-content: center; transition: transform 0.2s; }
.mute-btn:hover { transform: scale(1.1); }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.carousel-controls { position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; padding: 0 0.5rem; pointer-events: none; }
.carousel-btn { pointer-events: auto; background: rgba(255,255,255,0.9); border: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-size: 1.2rem; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,0.2); }
.carousel-dots { position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); display: flex; gap: 4px; }
.dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,0.5); }
.dot.active { background: white; }
.poll-container { padding: 1rem 1.25rem; background: var(--color-cream); }
.poll-question { font-size: 1rem; font-weight: 600; margin-bottom: 0.75rem; color: var(--color-text-dark); }
.poll-option { position: relative; background: var(--color-white); border: 1px solid var(--color-border); border-radius: var(--radius-sm); padding: 0.6rem 0.75rem; margin-bottom: 0.5rem; overflow: hidden; cursor: pointer; transition: background 0.2s; }
.poll-option:hover:not(.voted) { background: #f0fdf4; }
.poll-option.voted { cursor: default; }
.poll-bar { position: absolute; left: 0; top: 0; bottom: 0; background: #F0FDF4; transition: width 0.3s; }
.poll-label { position: relative; z-index: 1; font-size: 0.9rem; display: flex; align-items: center; gap: 0.5rem; }
.poll-percent { position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); font-weight: 600; font-size: 0.85rem; color: var(--color-primary); z-index: 1; }
.poll-total { font-size: 0.8rem; color: var(--color-text-muted); margin-top: 0.5rem; }
.product-info { padding: 1rem 1.25rem; background: #F0FDF4; border-left: 3px solid var(--color-primary); }
.product-name { font-size: 1rem; font-weight: 600; margin: 0 0 0.25rem 0; color: var(--color-text-dark); }
.product-price { font-size: 1.1rem; font-weight: 700; color: var(--color-primary); margin: 0 0 0.5rem 0; }
.product-desc { font-size: 0.9rem; color: var(--color-text-dark); margin: 0; }
.post-actions { display: flex; justify-content: space-between; padding: 0.5rem 1.25rem; }
.action-group { display: flex; gap: 0.5rem; }
.action-btn { background: none; border: none; cursor: pointer; color: var(--color-text-dark); padding: 0.5rem; border-radius: 50%; transition: all 0.2s; display: flex; align-items: center; }
.action-btn:hover { background: var(--color-cream); }
.action-btn:active { transform: scale(0.9); }
.action-btn.active { color: #DC2626; }
.post-content { padding: 0 1.25rem 1rem; }
.likes-count { font-size: 0.9rem; margin-bottom: 0.4rem; color: var(--color-text-dark); }
.caption { font-size: 0.9rem; line-height: 1.5; color: var(--color-text-dark); margin: 0; }
.caption .author-name { margin-right: 0.4rem; }
.hashtag { color: var(--color-primary); font-weight: 500; cursor: pointer; }
.hashtag:hover { text-decoration: underline; }
.view-comments { background: none; border: none; color: var(--color-text-muted); font-size: 0.85rem; cursor: pointer; margin-top: 0.4rem; }
.view-comments:hover { color: var(--color-text-dark); }
.comments-section { border-top: 1px solid var(--color-border); padding: 1rem 1.25rem; }
.loading-comments, .no-comments { text-align: center; padding: 1rem; color: var(--color-text-muted); font-size: 0.9rem; }
.comment-item { display: flex; gap: 0.75rem; margin-bottom: 0.75rem; }
.comment-avatar { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
.comment-body { flex: 1; }
.comment-text { font-size: 0.9rem; margin: 0 0 0.2rem 0; line-height: 1.4; }
.comment-text strong { font-weight: 600; margin-right: 0.3rem; }
.comment-meta { font-size: 0.75rem; color: var(--color-text-muted); display: flex; gap: 0.75rem; }
.comment-action { background: none; border: none; color: var(--color-text-muted); cursor: pointer; font-size: 0.75rem; }
.comment-action:hover { color: var(--color-danger); }
.add-comment { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--color-border); }
.comment-input { flex: 1; border: none; outline: none; font-size: 0.9rem; background: transparent; }
.post-comment-btn { background: none; border: none; color: var(--color-primary); font-weight: 600; cursor: pointer; font-size: 0.9rem; }
.post-comment-btn:disabled { opacity: 0.4; cursor: not-allowed; }
</style>