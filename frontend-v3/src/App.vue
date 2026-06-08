<script setup>
import { RouterView, useRouter } from 'vue-router'

const router = useRouter()

const navigateTo = (path) => {
  router.push(path)
}

// Pages that show bottom nav (not chat or history sub-pages)
const showNav = (path) => !['/chat', '/history'].includes(path) && !path.startsWith('/article')
</script>

<template>
  <div id="app" class="relative overflow-hidden shadow-2xl mx-auto h-screen w-full max-w-[430px] bg-[var(--bg-primary)]">
    <!-- 全局渐变定义 -->
    <svg style="width:0;height:0;position:absolute;" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="iridescent-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#a1c4fd" />
                <stop offset="50%" stop-color="#c2e9fb" />
                <stop offset="100%" stop-color="#e0c3fc" />
            </linearGradient>
            <linearGradient id="active-nav-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#2D7A4F" />
                <stop offset="100%" stop-color="#4CAF50" />
            </linearGradient>
        </defs>
    </svg>

    <RouterView />

    <!-- 底部导航栏 5TAB -->
    <div v-if="showNav($route.path)" class="bottom-nav">
        <div class="nav-item" :class="{ active: $route.path === '/' }" @click="navigateTo('/')">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
            <span>首页</span>
        </div>
        <div class="nav-item" :class="{ active: $route.path === '/pet' }" @click="navigateTo('/pet')">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.5 11.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm15 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-12.5 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm3 5.5c-.73-1.85-2.53-3-4.5-3s-3.77 1.15-4.5 3c-.42 1.06-.17 2.28.66 3.07.83.8 2.04 1.1 3.15.77.34-.1.69-.15 1.04-.15.22 0 .43.02.65.07 1.11.33 2.32.03 3.15-.77.83-.79 1.08-2.01.35-2.99z"/></svg>
            <span>宠物</span>
        </div>
        <div class="nav-item nav-center-btn" @click="navigateTo('/chat')">
            <div class="nav-center-icon">
                <svg viewBox="0 0 24 24" fill="#fff"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>
            </div>
            <span>客服</span>
        </div>
        <div class="nav-item" :class="{ active: $route.path === '/health' }" @click="navigateTo('/health')">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z"/></svg>
            <span>健康</span>
        </div>
        <div class="nav-item" :class="{ active: $route.path === '/profile' }" @click="navigateTo('/profile')">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
            <span>我的</span>
        </div>
    </div>
  </div>
</template>

<style scoped>
</style>
