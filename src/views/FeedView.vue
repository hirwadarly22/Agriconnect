<template>
  <div class="feed-page">
    <div class="feed-layout">
      <!-- Main Feed Column -->
      <div class="feed-main">
        
        <!-- Stories Section -->
        <section class="stories-container">
          <div class="story-item" @click="isStoryModalOpen = true">
            <div class="story-ring">
              <img :src="profile?.avatar_url || 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'Me') + '&background=B7E4A0&color=163D2A'" class="story-avatar" loading="lazy" />
              <div class="add-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </div>
            </div>
            <span class="story-name">Your story</span>
          </div>

          <div v-for="user in stories" :key="user.id" class="story-item" @click="openStoryViewer(user)">
            <div class="story-ring" :class="{ unseen: user.stories.some(s => !viewedStoryIds.includes(s.id)) }">
              <img :src="user.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="story-avatar" loading="lazy" />
            </div>
            <span class="story-name">{{ user.full_name?.split(' ')[0] }}</span>
          </div>
        </section>

        <!-- Create Post Trigger -->
        <router-link to="/app/create" class="composer-card">
          <div class="composer-trigger">
            <img :src="profile?.avatar_url || 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'Me') + '&background=B7E4A0&color=163D2A'" class="composer-avatar" loading="lazy" />
            <div class="composer-placeholder">What is happening on your farm today?</div>
          </div>
        </router-link>

        <!-- Loading State (First load) -->
        <div v-if="isLoading" class="loading-state">
          <div class="skeleton-post"></div>
          <div class="skeleton-post"></div>
        </div>

        <!-- Empty State -->
        <div v-else-if="posts.length === 0" class="discover-prompt">
          <div class="prompt-icon">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <h2>Welcome to AgriConnect!</h2>
          <p>Your feed is empty. Follow farmers and experts to see their posts here, or create your first post!</p>
          <router-link to="/app/explore" class="btn-discover">Discover People</router-link>
        </div>

        <!-- Posts Feed -->
        <div v-else class="posts-feed">
          <PostCard 
            v-for="post in posts" 
            :key="post.id" 
            :post="post" 
            @post-deleted="handlePostDeleted"
          />
          
          <!-- INFINITE SCROLL LOADERS -->
          <div v-if="isFetchingMore" style="text-align: center; padding: 2rem; color: var(--color-text-muted);">
            Loading more posts...
          </div>
          <div v-else-if="!hasMore" style="text-align: center; padding: 2rem; color: var(--color-text-muted); font-size: 0.9rem;">
            You've reached the end! 🌱
          </div>
        </div>
      </div>

      <!-- Right Sidebar -->
      <aside class="feed-sidebar" v-if="suggestedUsers.length > 0">
        <div class="sidebar-card user-card">
          <img :src="profile?.avatar_url || 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'Me') + '&background=B7E4A0&color=163D2A'" class="sidebar-avatar" loading="lazy" />
          <div class="user-info">
            <span class="user-name">{{ profile?.full_name || 'Farmer' }}</span>
            <span class="user-handle">@{{ profile?.username || 'farmer' }}</span>
          </div>
        </div>

        <div class="sidebar-card suggestions">
          <div class="suggestions-header">
            <h4>Suggested for you</h4>
          </div>
          <div v-for="user in suggestedUsers" :key="user.id" class="suggestion-item">
            <router-link :to="`/app/profile/${user.id}`" class="suggestion-link">
              <img :src="user.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="suggestion-avatar" loading="lazy" />
              <div class="user-info">
                <span class="user-name">{{ user.full_name }}</span>
                <span class="user-handle">{{ user.role || 'Farmer' }}</span>
              </div>
            </router-link>
            <button @click="followSuggestion(user)" class="follow-btn">Follow</button>
          </div>
        </div>
      </aside>
    </div>

    <!-- Modals -->
    <template v-if="profile">
      <CreateStoryModal :is-open="isStoryModalOpen" :current-user="profile" @close="isStoryModalOpen = false" @story-created="fetchStories" />
      <StoryViewer v-if="activeStoryUser" :stories="activeStoryUser.stories" :initial-index="0" :is-open="isViewerOpen" :current-user="profile" @close="handleStoryViewerClose" />
      <CreatePostModal :is-open="isPostModalOpen" :current-user="profile" @close="isPostModalOpen = false" @post-created="handlePostCreated" />
    </template>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth'
import CreateStoryModal from '../components/CreateStoryModal.vue'
import StoryViewer from '../components/StoryViewer.vue'
import CreatePostModal from '../components/CreatePostModal.vue'
import PostCard from '../components/PostCard.vue'

const { user, profile } = useAuth()

