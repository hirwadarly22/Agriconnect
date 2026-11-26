<template>
  <div class="edit-profile-page">
    <div class="edit-card">
      <div class="header-row">
        <button @click="router.back()" class="back-btn">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1>Edit Profile</h1>
        <div style="width: 24px;"></div> <!-- Spacer for centering -->
      </div>
      
      <form @submit.prevent="saveProfile" class="edit-form">
        <!-- Avatar Upload -->
        <div class="form-group avatar-group">
          <label>Profile Picture</label>
          <div class="avatar-preview">
            <img 
              :src="previewUrl || profile?.avatar_url || 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'User') + '&background=B7E4A0&color=163D2A'" 
              alt="Preview" 
            />
            <div class="upload-overlay">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </div>
            <input 
              type="file" 
              accept="image/*" 
              @change="handleFileUpload" 
              class="file-input"
            />
          </div>
        </div>

        <!-- Form Fields -->
        <div class="form-group">
          <label for="fullName">Full Name</label>
          <input id="fullName" v-model="form.full_name" type="text" placeholder="Your name" required />
        </div>

        <div class="form-group">
          <label for="username">Username</label>
          <input id="username" v-model="form.username" type="text" placeholder="username" />
        </div>

        <div class="form-group">
          <label for="location">Location</label>
          <input id="location" v-model="form.location" type="text" placeholder="e.g. Kigali, Rwanda" />
        </div>

        <div class="form-group">
          <label for="bio">Bio</label>
          <textarea id="bio" v-model="form.bio" rows="4" placeholder="Tell us about your farm..."></textarea>
        </div>

        <!-- Buttons -->
        <div class="form-actions">
          <button type="submit" class="btn-save" :disabled="isSaving">
            <span v-if="isSaving" class="spinner-small"></span>
            {{ isSaving ? 'Saving...' : 'Save Changes' }}
          </button>
          <router-link to="/app/profile" class="btn-cancel">Cancel</router-link>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { user, profile, fetchProfile } = useAuth()

const form = ref({
  full_name: '',
  username: '',
  location: '',
  bio: ''
})
const file = ref(null)
const previewUrl = ref(null)
const isSaving = ref(false)

// Populate form when profile is loaded
watch(profile, (newProfile) => {
  if (newProfile) {
    form.value = {
      full_name: newProfile.full_name || '',
      username: newProfile.username || '',
      location: newProfile.location || '',
      bio: newProfile.bio || ''
    }
  }
}, { immediate: true })

const handleFileUpload = (event) => {
  const selectedFile = event.target.files[0]
  if (selectedFile) {
    file.value = selectedFile
    previewUrl.value = URL.createObjectURL(selectedFile)
  }
}

const saveProfile = async () => {
  if (!user.value) return
  isSaving.value = true
  let avatarUrl = profile.value?.avatar_url

  try {
    // 1. Upload new image if selected
    if (file.value) {
      const fileExt = file.value.name.split('.').pop()
      const fileName = `${user.value.id}-${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file.value, { upsert: true })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName)
      avatarUrl = publicUrl
    }

    // 2. Update profile in database
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: form.value.full_name,
        username: form.value.username,
        location: form.value.location,
        bio: form.value.bio,
        avatar_url: avatarUrl,
        updated_at: new Date(),
      })
      .eq('id', user.value.id)

    if (error) throw error

    // 3. Refresh the global auth state so the sidebar and feed update instantly!
    await fetchProfile()
    
    // 4. Go back to profile page
    router.push('/app/profile')

  } catch (error) {
    console.error('Error saving profile:', error)
    alert('Failed to save profile: ' + error.message)
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.edit-profile-page {
  min-height: calc(100vh - 100px);
  padding: 2rem 1rem;
  display: flex;
  justify-content: center;
}

.edit-card {
  background: var(--color-white);
  border-radius: var(--radius-lg);
  padding: 2rem;
  width: 100%;
  max-width: 600px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--color-border);
  height: fit-content;
}

.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2rem;
}

.back-btn {
  background: none;
  border: none;
  color: var(--color-text-dark);
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.back-btn:hover {
  background: var(--color-cream);
}

h1 {
  color: var(--color-text-dark);
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
}

.form-group {
  margin-bottom: 1.5rem;
}

label {
  display: block;
  font-weight: 600;
  font-size: 0.9rem;
  color: var(--color-text-dark);
  margin-bottom: 0.5rem;
}

input, textarea {
  width: 100%;
  padding: 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 0.95rem;
  font-family: inherit;
  background: var(--color-cream);
  color: var(--color-text-dark);
  transition: all 0.2s;
}

input:focus, textarea:focus {
  outline: none;
  border-color: var(--color-primary);
  background: var(--color-white);
  box-shadow: 0 0 0 2px rgba(67, 160, 71, 0.1);
}

.avatar-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 2rem;
}

.avatar-preview {
  position: relative;
  width: 110px;
  height: 110px;
  border-radius: 50%;
  cursor: pointer;
  overflow: hidden;
  border: 2px solid var(--color-border);
}

.avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s;
}

.avatar-preview:hover .upload-overlay {
  opacity: 1;
}

.file-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

.btn-save, .btn-cancel {
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius-md);
  font-weight: 600;
  font-size: 0.95rem;
  text-decoration: none;
  cursor: pointer;
  border: none;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.btn-save {
  background: var(--color-primary);
  color: white;
}

.btn-save:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.btn-save:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-cancel {
  background: var(--color-cream);
  color: var(--color-text-dark);
  border: 1px solid var(--color-border);
}

.btn-cancel:hover {
  background: #e2e8e4;
}

.spinner-small {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>