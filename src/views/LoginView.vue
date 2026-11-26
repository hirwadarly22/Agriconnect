<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- Success State -->
      <div v-if="isSuccess" class="success-message">
        <div class="success-icon"></div>
        <h3>Welcome Back!</h3>
        <p>You have successfully signed in to AgriConnect.</p>
      </div>

      <!-- Login Form -->
      <template v-else>
        <div class="auth-logo">
          <img src="/AgriConnect Community Farm Logo.png" alt="AgriConnect Logo" />
        </div>
        <h1>Log in</h1>
        <p class="auth-subtitle">Connect with the farming community</p>

        <button type="button" class="btn-google" @click="signInWithGoogle">
          <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
            <path d="M3.964 10.712A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.712V4.956H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.044l3.007-2.332Z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.956L3.964 7.288C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>

        <div class="divider">or</div>

        <form @submit.prevent="handleLogin" novalidate>
          <div class="form-group">
            <label for="email">Email</label>
            <input id="email" v-model="form.email" type="email" placeholder="yourname@example.com" :class="{ 'input-error': errors.email }" @blur="validateField('email')" />
            <span v-if="errors.email" class="error-msg">{{ errors.email }}</span>
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <div class="password-wrapper">
              <input id="password" v-model="form.password" :type="showPassword ? 'text' : 'password'" placeholder="Enter your password" :class="{ 'input-error': errors.password }" @blur="validateField('password')" />
              <button type="button" class="toggle-password" @click="showPassword = !showPassword" aria-label="Toggle password">
                <svg v-if="!showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
                <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              </button>
            </div>
            <span v-if="errors.password" class="error-msg">{{ errors.password }}</span>
            <span v-if="authError" class="error-msg" style="margin-top: 0.5rem;">{{ authError }}</span>
          </div>

          <div class="checkbox-group">
            <input id="remember" v-model="form.rememberMe" type="checkbox" />
            <label for="remember" class="checkmark"></label>
            <label for="remember" class="checkbox-label">Remember me</label>
          </div>

          <div class="form-actions">
            <router-link to="/forgot-password" class="forgot-link">Forgot password?</router-link>
          </div>

          <button type="submit" class="btn-primary" :disabled="isSubmitting">
            <span v-if="isSubmitting" class="spinner"></span>
            {{ isSubmitting ? 'Logging in...' : 'Log in' }}
          </button>
        </form>

        <p class="auth-footer">
          Don't have an account? <router-link to="/signup" class="link-green">Sign up</router-link>
        </p>
      </template>
    </div>
  </div>
</template>

<script>
import { supabase } from '../lib/supabase'

export default {
  name: 'LoginView',
  data() {
    return {
      form: { email: '', password: '', rememberMe: false },
      errors: { email: '', password: '' },
      authError: '',
      showPassword: false,
      isSubmitting: false,
      isSuccess: false,
    }
  },
  methods: {
    validateField(field) {
      if (field === 'email') {
        if (!this.form.email.trim()) this.errors.email = 'Email is required'
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email)) this.errors.email = 'Enter a valid email'
        else this.errors.email = ''
      }
      if (field === 'password') {
        if (!this.form.password) this.errors.password = 'Password is required'
        else if (this.form.password.length < 8) this.errors.password = 'Min 8 characters'
        else this.errors.password = ''
      }
    },
    validateAll() {
      this.validateField('email')
      this.validateField('password')
      return !this.errors.email && !this.errors.password
    },
    async handleLogin() {
      this.authError = ''
      if (!this.validateAll()) return
      
      this.isSubmitting = true
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: this.form.email,
        password: this.form.password,
      })

      this.isSubmitting = false

      if (error) {
        this.authError = error.message === 'Invalid login credentials' 
          ? 'Invalid email or password. Please try again.' 
          : error.message
            } else {
        this.isSuccess = true
        // Redirect to dashboard after 1 second
        setTimeout(() => {
          this.$router.push('/app/feed')
        }, 2000)
      }
    },
    async signInWithGoogle() {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      })
      if (error) console.error('Google login error:', error.message)
    },
  },
}
</script>