const posts = ref([])
const suggestedUsers = ref([])
const stories = ref([])
const viewedStoryIds = ref([])
const isLoading = ref(true)
const isFollowingAnyone = ref(false)
const activeStoryUser = ref(null)
const isViewerOpen = ref(false)
const isStoryModalOpen = ref(false)
const isPostModalOpen = ref(false)

const page = ref(0)
const hasMore = ref(true)
const isFetchingMore = ref(false)

let feedChannel = null

const getFollowingIds = async () => {
  const { data } = await supabase.from('follows').select('following_id').eq('follower_id', user.value.id)
  const ids = data?.map(f => f.following_id) || []
  ids.push(user.value.id)
  return ids
}

const fetchPosts = async (followingIds, loadMore = false) => {
  if (!hasMore.value && loadMore) return
  if (loadMore) isFetchingMore.value = true

  const from = page.value * 10
  const to = from + 9 

  const { data, error } = await supabase
    .from('posts')
    .select(`
      *,
      profiles(full_name, avatar_url, location),
      post_media(*),
      likes(user_id),
      comments(count),
      post_saves(id)
    `)
    .in('user_id', followingIds)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (!error && data) {
    const newPosts = data.map(post => ({
      ...post,
      media: post.post_media || [],
      isLiked: post.likes?.some(l => l.user_id === user.value.id) || false,
      likeCount: post.likes?.length || 0,
      commentCount: post.comments?.[0]?.count || 0,
      isSaved: (post.post_saves?.length || 0) > 0
    }))

    if (loadMore) {
      posts.value = [...posts.value, ...newPosts]
    } else {
      posts.value = newPosts
    }

    if (data && data.length < 10) hasMore.value = false
    else page.value++
  }
  if (loadMore) isFetchingMore.value = false
}

const handleScroll = () => {
  const bottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 500
  if (bottom && !isFetchingMore.value && hasMore.value && !isLoading.value) {
    getFollowingIds().then(ids => fetchPosts(ids, true))
  }
}

const fetchStories = async (followingIds) => {
  const { data } = await supabase
    .from('stories')
    .select(`*, profiles(full_name, avatar_url)`)
    .in('user_id', followingIds)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })

  const userStoriesMap = new Map()
  data?.forEach(story => {
    if (!userStoriesMap.has(story.user_id)) {
      userStoriesMap.set(story.user_id, { ...story.profiles, id: story.user_id, stories: [] })
    }
    userStoriesMap.get(story.user_id).stories.push(story)
  })
  stories.value = Array.from(userStoriesMap.values())
}

const fetchViewedStories = async () => {
  const { data } = await supabase.from('story_views').select('story_id').eq('viewer_id', user.value.id)
  if (data) viewedStoryIds.value = data.map(v => v.story_id)
}

const fetchSuggestions = async (followingIds) => {
  const { data } = await supabase.from('profiles').select('*').limit(20)
  if (data) {
    suggestedUsers.value = data.filter(u => !followingIds.includes(u.id)).slice(0, 3)
  }
}

const loadFeedData = async () => {
  if (!user.value) return
  isLoading.value = true
  page.value = 0
  hasMore.value = true
  
  try {
    const followingIds = await getFollowingIds()
    await Promise.all([
      fetchPosts(followingIds, false),
      fetchStories(followingIds),
      fetchViewedStories(),
      fetchSuggestions(followingIds)
    ])
  } catch (error) {
    console.error("Feed error:", error)
  } finally {
    isLoading.value = false
  }
}

const setupFeedRealtime = async () => {
  if (!user.value) return
  const followingIds = await getFollowingIds()
  if (feedChannel) supabase.removeChannel(feedChannel)

  feedChannel = supabase
    .channel('live-feed')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, async (payload) => {
      if (followingIds.includes(payload.new.user_id)) {
        const { data } = await supabase
          .from('posts')
          .select(`*, profiles(full_name, avatar_url, location), post_media(*), likes(user_id), comments(count), post_saves(id)`)
          .eq('id', payload.new.id)
          .single()

        if (data) {
          posts.value.unshift({
            ...data,
            media: data.post_media || [],
            isLiked: false,
            likeCount: 0,
            commentCount: 0,
            isSaved: false
          })
        }
      }
    })
    .subscribe()
}

watch(profile, (newProfile) => {
  if (newProfile && user.value) {
    loadFeedData()
    setupFeedRealtime()
  } else if (!newProfile) {
    isLoading.value = false
  }
}, { immediate: true })

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  if (feedChannel) supabase.removeChannel(feedChannel)
})

const openStoryViewer = (storyUser) => {
  activeStoryUser.value = storyUser
  isViewerOpen.value = true
}

