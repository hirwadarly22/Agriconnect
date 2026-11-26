import { ref } from 'vue'
import { supabase } from '../lib/supabase'

const user = ref(null)
const profile = ref(null)
const loading = ref(true)

// 1. Listen to auth changes immediately (runs once when file is imported)
supabase.auth.onAuthStateChange((event, session) => {
  user.value = session?.user || null
  if (user.value) {
    fetchProfile(user.value.id)
  } else {
    profile.value = null
    loading.value = false
  }
})

// 2. Fetch initial session
supabase.auth.getSession().then(({ data: { session } }) => {
  user.value = session?.user || null
  if (user.value) {
    fetchProfile(user.value.id)
  } else {
    loading.value = false
  }
})

const fetchProfile = async (userId) => {
  try {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    // Fallback if profile doesn't exist so the UI never crashes
    profile.value = data || { id: userId, full_name: 'AgriConnect User' }
  } catch (err) {
    profile.value = { id: userId, full_name: 'AgriConnect User' }
  } finally {
    loading.value = false
  }
}

export function useAuth() {
  const logout = async () => {
    await supabase.auth.signOut()
  }
  return { user, profile, loading, logout, fetchProfile }
}