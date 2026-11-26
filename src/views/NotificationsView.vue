<template>
  <div class="notifications-page">
    <div class="notifications-container">
      <h1 class="page-title">Notifications</h1>

      <div v-if="isLoading" class="loading-state">Loading notifications...</div>
      
      <div v-else-if="notifications.length === 0" class="empty-state">
        <div class="empty-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
        </div>
        <h3>No notifications yet</h3>
        <p>When someone follows you or interacts with your posts, you'll see it here.</p>
      </div>

      <div v-else class="notifications-list">
        <div 
          v-for="notif in notifications" 
          :key="notif.id" 
          class="notification-item" 
          :class="{ unread: !notif.is_read }"
        >
          <img 
            :src="notif.source_profile?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" 
            class="notif-avatar" 
          />
          <div class="notif-content">
           <p class="notif-text">
  <strong>{{ notif.source_profile?.full_name || 'Someone' }}</strong> 
  <span v-if="notif.type === 'follow'">started following you.</span>
  <span v-else-if="notif.type === 'like'">liked your post.</span>
  <span v-else-if="notif.type === 'comment'">commented on your post.</span>
</p>
            <span class="notif-time">{{ formatTime(notif.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabase'

const notifications = ref([])
const isLoading = ref(true)
const currentUserId = ref(null)

onMounted(async () => {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user) {
    currentUserId.value = session.user.id
    await fetchNotifications()
  }
})

const fetchNotifications = async () => {
  isLoading.value = true
  
  // Fetch notifications and join with the profiles table to get the follower's name and picture
  const { data, error } = await supabase
    .from('notifications')
    .select(`
      *,
      source_profile:source_user_id(full_name, avatar_url)
    `)
    .eq('user_id', currentUserId.value)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching notifications:', error)
  } else {
    notifications.value = data || []
  }
  
  isLoading.value = false
}

const formatTime = (dateString) => {
  const date = new Date(dateString)
  const diff = (new Date() - date) / 1000
  if (diff < 60) return 'Just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return date.toLocaleDateString()
}
</script>

<style scoped>
.notifications-page {
  max-width: 600px;
  margin: 0 auto;
  padding: 1rem;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-text-dark);
  margin-bottom: 1.5rem;
}

.notifications-container {
  background: var(--color-white);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

.notification-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
  border-bottom: 1px solid var(--color-border);
  transition: background var(--transition-fast);
}

.notification-item:last-child {
  border-bottom: none;
}

.notification-item.unread {
  background: #F0FDF4; /* Very light green for unread */
}

.notification-item:hover {
  background: var(--color-cream);
}

.notif-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.notif-content {
  flex: 1;
}

.notif-text {
  font-size: 0.95rem;
  color: var(--color-text-dark);
  margin: 0 0 0.25rem 0;
  line-height: 1.4;
}

.notif-text strong {
  font-weight: 600;
}

.notif-time {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.loading-state, .empty-state {
  text-align: center;
  padding: 4rem 2rem;
  color: var(--color-text-muted);
}

.empty-icon {
  margin-bottom: 1rem;
  opacity: 0.3;
}

.empty-state h3 {
  font-size: 1.25rem;
  color: var(--color-text-dark);
  margin-bottom: 0.5rem;
}
</style>