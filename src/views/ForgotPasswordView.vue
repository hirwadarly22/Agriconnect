<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- Success State -->
      <div v-if="emailSent" class="success-message">
        <div class="success-icon"></div>
        <h3>Check your email</h3>
        <p>
          If an account exists for <strong>{{ form.email }}</strong>, 
          you will receive a password reset link shortly.
        </p>
        <router-link to="/login" class="btn-primary" style="text-decoration: none; display: inline-flex; margin-top: 1rem;">
          Back to Login
        </router-link>
      </div>

      <!-- Forgot Password Form -->
      <template v-else>
        <div class="auth-logo">
          <img src="/AgriConnect Community Farm Logo.png" alt="AgriConnect Logo" />
        </div>
        <h1>Reset Password</h1>
        <p class="auth-subtitle">Enter your Email Address to receive a reset link</p>

        <form @submit.prevent="handleForgotPassword" novalidate>
          <div class="form-group">
            <label for="email">Email</label>
            <input 
              id="email" 
              v-model="form.email" 
              type="email" 
              placeholder="yourname@example.com" 
              :class="{ 'input-error': errors.email }" 
              @blur="validateEmail" 
            />
            <span v-if="errors.email" class="error-msg">{{ errors.email }}</span>
            <span v-if="authError" class="error-msg" style="margin-top: 0.5rem; color: #ed4956;">{{ authError }}</span>
          </div>

          <button type="submit" class="btn-primary" :disabled="isSubmitting">
            <span v-if="isSubmitting" class="spinner"></span>
            {{ isSubmitting ? 'Sending link...' : 'Send Reset Link' }}
          </button>
        </form>

        <p class="auth-footer">
          Remember your password? 
          <router-link to="/login" class="link-green">Log in</router-link>
        </p>
      </template>
    </div>
  </div>
</template>

<script>
import { supabase } from '../lib/supabase'

export default {
  name: 'ForgotPasswordView',
  data() {
    return {
      form: { email: '' },
      errors: { email: '' },
      authError: '',
      isSubmitting: false,
      emailSent: false,
    }
  },
  methods: {
    validateEmail() {
      if (!this.form.email.trim()) {
        this.errors.email = 'Email is required'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email)) {
        this.errors.email = 'Please enter a valid email address'
      } else {
        this.errors.email = ''
      }
    },
    async handleForgotPassword() {
      this.authError = ''
      this.validateEmail()
      
      if (this.errors.email) return
      
      this.isSubmitting = true
      
      // Call Supabase to send the reset email
      const { error } = await supabase.auth.resetPasswordForEmail(this.form.email, {
        redirectTo: window.location.origin + '/reset-password', // Redirects back to login after they click the link
      })

      this.isSubmitting = false

      if (error) {
        this.authError = error.message
      } else {
        // Supabase always returns success even if the email doesn't exist 
        // (for security reasons, to prevent email enumeration)
        this.emailSent = true
      }
    },
  },
}
</script>