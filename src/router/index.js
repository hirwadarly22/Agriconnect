import NotificationsView from '../views/NotificationsView.vue'
import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import SignupView from '../views/SignupView.vue'
import ForgotPasswordView from '../views/ForgotPasswordView.vue'
import FeedView from '../views/FeedView.vue'
import DashboardView from '../views/DashboardView.vue'
import ProfileView from '../views/ProfileView.vue'
import EditProfileView from '../views/EditProfileView.vue'
import ExploreView from '../views/ExploreView.vue'
import MessagesView from '../views/MessagesView.vue'
import ComingSoonView from '../views/ComingSoonView.vue'
import AppLayout from '../components/AppLayout.vue'
import { supabase } from '../lib/supabase'
import ClipsView from '../views/ClipsView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/login' },
    { path: '/login', name: 'Login', component: LoginView },
    { path: '/signup', name: 'Signup', component: SignupView },
    { path: '/forgot-password', name: 'ForgotPassword', component: ForgotPasswordView },
    { path: '/reset-password', name: 'ResetPassword', component: () => import('../views/ResetPasswordView.vue') },
    {
      path: '/app',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/app/feed' },
        { path: 'feed', name: 'Feed', component: FeedView },
        { path: 'dashboard', name: 'Dashboard', component: DashboardView },
        { path: 'profile/:id?', name: 'Profile', component: ProfileView },
        { path: 'edit-profile', name: 'EditProfile', component: EditProfileView },
        { path: 'explore', name: 'Explore', component: ExploreView },
        { path: 'messages', name: 'Messages', component: MessagesView },
        { path: 'clips', name: 'Clips', component: ClipsView },
        { path: 'search', name: 'Search', component: ComingSoonView },
        { path: 'notifications', name: 'Notifications', component: NotificationsView },
        { path: 'create', name: 'Create', component: () => import('../views/CreatePostView.vue') },
      ]
    },
  ],
})

router.beforeEach(async (to, from, next) => {
  if (to.meta.requiresAuth) {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      next('/login')
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router