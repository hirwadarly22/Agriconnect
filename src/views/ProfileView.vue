<template>
  <div class="profile-page">
    <div v-if="profile" class="profile-container">
      <!-- Profile Header -->
      <header class="profile-header">
        <div class="avatar-section">
          <img :src="profile.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="profile-avatar" />
        </div>
        
        <div class="info-section">
          <div class="top-row">
            <h1 class="username">{{ profile.username || profile.full_name || 'farmer' }}</h1>
            <div class="action-buttons">
              <!-- If it's my profile, show Edit. If it's someone else, show Follow/Unfollow -->
              <router-link v-if="isOwnProfile" to="/app/edit-profile" class="btn-secondary">Edit Profile</router-link>
              <template v-else>
                <button @click="toggleFollow" class="btn-primary" :class="{ 'is-following': isFollowing }">
                  {{ isFollowing ? 'Following' : 'Follow' }}
                </button>
                <router-link :to="`/app/messages?user=${profile.id}`" class="btn-secondary">Message</router-link>
              </template>
            </div>
          </div>

          <div class="stats-row">
            <span><strong>{{ postCount }}</strong> posts</span>
            <span><strong>{{ followerCount }}</strong> followers</span>
            <span><strong>{{ followingCount }}</strong> following</span>
          </div>

          <div class="bio-section">
            <p class="full-name">{{ profile.full_name }}</p>
            <p class="bio-text">{{ profile.bio || 'Passionate about sustainable agriculture and connecting with fellow farmers.' }}</p>
            <p class="location" v-if="profile.location">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align: middle; margin-right: 4px;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {{ profile.location }}
            </p>
          </div>
        </div>
      </header>

      <!-- Profile Tabs -->
      <div class="profile-tabs">
        <button class="tab active">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          Posts
        </button>
      </div>

      <!-- Posts Grid -->
      <div class="posts-grid">
        <div v-for="post in userPosts" :key="post.id" class="grid-item">
         <img v-if="post.post_media?.[0]?.media_url || post.image_url" :src="post.post_media?.[0]?.media_url || post.image_url" class="grid-image" />
          <div v-else class="grid-placeholder">
            <p>{{ post.content }}</p>
          </div>
          <div class="grid-overlay">
            <span><svg width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg> {{ post.likeCount || 0 }}</span>
          </div>
        </div>
        <div v-if="userPosts.length === 0" class="empty-grid">
          <p>No posts yet.</p>
        </div>
      </div>
    </div>
    <div v-else class="loading">Loading profile...</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth'

const route = useRoute()
const { user } = useAuth() // Use global auth

const profile = ref(null)
const userPosts = ref([])
const isFollowing = ref(false)
const followerCount = ref(0)
const followingCount = ref(0)

const isOwnProfile = computed(() => profile.value?.id === user.value?.id)
const postCount = computed(() => userPosts.value.length)

const loadProfile = async () => {
  const userIdToLoad = route.params.id || user.value?.id
  if (!userIdToLoad) return

  // 1. Get Profile
  const { data } = await supabase.from('profiles').select('*').eq('id', userIdToLoad).single()
  profile.value = data

  // 2. Get Posts (Updated to use post_media)
  const { data: posts } = await supabase
    .from('posts')
    .select('*, post_media(*)') 
    .eq('user_id', userIdToLoad)
    .order('created_at', { ascending: false })
  userPosts.value = posts || []

  // 3. Get Counts
  const { count: followers } = await supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userIdToLoad)
  const { count: following } = await supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userIdToLoad)
  followerCount.value = followers || 0
  followingCount.value = following || 0

  // 4. Check if I am following them
  if (user.value && user.value.id !== userIdToLoad) {
    const { data } = await supabase.from('follows').select('*').eq('follower_id', user.value.id).eq('following_id', userIdToLoad).single()
    isFollowing.value = !!data
  }
}

const toggleFollow = async () => {
  if (!profile.value || !user.value) return
  if (isFollowing.value) {
    await supabase.from('follows').delete().eq('follower_id', user.value.id).eq('following_id', profile.value.id)
    isFollowing.value = false
    followerCount.value--
  } else {
    await supabase.from('follows').insert({ follower_id: user.value.id, following_id: profile.value.id })
    isFollowing.value = true
    followerCount.value++

    await supabase.from('notifications').insert({
      user_id: profile.value.id,
      source_user_id: user.value.id,
      type: 'follow'
    })
  }
}

