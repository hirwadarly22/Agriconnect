<template>
  <div class="app-layout">
    <aside class="sidebar">
      <router-link to="/app/feed" class="logo-container">
        <img src="/AgriConnect Community Farm Logo.png" alt="AgriConnect" class="logo" />
        <span class="logo-text">AgriConnect</span>
      </router-link>

      <nav class="nav-menu">
        <router-link to="/app/feed" class="nav-item" active-class="active">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>Home</span>
        </router-link>
        
        <router-link to="/app/explore" class="nav-item" active-class="active">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span>Explore</span>
        </router-link>

        <router-link to="/app/clips" class="nav-item" active-class="active">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
          <span>Clips</span>
        </router-link>
        
        <router-link to="/app/messages" class="nav-item" active-class="active">
          <div class="icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <span v-if="unreadMessages > 0" class="badge">{{ unreadMessages }}</span>
          </div>
          <span>Messages</span>
        </router-link>
        
        <router-link to="/app/notifications" class="nav-item" active-class="active" @click="unreadNotifications = 0">
          <div class="icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
            <span v-if="unreadNotifications > 0" class="badge">{{ unreadNotifications }}</span>
          </div>
          <span>Notifications</span>
        </router-link>

        <router-link to="/app/create" class="nav-item create-item" active-class="active">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          <span>Create</span>
        </router-link>

        <router-link to="/app/profile" class="nav-item" active-class="active">
          <img :src="profile?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=B7E4A0&color=163D2A'" class="nav-avatar" />
          <span>Profile</span>
        </router-link>
      </nav>

      <div class="bottom-actions">
        <button @click="toggleDarkMode" class="nav-item theme-btn">
          <svg v-if="isDarkMode" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          <span>{{ isDarkMode ? 'Light Mode' : 'Dark Mode' }}</span>
        </button>

        <button @click="handleLogout" class="nav-item logout-btn">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
          <span>Log Out</span>
        </button>
      </div>
    </aside>

    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { user, profile, logout } = useAuth()

const unreadMessages = ref(0)
const unreadNotifications = ref(0)
const isDarkMode = ref(localStorage.getItem('theme') === 'dark')
let badgeChannel = null

const toggleDarkMode = () => {
  isDarkMode.value = !isDarkMode.value
  if (isDarkMode.value) {
    document.documentElement.setAttribute('data-theme', 'dark')
    localStorage.setItem('theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
    localStorage.setItem('theme', 'light')
  }
}

if (isDarkMode.value) document.documentElement.setAttribute('data-theme', 'dark')

const fetchBadges = async () => {
  if (!user.value) return
  const { count: msgCount } = await supabase.from('messages').select('*', { count: 'exact', head: true }).eq('receiver_id', user.value.id).eq('is_read', false)
  const { count: notifCount } = await supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('user_id', user.value.id).eq('is_read', false)
  unreadMessages.value = msgCount || 0
  unreadNotifications.value = notifCount || 0
}

const setupBadgeRealtime = () => {
  if (!user.value) return
  if (badgeChannel) supabase.removeChannel(badgeChannel)
  badgeChannel = supabase.channel('badge-updates')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${user.value.id}` }, () => { unreadMessages.value++ })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.value.id}` }, () => { unreadNotifications.value++ })
    .subscribe()
}

watch(user, (newUser) => {
  if (newUser) { fetchBadges(); setupBadgeRealtime() }
}, { immediate: true })

onUnmounted(() => { if (badgeChannel) supabase.removeChannel(badgeChannel) })

const handleLogout = async () => {
  await logout()
  router.push('/login')
}
</script>

<style scoped>
.app-layout { display: flex; min-height: 100vh; background-color: var(--color-cream); }
.sidebar { width: 260px; background: var(--color-white); border-right: 1px solid var(--color-border); padding: 1.5rem 1rem; display: flex; flex-direction: column; position: fixed; height: 100vh; z-index: 50; }
.logo-container { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 0.75rem; margin-bottom: 2rem; text-decoration: none; color: inherit; }
.logo { width: 36px; height: 36px; object-fit: contain; }
.logo-text { font-size: 1.25rem; font-weight: 700; color: var(--color-forest); }
.nav-menu { flex: 1; display: flex; flex-direction: column; gap: 0.25rem; }
.nav-item { display: flex; align-items: center; gap: 1rem; padding: 0.85rem 1rem; border-radius: var(--radius-md); color: var(--color-text-dark); font-weight: 500; text-decoration: none; transition: background 0.2s; background: none; border: none; cursor: pointer; font-size: 1rem; width: 100%; }
.nav-item:hover, .nav-item.active { background: var(--color-cream); }
.nav-item.active { font-weight: 600; }
.nav-avatar { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; }
.bottom-actions { margin-top: auto; display: flex; flex-direction: column; gap: 0.5rem; }
.theme-btn { color: var(--color-text-dark); }
.logout-btn { color: var(--color-danger); }
.icon-wrapper { position: relative; display: flex; align-items: center; justify-content: center; }
.badge { position: absolute; top: -6px; right: -8px; background: var(--color-danger); color: white; font-size: 0.65rem; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 4px; border: 2px solid var(--color-white); }
.main-content { flex: 1; margin-left: 260px; min-height: 100vh; }
@media (max-width: 768px) { .sidebar { display: none; } .main-content { margin-left: 0; padding-bottom: 60px; } }
</style>