<template>
  <div class="coming-soon">
    <div class="icon-box">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
    </div>
    <h2>Coming Soon</h2>
    <p>This feature is currently under construction. Check back later!</p>
    <router-link to="/app/feed" class="back-btn">Back to Feed</router-link>
  </div>
</template>

<style scoped>
.coming-soon {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60vh;
  text-align: center;
  color: var(--color-text-muted);
}
.icon-box {
  margin-bottom: 1.5rem;
  background: var(--color-cream);
  padding: 2rem;
  border-radius: 50%;
}
h2 {
  color: var(--color-text-dark);
  margin-bottom: 0.5rem;
  font-size: 1.5rem;
}
p {
  margin-bottom: 2rem;
  max-width: 400px;
}
.back-btn {
  background: var(--color-primary);
  color: white;
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius-md);
  text-decoration: none;
  font-weight: 600;
  transition: background 0.2s;
}
.back-btn:hover {
  background: var(--color-primary-hover);
}
</style>