const handleStoryViewerClose = async () => {
  isViewerOpen.value = false
  await fetchViewedStories()
}

const handlePostCreated = async () => {
  await loadFeedData()
}

const handlePostDeleted = (postId) => {
  posts.value = posts.value.filter(p => p.id !== postId)
}

const followSuggestion = async (userToFollow) => {
  if (!user.value) return
  await supabase.from('follows').insert({ follower_id: user.value.id, following_id: userToFollow.id })
  suggestedUsers.value = suggestedUsers.value.filter(u => u.id !== userToFollow.id)
  await supabase.from('notifications').insert({
    user_id: userToFollow.id,
    source_user_id: user.value.id,
    type: 'follow'
  })
  loadFeedData()
}
</script>

<style scoped>
/* UPDATED: WIDER INSTAGRAM-STYLE LAYOUT */
.feed-page { max-width: 1000px; margin: 0 auto; padding: 0 1rem; }
.feed-layout { display: grid; grid-template-columns: 1fr 300px; gap: 3rem; }

@media (max-width: 1024px) { 
  .feed-sidebar { display: none; } 
  .feed-layout { grid-template-columns: 1fr; max-width: 600px; margin: 0 auto; } 
}

.stories-container { display: flex; gap: 1rem; padding: 1.5rem 0; overflow-x: auto; scrollbar-width: none; margin-bottom: 1rem; }
.stories-container::-webkit-scrollbar { display: none; }
.story-item { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; cursor: pointer; min-width: 70px; }
.story-ring { width: 66px; height: 66px; border-radius: 50%; padding: 3px; border: 2px solid var(--color-border); position: relative; transition: transform var(--transition-fast); }
.story-ring.unseen { border-color: var(--color-primary); }
.story-item:hover .story-ring { transform: scale(1.05); }
.story-avatar { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 2px solid var(--color-white); }
.add-icon { position: absolute; bottom: -2px; right: -2px; background: var(--color-primary); color: var(--color-white); width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid var(--color-white); }
.story-name { font-size: 0.75rem; color: var(--color-text-muted); font-weight: 500; max-width: 70px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.composer-card { display: block; background: var(--color-white); border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1.25rem; margin-bottom: 1.5rem; box-shadow: var(--shadow-sm); cursor: pointer; transition: background 0.2s; text-decoration: none; }
.composer-card:hover { background: #FAFAFA; }
.composer-trigger { display: flex; align-items: center; gap: 1rem; }
.composer-avatar { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
.composer-placeholder { flex: 1; color: var(--color-text-muted); font-size: 1rem; }

.discover-prompt { text-align: center; padding: 4rem 2rem; background: var(--color-white); border: 1px solid var(--color-border); border-radius: var(--radius-md); }
.prompt-icon { margin-bottom: 1.5rem; opacity: 0.8; }
.discover-prompt h2 { font-size: 1.5rem; color: var(--color-text-dark); margin-bottom: 0.75rem; }
.discover-prompt p { color: var(--color-text-muted); margin-bottom: 2rem; max-width: 400px; margin-left: auto; margin-right: auto; line-height: 1.5; }
.btn-discover { background: var(--color-primary); color: white; padding: 0.75rem 2rem; border-radius: var(--radius-md); text-decoration: none; font-weight: 600; display: inline-block; transition: background var(--transition-fast); }
.btn-discover:hover { background: var(--color-primary-hover); }

.loading-state { display: flex; flex-direction: column; gap: 1.5rem; }
.skeleton-post { background: var(--color-white); border: 1px solid var(--color-border); border-radius: var(--radius-md); height: 400px; animation: pulse 1.5s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

.sidebar-card { background: var(--color-white); border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1.25rem; margin-bottom: 1rem; }
.user-card { display: flex; align-items: center; gap: 1rem; }
.sidebar-avatar { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; }
.user-info { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.user-name { font-weight: 600; font-size: 0.9rem; color: var(--color-text-dark); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-handle { font-size: 0.8rem; color: var(--color-text-muted); }
.suggestions-header h4 { font-size: 0.9rem; color: var(--color-text-muted); font-weight: 600; margin: 0; }
.suggestion-item { display: flex; align-items: center; gap: 0.75rem; margin-top: 1rem; }
.suggestion-link { display: flex; align-items: center; gap: 0.75rem; flex: 1; min-width: 0; text-decoration: none; color: inherit; }
.suggestion-avatar { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; }
.follow-btn { margin-left: auto; color: var(--color-primary); font-size: 0.8rem; font-weight: 600; background: none; border: none; cursor: pointer; }
.follow-btn:hover { color: var(--color-primary-hover); }
</style>