onMounted(() => {
  loadProfile()
})

watch(() => route.params.id, loadProfile)
</script>


<style scoped>
.profile-page { max-width: 935px; margin: 0 auto; padding: 2rem 1rem; }
.profile-container { background: transparent; }

.profile-header { display: flex; gap: 3rem; margin-bottom: 2rem; padding-bottom: 2rem; }
.avatar-section { flex-shrink: 0; }
.profile-avatar { width: 150px; height: 150px; border-radius: 50%; object-fit: cover; border: 1px solid var(--color-border); }

.info-section { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.top-row { display: flex; align-items: center; gap: 1.5rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
.username { font-size: 1.5rem; font-weight: 400; color: var(--color-text-dark); margin: 0; }

.action-buttons { display: flex; gap: 0.5rem; }
.btn-primary, .btn-secondary { padding: 0.5rem 1.25rem; border-radius: var(--radius-sm); font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: all var(--transition-fast); text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }

/* --- UPDATED BULLETPROOF BUTTON STYLES --- */
.btn-primary { background-color: #238636 !important; color: #ffffff !important; border: 1px solid #238636 !important; }
.btn-primary:hover { background-color: #1A6B2A !important; border-color: #1A6B2A !important; }

.btn-primary.is-following { background-color: #F7F8F2 !important; color: #19251D !important; border: 1px solid #E2E8E4 !important; }
.btn-primary.is-following:hover { background-color: #FEE2E2 !important; color: #DC2626 !important; border-color: #FECACA !important; }

.btn-secondary { background-color: #F7F8F2 !important; color: #19251D !important; border: 1px solid #E2E8E4 !important; }
.btn-secondary:hover { background-color: #E2E8E4 !important; }
/* ----------------------------------------- */

.stats-row { display: flex; gap: 2.5rem; margin-bottom: 1.5rem; font-size: 1rem; color: var(--color-text-dark); }
.stats-row strong { font-weight: 600; margin-right: 0.25rem; }

.bio-section { font-size: 0.95rem; line-height: 1.5; }
.full-name { font-weight: 600; margin: 0 0 0.25rem 0; color: var(--color-text-dark); }
.bio-text { margin: 0 0 0.5rem 0; color: var(--color-text-dark); white-space: pre-wrap; }
.location { color: var(--color-text-muted); font-size: 0.9rem; margin: 0; display: flex; align-items: center; }

.profile-tabs { display: flex; justify-content: center; gap: 3rem; border-top: 1px solid var(--color-border); margin-top: 1rem; }
.tab { display: flex; align-items: center; gap: 0.5rem; padding: 1rem 0; font-size: 0.75rem; font-weight: 600; color: var(--color-text-muted); letter-spacing: 1px; text-transform: uppercase; background: none; border: none; border-top: 1px solid transparent; margin-top: -1px; cursor: pointer; }
.tab.active { color: var(--color-text-dark); border-top-color: var(--color-text-dark); }

.posts-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-top: 1rem; }
.grid-item { aspect-ratio: 1; position: relative; cursor: pointer; overflow: hidden; background: var(--color-cream); }
.grid-image { width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s ease; }
.grid-item:hover .grid-image { transform: scale(1.02); }
.grid-placeholder { display: flex; align-items: center; justify-content: center; padding: 1rem; text-align: center; font-size: 0.9rem; color: var(--color-text-muted); }

.grid-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; gap: 1.5rem; opacity: 0; transition: opacity 0.2s ease; }
.grid-item:hover .grid-overlay { opacity: 1; }
.grid-overlay span { display: flex; align-items: center; gap: 0.5rem; color: white; font-weight: 600; font-size: 1rem; }

.empty-grid { grid-column: 1 / -1; text-align: center; padding: 4rem; color: var(--color-text-muted); font-size: 1.1rem; }
.loading { text-align: center; padding: 4rem; color: var(--color-text-muted); }

@media (max-width: 768px) {
  .profile-header { flex-direction: column; gap: 1.5rem; align-items: center; text-align: center; }
  .profile-avatar { width: 100px; height: 100px; }
  .top-row { justify-content: center; }
  .stats-row { justify-content: center; gap: 1.5rem; }
  .posts-grid { gap: 2px; }
}
</style>