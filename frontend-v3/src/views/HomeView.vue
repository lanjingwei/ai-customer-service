<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePetStore } from '../stores/petStore'
import { articles } from '../data/articles.js'

const router = useRouter()
const petStore = usePetStore()

const navigateTo = (path) => router.push(path)

// 场景入口
const sceneEntries = [
  { icon: '🐾', label: '宠物问诊', desc: 'AI专业解答', color: '#2D7A4F', query: 'pet' },
  { icon: '💊', label: '健康咨询', desc: '医疗器械指导', color: '#4A90D9', query: 'health' },
  { icon: '📦', label: '订单追踪', desc: '查物流催发货', color: '#F5A623', query: '帮我查询我的订单' },
  { icon: '🛒', label: '热销好物', desc: '精选好价', color: '#E84855', query: '给我推荐热销商品' }
]

// 热销商品（模拟数据，后续可对接后端）
const hotProducts = [
  { id: 'G2001', name: '皇家全价成猫粮', desc: '科学营养 亮泽被毛', price: '129', originalPrice: '159', image: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?ixlib=rb-4.0.3&w=300&q=80', tag: '热销', sold: '2.3万+' },
  { id: 'G2002', name: '宠物体内驱虫药', desc: '广谱驱虫 安全高效', price: '68', originalPrice: '98', image: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?ixlib=rb-4.0.3&w=300&q=80', tag: '必备', sold: '1.8万+' },
  { id: 'G3001', name: '欧姆龙电子血压计', desc: '语音播报 一键测压', price: '299', originalPrice: '399', image: 'https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?ixlib=rb-4.0.3&w=300&q=80', tag: '特惠', sold: '9800+' },
  { id: 'G3002', name: '家用红外额温枪', desc: '1秒速测 精准可靠', price: '89', originalPrice: '139', image: 'https://images.unsplash.com/photo-1584308666544-e63dbb0a5884?ixlib=rb-4.0.3&w=300&q=80', tag: '新品', sold: '5600+' }
]

// 健康知识/科普 - 使用文章数据
const tips = articles

// Banner 数据
const banners = [
  { title: '🐾 新会员专享', subtitle: '首单满99减20', gradient: 'linear-gradient(135deg, #1a1d21 0%, #374151 100%)' },
  { title: '💊 家庭健康季', subtitle: '医疗器械低至5折', gradient: 'linear-gradient(135deg, #2D7A4F 0%, #43A66D 100%)' },
  { title: '🐱 猫粮囤货节', subtitle: '皇家/渴望/GO限时特惠', gradient: 'linear-gradient(135deg, #92400e 0%, #b45309 100%)' }
]

const currentBanner = ref(0)
// Auto-rotate banners
let bannerTimer = null
const startBannerTimer = () => {
  bannerTimer = setInterval(() => {
    currentBanner.value = (currentBanner.value + 1) % banners.length
  }, 4000)
}
startBannerTimer()

const goChat = (query) => {
  router.push({ path: '/chat', query: { q: query } })
}
</script>

<template>
  <div class="page home-page">
    <div class="home-content">
      <!-- 顶部搜索栏 -->
      <div class="home-search-bar" @click="goChat('我想搜索商品')">
        <svg viewBox="0 0 24 24" fill="#999" width="18" height="18"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
        <span>搜一搜宠物好物、医疗器械...</span>
      </div>

      <!-- Banner 轮播 -->
      <div class="home-banner" @click="goChat(banners[currentBanner].subtitle)">
        <div class="banner-slide" :style="{ background: banners[currentBanner].gradient }">
          <div class="banner-text">
            <div class="banner-title">{{ banners[currentBanner].title }}</div>
            <div class="banner-subtitle">{{ banners[currentBanner].subtitle }}</div>
          </div>
          <div class="banner-action">立即查看 →</div>
        </div>
        <div class="banner-dots">
          <span v-for="(b, i) in banners" :key="i" class="dot" :class="{ active: i === currentBanner }" @click.stop="currentBanner = i"></span>
        </div>
      </div>

      <!-- 场景入口 4宫格 -->
      <div class="scene-grid">
        <div v-for="entry in sceneEntries" :key="entry.label" class="scene-item" @click="goChat(entry.query)">
          <div class="scene-icon" :style="{ background: entry.color + '15' }">
            <span>{{ entry.icon }}</span>
          </div>
          <div class="scene-label">{{ entry.label }}</div>
          <div class="scene-desc">{{ entry.desc }}</div>
        </div>
      </div>



      <!-- 今日特惠 - 横滑商品列表 -->
      <div class="section-header">
        <div class="section-title">
          <span class="section-emoji">🔥</span>
          <span>今日特惠</span>
        </div>
        <span class="section-more" @click="goChat('给我推荐热销商品')">更多 →</span>
      </div>
      <div class="products-scroll">
        <div v-for="product in hotProducts" :key="product.id" class="product-card" @click="goChat('我想了解' + product.name)">
          <div class="pc-img-wrap">
            <img :src="product.image" :alt="product.name" loading="lazy" @error="$event.target.src='https://placehold.co/300x300/e2e8f0/94a3b8?text=Image+Not+Found'">
            <span class="pc-tag" v-if="product.tag">{{ product.tag }}</span>
          </div>
          <div class="pc-name">{{ product.name }}</div>
          <div class="pc-desc">{{ product.desc }}</div>
          <div class="pc-price-row">
            <span class="pc-price">¥{{ product.price }}</span>
            <span class="pc-original">¥{{ product.originalPrice }}</span>
          </div>
          <div class="pc-sold">已售{{ product.sold }}</div>
        </div>
      </div>

      <!-- 知识精选 -->
      <div class="section-header" style="margin-top: 24px;">
        <div class="section-title">
          <span class="section-emoji">📖</span>
          <span style="font-weight: 800;">知识大厅精选</span>
        </div>
        <span class="section-more" @click="navigateTo('/articles')">查看全部内容 →</span>
      </div>
      
      <div class="articles-scroll-container">
        <div v-for="tip in tips" :key="tip.id" class="home-article-card" @click="navigateTo('/article/' + tip.id)">
          <div class="hac-cover">
            <img :src="tip.cover" :alt="tip.title" loading="lazy" @error="$event.target.src='https://placehold.co/600x400/e2e8f0/94a3b8?text=Image+Not+Found'">
            <div class="hac-domain-tag" :class="tip.domain">
              {{ tip.domain === 'human' ? '👨‍👩‍👧 人类健康' : '🐾 宠物百科' }}
            </div>
            <div class="hac-overlay"></div>
          </div>
          <div class="hac-body">
            <div class="hac-title">{{ tip.title }}</div>
            <div class="hac-footer">
              <span class="hac-category">{{ tip.category || tip.tag }}</span>
              <span class="hac-meta">{{ tip.views }} 浏览</span>
            </div>
          </div>
        </div>
      </div>

      <!-- AI 客服入口浮动 -->
      <div class="fab-ai" @click="navigateTo('/chat')">
        <svg viewBox="0 0 24 24" fill="#fff" width="24" height="24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
.articles-scroll-container {
  display: flex;
  overflow-x: auto;
  padding: 8px 16px 24px;
  gap: 16px;
  scrollbar-width: none;
  margin-left: -16px;
  margin-right: -16px;
}
.articles-scroll-container::-webkit-scrollbar {
  display: none;
}
.articles-scroll-container::before,
.articles-scroll-container::after {
  content: '';
  width: 1px;
  flex-shrink: 0;
}
.home-article-card {
  width: 240px;
  flex-shrink: 0;
  background: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  border: 1px solid #f1f5f9;
  cursor: pointer;
  transition: transform 0.2s;
}
.home-article-card:active {
  transform: scale(0.97);
}
.hac-cover {
  width: 100%;
  height: 140px;
  position: relative;
}
.hac-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.hac-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(0,0,0,0.4) 100%);
}
.hac-domain-tag {
  position: absolute;
  top: 10px; left: 10px;
  font-size: 11px;
  font-weight: 600;
  color: white;
  padding: 4px 8px;
  border-radius: 8px;
  z-index: 2;
  box-shadow: 0 2px 4px rgba(0,0,0,0.15);
}
.hac-domain-tag.human {
  background-color: rgba(59, 130, 246, 0.9);
  backdrop-filter: blur(4px);
}
.hac-domain-tag.pet {
  background-color: rgba(245, 166, 35, 0.9);
  backdrop-filter: blur(4px);
}
.hac-body {
  padding: 14px;
}
.hac-title {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.4;
  margin-bottom: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  height: 42px;
}
.hac-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.hac-category {
  font-size: 11px;
  font-weight: 600;
  color: #3b82f6;
  background: #eff6ff;
  padding: 3px 8px;
  border-radius: 6px;
}
.hac-meta {
  font-size: 11px;
  color: #94a3b8;
}
</style>
