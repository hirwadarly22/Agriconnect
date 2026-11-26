<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-logo">
        <img src="/AgriConnect Community Farm Logo.png" alt="AgriConnect Logo" />
      </div>
      <h1>Set New Password</h1>
      <p class="auth-subtitle">Enter your new password below</p>

      <form @submit.prevent="handleUpdatePassword" novalidate>
        <div class="form-group">
          <label for="password">New Password</label>
          <input id="password" v-model="password" type="password" placeholder="New password" required />
        </div>

        <button type="submit" class="btn-primary" :disabled="isSubmitting">
          <span v-if="isSubmitting" class="spinner"></span>
          {{ isSubmitting ? 'Updating...' : 'Update Password' }}
        </button>
        
        <p v-if="error" class="error-msg" style="margin-top: 1rem;">{{ error }}</p>
        <p v-if="success" class="success-msg" style="margin-top: 1rem; color: #43a047;">Password updated! Redirecting to login...</p>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabase'
import { useRouter } from 'vue-router'

const password = ref('')
const isSubmitting = ref(false)
const error = ref('')
const success = ref(false)
const router = useRouter()

const handleUpdatePassword = async () => {
  if (password.value.length < 8) {
    error.value = 'Password must be at least 8 characters.'
    return
  }
  
  isSubmitting.value = true
  error.value = ''
  
  const { error: updateError } = await supabase.auth.updateUser({
    password: password.value
  })

  isSubmitting.value = false

  if (updateError) {
    error.value = updateError.message
  } else {
    success.value = true
    setTimeout(() => {
      router.push('/login')
    }, 2000)
  }
}
</script>