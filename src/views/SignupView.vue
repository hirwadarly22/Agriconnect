<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- Success State -->
      <div v-if="isSuccess" class="success-message">
        <div class="success-icon">🎉</div>
        <h3>Check your email!</h3>
        <p>We've sent a confirmation link to <strong>{{ form.email }}</strong>. Please click it to activate your account.</p>
      </div>

      <!-- Signup Form -->
      <template v-else>
        <div class="auth-logo">
          <img src="/AgriConnect Community Farm Logo.png" alt="AgriConnect Logo" />
        </div>
        <h1>Sign up</h1>
        <p class="auth-subtitle">Join farmers and buyers worldwide</p>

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

        <form @submit.prevent="handleSignup" novalidate>
          <div class="form-group">
            <label for="fullName">Full Name</label>
            <input id="fullName" v-model="form.fullName" type="text" placeholder="Ex: Hirwa Darly" :class="{ 'input-error': errors.fullName }" @blur="validateField('fullName')" />
            <span v-if="errors.fullName" class="error-msg">{{ errors.fullName }}</span>
          </div>

          <div class="form-group">
            <label for="email">Email</label>
            <input id="email" v-model="form.email" type="email" placeholder="yourname@example.com" :class="{ 'input-error': errors.email }" @blur="validateField('email')" />
            <span v-if="errors.email" class="error-msg">{{ errors.email }}</span>
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <div class="password-wrapper">
              <input id="password" v-model="form.password" :type="showPassword ? 'text' : 'password'" placeholder="Create a password" :class="{ 'input-error': errors.password }" @input="updateStrength" @blur="validateField('password')" />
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
            
            <div v-if="form.password" class="strength-meter">
              <div class="strength-bar" :class="strengthClass"></div>
              <div class="strength-bar" :class="strengthClass"></div>
              <div class="strength-bar" :class="strengthClass"></div>
            </div>
            <div v-if="form.password" class="strength-text" :class="strengthClass">{{ strengthText }}</div>
            
            <span v-if="errors.password" class="error-msg">{{ errors.password }}</span>
            <span v-if="authError" class="error-msg" style="margin-top: 0.5rem; color: #ed4956;">{{ authError }}</span>
          </div>

          <div class="form-group">
            <label for="confirmPassword">Confirm Password</label>
            <div class="password-wrapper">
              <input id="confirmPassword" v-model="form.confirmPassword" :type="showConfirmPassword ? 'text' : 'password'" placeholder="Confirm password" :class="{ 'input-error': errors.confirmPassword }" @blur="validateField('confirmPassword')" />
              <button type="button" class="toggle-password" @click="showConfirmPassword = !showConfirmPassword" aria-label="Toggle password">
                <svg v-if="!showConfirmPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
                <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              </button>
            </div>
            <span v-if="errors.confirmPassword" class="error-msg">{{ errors.confirmPassword }}</span>
          </div>

          <div class="checkbox-group">
            <input id="terms" v-model="form.terms" type="checkbox" />
            <label for="terms" class="checkmark"></label>
            <label for="terms" class="checkbox-label">I agree to the <a href="#">Terms</a> & <a href="#">Privacy Policy</a></label>
          </div>

          <button type="submit" class="btn-primary" :disabled="isSubmitting">
            <span v-if="isSubmitting" class="spinner"></span>
            {{ isSubmitting ? 'Creating account...' : 'Sign up' }}
          </button>
        </form>

        <p class="auth-footer">
          Have an account? <router-link to="/login" class="link-green">Log in</router-link>
        </p>
      </template>
    </div>
  </div>
</template>

<script>
import { supabase } from '../lib/supabase'

export default {
  name: 'SignupView',
  data() {
    return {
      form: { fullName: '', email: '', password: '', confirmPassword: '', terms: false },
      errors: { fullName: '', email: '', password: '', confirmPassword: '' },
      authError: '',
      showPassword: false,
      showConfirmPassword: false,
      isSubmitting: false,
      isSuccess: false,
      strengthLevel: 0,
    }
  },
  computed: {
    strengthClass() {
      if (this.strengthLevel === 1) return 'weak'
      if (this.strengthLevel === 2) return 'medium'
      if (this.strengthLevel === 3) return 'strong'
      return ''
    },
    strengthText() {
      if (this.strengthLevel === 1) return 'Weak'
      if (this.strengthLevel === 2) return 'Medium'
      if (this.strengthLevel === 3) return 'Strong'
      return ''
    }
  },
  methods: {
    updateStrength() {
      const p = this.form.password
      let score = 0
      if (p.length >= 8) score++
      if (/[A-Z]/.test(p) && /[0-9]/.test(p)) score++
      if (/[^A-Za-z0-9]/.test(p)) score++
      this.strengthLevel = Math.min(score, 3)
    },
    validateField(field) {
      switch (field) {
        case 'fullName':
          if (!this.form.fullName.trim()) this.errors.fullName = 'Name is required'
          else if (this.form.fullName.trim().length < 2) this.errors.fullName = 'Min 2 characters'
          else this.errors.fullName = ''
          break
        case 'email':
          if (!this.form.email.trim()) this.errors.email = 'Email is required'
          else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email)) this.errors.email = 'Invalid email'
          else this.errors.email = ''
          break
        case 'password':
          if (!this.form.password) this.errors.password = 'Password is required'
          else if (this.form.password.length < 8) this.errors.password = 'Min 8 characters'
          else this.errors.password = ''
          if (this.form.confirmPassword) this.validateField('confirmPassword')
          break
        case 'confirmPassword':
          if (!this.form.confirmPassword) this.errors.confirmPassword = 'Confirm password'
          else if (this.form.password !== this.form.confirmPassword) this.errors.confirmPassword = 'Passwords do not match'
          else this.errors.confirmPassword = ''
          break
      }
    },
    validateAll() {
      ['fullName', 'email', 'password', 'confirmPassword'].forEach(f => this.validateField(f))
      if (!this.form.terms) {
        this.authError = 'Please accept the Terms & Privacy Policy.'
        return false
      }
      return Object.values(this.errors).every(e => !e)
    },
    async handleSignup() {
      this.authError = ''
      if (!this.validateAll()) return
      
      this.isSubmitting = true
      
            const { data, error } = await supabase.auth.signUp({
        email: this.form.email,
        password: this.form.password,
        options: {
          data: {
            full_name: this.form.fullName, // This gets saved to the profile automatically by the trigger!
          },
        },
      })

      this.isSubmitting = false

      if (error) {
        // THIS LINE WILL PRINT THE EXACT ERROR TO YOUR CONSOLE
        console.error('Supabase Signup Error:', error)
        this.authError = error.message
           } else {
        this.isSuccess = true
        // Redirect to login after 3 seconds so they can read the "check email" message
        setTimeout(() => {
          this.$router.push('/login')
        }, 3000)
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