<template>
  <div class="dashboard-page">
    <!-- Top Navigation Bar -->
    <nav class="top-nav">
      <div class="nav-brand">
        <img src="/AgriConnect Community Farm Logo.png" alt="AgriConnect" class="nav-logo" />
        <span>AgriConnect</span>
      </div>
      <div class="nav-user">
  <span class="user-email">{{ userEmail }}</span>
  <router-link to="/feed" class="btn-profile" style="background: #2e7d32; margin-right: 0.5rem;">Feed</router-link> <!-- NEW -->
  <router-link to="/profile" class="btn-profile">My Profile</router-link>
  <button @click="handleLogout" class="btn-logout" :disabled="isLoggingOut">
    <span v-if="isLoggingOut" class="spinner-small"></span>
    {{ isLoggingOut ? 'Logging out...' : 'Log Out' }}
  </button>
</div>
    </nav>

    <!-- Main Dashboard Content -->
    <main class="dashboard-content">
      <div class="welcome-section">
        <h1>Welcome back, {{ userName }}! 👋</h1>
        <p>Here's what's happening on your farm today.</p>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon"></div>
          <div class="stat-info">
            <h3>Active Crops</h3>
            <p class="stat-value">0</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon"></div>
          <div class="stat-info">
            <h3>Weather Alert</h3>
            <p class="stat-value warning">No alerts</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">💬</div>
          <div class="stat-info">
            <h3>Messages</h3>
            <p class="stat-value">0 New</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📈</div>
          <div class="stat-info">
            <h3>Market Price</h3>
            <p class="stat-value">--</p>
          </div>
        </div>
      </div>

      <!-- Recent Activity Section -->
      <div class="content-section">
        <h2>Recent Activity</h2>
        <div class="empty-state">
          <p>No recent activity to display. Start by adding your first crop!</p>
          <button class="btn-primary" style="max-width: 200px; margin-top: 1rem;">Add New Crop</button>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import { supabase } from '../lib/supabase'
import { useRouter } from 'vue-router'

export default {
  name: 'DashboardView',
  data() {
    return {
      user: null,
      profile: null,
      isLoggingOut: false,
    }
  },
  computed: {
    userName() {
      return this.profile?.full_name || this.user?.email?.split('@')[0] || 'Farmer'
    },
    userEmail() {
      return this.user?.email || ''
    }
  },
  async mounted() {
    // Fetch the current session
    const { data: { session } } = await supabase.auth.getSession()
    this.user = session?.user
    
    if (this.user) {
      // Fetch the user's profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', this.user.id)
        .single()
      
      this.profile = profileData
    }
    
    // If no user somehow slipped through, redirect to login
    if (!this.user) {
      this.$router.push('/login')
    }
  },
  methods: {
    async handleLogout() {
      this.isLoggingOut = true
      const { error } = await supabase.auth.signOut()
      
      if (!error) {
        this.$router.push('/login')
      } else {
        console.error('Logout error:', error.message)
        this.isLoggingOut = false
      }
    }
  }
}
</script>

<style scoped>
.dashboard-page {
  min-height: 100vh;
  background: #f8faf9;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Top Navigation */
.top-nav {
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 50;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: #1b5e20;
}

.nav-logo {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.nav-user {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.user-email {
  color: #64748b;
  font-size: 0.9rem;
}

.btn-profile {
  background: #43a047;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.9rem;
  transition: background 0.2s;
}

.btn-profile:hover {
  background: #2e7d32;
}

.btn-logout {
  background: transparent;
  border: 1px solid #e2e8f0;
  color: #64748b;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
}

.btn-logout:hover:not(:disabled) {
  background: #fef2f2;
  border-color: #fecaca;
  color: #dc2626;
}

.btn-logout:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner-small {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(220, 38, 38, 0.3);
  border-top-color: #dc2626;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Main Content */
.dashboard-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.welcome-section {
  margin-bottom: 2rem;
}

.welcome-section h1 {
  font-size: 1.75rem;
  color: #1e293b;
  margin-bottom: 0.5rem;
}

.welcome-section p {
  color: #64748b;
  font-size: 1rem;
}

/* Stats Grid */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.5rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.stat-icon {
  font-size: 2rem;
  width: 56px;
  height: 56px;
  background: #f0fdf4;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-info h3 {
  font-size: 0.875rem;
  color: #64748b;
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1e293b;
}

.stat-value.warning {
  color: #d97706;
}

/* Content Section */
.content-section {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 2rem;
}

.content-section h2 {
  font-size: 1.25rem;
  color: #1e293b;
  margin-bottom: 1.5rem;
}

.empty-state {
  text-align: center;
  padding: 2rem 0;
  color: #64748b;
}

.btn-primary {
  width: 100%;
  padding: 0.75rem 1.5rem;
  background: #43a047;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease;
}

.btn-primary:hover {
  background: #2e7d32;
}

@media (max-width: 768px) {
  .top-nav {
    padding: 1rem;
  }
  .user-email {
    display: none;
  }
  .dashboard-content {
    padding: 1rem;
  }
}
</style>