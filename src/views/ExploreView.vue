<template>
  <div class="explore-page">
    <div class="search-header">
      <div class="search-box">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input v-model="searchQuery" type="text" placeholder="Search farmers, buyers, or posts..." />
      </div>
    </div>

    <!-- Suggested Users Section -->
    <section v-if="suggestedUsers.length > 0 && !searchQuery" class="explore-section">
      <h2>Suggested for you</h2>
      <div class="users-grid">
        <div v-for="user in suggestedUsers" :key="user.id" class="user-card">
          <router-link :to="`/app/profile/${user.id}`" class="user-link">
            <img :src="user.avatar_url || 'https://ui-avatars.com/api/?name=' + (user.full_name || 'User') + '&background=B7E4A0&color=163D2A'" class="user-avatar" loading="lazy" />
            <div class="user-info">
              <span class="user-name">{{ user.full_name }}</span>
              <span class="user-role">{{ user.role || 'Farmer' }}</span>
            </div>
          </router-link>
          <button @click="followUser(user)" class="btn-follow">Follow</button>
        </div>
      </div>
    </section>

    <!-- Explore Posts Grid -->
    <section class="explore-section">
      <h2>{{ searchQuery ? 'Search Results' : 'Explore Posts' }}</h2>
      <div v-if="isLoading" class="loading-state">Loading posts...</div>
      
      <div v-else-if="posts.length === 0" class="empty-state">
        <p>No posts found.</p>
      </div>

      <div v-else class="posts-grid">
        <div v-for="post in posts" :key="post.id" class="grid-item" @click="viewPost(post)">
          <img v-if="post.post_media?.[0]?.media_url || post.image_url" :src="post.post_media?.[0]?.media_url || post.image_url" class="grid-image" loading="lazy" />
          <div v-else class="grid-text-placeholder">
            <p>{{ post.content }}</p>
          </div>
          <div class="grid-overlay">
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg> 
              {{ post.likeCount || 0 }}
            </span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { user } = useAuth()

const searchQuery = ref('')
const suggestedUsers = ref([])
const posts = ref([])
const isLoading = ref(true)

let searchTimeout = null

onMounted(async () => {
  await Promise.all([fetchSuggestedUsers(), fetchExplorePosts()])
})

const fetchSuggestedUsers = async () => {
  if (!user.value) return
  const { data: follows } = await supabase.from('follows').select('following_id').eq('follower_id', user.value.id)
  const followingIds = follows?.map(f => f.following_id) || []

  const { data, error } = await supabase.from('profiles').select('*').limit(50)
  
  if (!error && data) {
    suggestedUsers.value = data
      .filter(u => u.id !== user.value.id && !followingIds.includes(u.id))
      .slice(0, 6)
  }
}

const fetchExplorePosts = async () => {
  isLoading.value = true
  const { data, error } = await supabase
    .from('posts')
    .select(`*, profiles(full_name, avatar_url), likes(user_id), post_media(*)`)
    .order('created_at', { ascending: false })
    .limit(30)

  if (!error && data) {
    posts.value = data.map(post => ({
      ...post,
      likeCount: post.likes?.length || 0
    }))
  }
  isLoading.value = false
}

const searchDatabase = async () => {
  if (!searchQuery.value.trim()) {
    fetchExplorePosts()
    return
  }

  isLoading.value = true
  const query = searchQuery.value.toLowerCase()

  const { data, error } = await supabase
    .from('posts')
    .select(`*, profiles(full_name, avatar_url), likes(user_id), post_media(*)`)
    .ilike('content', `%${query}%`)
    .order('created_at', { ascending: false })
    .limit(30)

  if (!error && data) {
    posts.value = data.map(post => ({
      ...post,
      likeCount: post.likes?.length || 0
    }))
  }
  isLoading.value = false
}

watch(searchQuery, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    searchDatabase()
  }, 500)
})

const followUser = async (userToFollow) => {
  await supabase.from('follows').insert({ follower_id: user.value.id, following_id: userToFollow.id })
  suggestedUsers.value = suggestedUsers.value.filter(u => u.id !== userToFollow.id)
  await supabase.from('notifications').insert({
    user_id: userToFollow.id,
    source_user_id: user.value.id,
    type: 'follow'
  })
}

const viewPost = (post) => {
  router.push(`/app/profile/${post.user_id}`)
}
</script>

<style scoped>
.explore-page { max-width: 935px; margin: 0 auto; padding: 2rem 1rem; }
.search-header { margin-bottom: 2rem; }
.search-box { position: relative; max-width: 600px; margin: 0 auto; }
.search-box svg { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--color-text-muted); }
.search-box input { width: 100%; padding: 0.85rem 1rem 0.85rem 3rem; border-radius: var(--radius-full); border: 1px solid var(--color-border); background: var(--color-white); font-size: 1rem; outline: none; transition: all var(--transition-fast); }
.search-box input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(67, 160, 71, 0.1); }
.explore-section { margin-bottom: 3rem; }
.explore-section h2 { font-size: 1.1rem; font-weight: 600; color: var(--color-text-dark); margin-bottom: 1.25rem; }
.users-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
.user-card { background: var(--color-white); border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1.25rem; display: flex; flex-direction: column; align-items: center; text-align: center; }
.user-link { text-decoration: none; display: flex; flex-direction: column; align-items: center; margin-bottom: 1rem; }
.user-avatar { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; margin-bottom: 0.75rem; }
.user-name { font-weight: 600; font-size: 0.95rem; color: var(--color-text-dark); }
.user-role { font-size: 0.8rem; color: var(--color-text-muted); }
.btn-follow { width: 100%; padding: 0.4rem; background: var(--color-primary); color: white; border: none; border-radius: var(--radius-sm); font-weight: 600; cursor: pointer; transition: background var(--transition-fast); }
.btn-follow:hover { background: var(--color-primary-hover); }
.posts-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
@media (max-width: 600px) { .posts-grid { gap: 2px; } }
.grid-item { aspect-ratio: 1; position: relative; cursor: pointer; overflow: hidden; background: var(--color-cream); border-radius: 4px; }
.grid-image { width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s ease; }
.grid-item:hover .grid-image { transform: scale(1.05); }
.grid-text-placeholder { display: flex; align-items: center; justify-content: center; padding: 1rem; text-align: center; font-size: 0.85rem; color: var(--color-text-muted); height: 100%; }
.grid-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s ease; }
.grid-item:hover .grid-overlay { opacity: 1; }
.grid-overlay span { display: flex; align-items: center; gap: 0.5rem; color: white; font-weight: 600; font-size: 1rem; }
.loading-state, .empty-state { text-align: center; padding: 3rem; color: var(--color-text-muted); }
</style>