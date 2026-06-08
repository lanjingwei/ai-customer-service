<script setup>
import { useRouter } from 'vue-router'
import { usePetStore } from '../stores/petStore'

const router = useRouter()
const petStore = usePetStore()

const handleItemClick = (action) => {
    if (typeof action === 'string') {
        router.push(action)
    } else {
        alert('该功能开发中...')
    }
}
</script>

<template>
  <div class="pv-container">
      <!-- 顶部用户信息 -->
      <div class="pv-header">
          <div class="pv-header-bg"></div>
          <div class="pv-user-info">
              <div class="pv-avatar">
                  <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="avatar">
              </div>
              <div class="pv-user-details">
                  <h2 class="pv-name">访客用户</h2>
                  <p class="pv-id-row">
                      <span>ID: 88481234</span>
                      <span class="pv-tag">普通会员</span>
                  </p>
              </div>
          </div>
      </div>

      <!-- 快捷数据面板 -->
      <div class="pv-section">
          <div class="pv-stats-card">
              <div class="pv-stat-item" @click="handleItemClick('/chat?q=帮我查询我的订单')">
                  <div class="pv-stat-val">3</div>
                  <div class="pv-stat-label">全部订单</div>
              </div>
              <div class="pv-divider"></div>
              <div class="pv-stat-item" @click="handleItemClick('/pet')">
                  <div class="pv-stat-val">{{ petStore.pets.length }}</div>
                  <div class="pv-stat-label">我的宠物</div>
              </div>
              <div class="pv-divider"></div>
              <div class="pv-stat-item" @click="handleItemClick('/history')">
                  <div class="pv-stat-val">12</div>
                  <div class="pv-stat-label">咨询记录</div>
              </div>
          </div>
      </div>

      <!-- 菜单列表 -->
      <div class="pv-section pv-menus">
          <!-- 服务中心 -->
          <div class="pv-menu-card">
              <div class="pv-menu-title">服务中心</div>
              
              <div class="pv-menu-list">
                  <div class="pv-menu-item" @click="handleItemClick('/chat?q=帮我查询我的订单')">
                      <div class="pv-icon-box" style="background: #FFFBE6; color: #FAAD14;">
                          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/></svg>
                      </div>
                      <span class="pv-item-text">我的订单</span>
                      <svg class="pv-arrow" viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>
                  </div>
                  <div class="pv-line"></div>
                  
                  <div class="pv-menu-item" @click="handleItemClick('/pet')">
                      <div class="pv-icon-box" style="background: #F6FFED; color: #52C41A;">
                          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.5 11.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm15 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-12.5 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm3 5.5c-.73-1.85-2.53-3-4.5-3s-3.77 1.15-4.5 3c-.42 1.06-.17 2.28.66 3.07.83.8 2.04 1.1 3.15.77.34-.1.69-.15 1.04-.15.22 0 .43.02.65.07 1.11.33 2.32.03 3.15-.77.83-.79 1.08-2.01.35-2.99z"/></svg>
                      </div>
                      <span class="pv-item-text">我的宠物</span>
                      <span v-if="petStore.pets.length" class="pv-badge">{{ petStore.pets.length }}只</span>
                      <svg class="pv-arrow" viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>
                  </div>
                  <div class="pv-line"></div>

                  <div class="pv-menu-item" @click="handleItemClick('/history')">
                      <div class="pv-icon-box" style="background: #E6F7FF; color: #1890FF;">
                          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zM11 7h2v6l5.25 3.15-.75 1.23-6-3.75z"/></svg>
                      </div>
                      <span class="pv-item-text">历史对话</span>
                      <svg class="pv-arrow" viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>
                  </div>
              </div>
          </div>

          <!-- 设置与协议 -->
          <div class="pv-menu-card">
              <div class="pv-menu-list">
                  <div class="pv-menu-item" @click="handleItemClick(null)">
                      <div class="pv-icon-box" style="background: #F0F5FF; color: #2F54EB;">
                          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>
                      </div>
                      <span class="pv-item-text">主题设置</span>
                      <svg class="pv-arrow" viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>
                  </div>
                  <div class="pv-line"></div>
                  
                  <div class="pv-menu-item" @click="handleItemClick(null)">
                      <div class="pv-icon-box" style="background: #F5F5F5; color: #595959;">
                          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                      </div>
                      <span class="pv-item-text">服务协议与免责声明</span>
                      <svg class="pv-arrow" viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>
                  </div>
              </div>
          </div>
      </div>
  </div>
</template>

<style scoped>
.pv-container {
    min-height: 100%;
    background-color: #f8fafc;
    padding-bottom: 80px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

.pv-header {
    background-color: #ffffff;
    padding: 48px 24px 32px;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    margin-bottom: 16px;
    position: relative;
    overflow: hidden;
}

.pv-header-bg {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 120px;
    background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
    opacity: 0.1;
    border-bottom-left-radius: 40px;
    border-bottom-right-radius: 40px;
}

.pv-user-info {
    display: flex;
    align-items: center;
    gap: 20px;
    position: relative;
    z-index: 10;
}

.pv-avatar {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    border: 4px solid #ffffff;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    background-color: #f1f5f9;
    overflow: hidden;
    flex-shrink: 0;
}

.pv-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.pv-user-details {
    flex: 1;
}

.pv-name {
    font-size: 24px;
    font-weight: 700;
    color: #1e293b;
    margin: 0 0 4px 0;
}

.pv-id-row {
    font-size: 14px;
    color: #64748b;
    margin: 0;
    display: flex;
    align-items: center;
}

.pv-tag {
    margin-left: 8px;
    padding: 2px 8px;
    background-color: #f1f5f9;
    border-radius: 9999px;
    font-size: 12px;
    font-weight: 500;
    color: #475569;
}

.pv-section {
    padding: 0 16px;
    margin-bottom: 24px;
}

.pv-stats-card {
    background-color: #ffffff;
    border-radius: 16px;
    padding: 16px;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    display: flex;
    justify-content: space-around;
    align-items: center;
}

.pv-stat-item {
    text-align: center;
    cursor: pointer;
    flex: 1;
}

.pv-stat-val {
    font-size: 20px;
    font-weight: 700;
    color: #1e293b;
}

.pv-stat-label {
    font-size: 12px;
    color: #64748b;
    margin-top: 4px;
}

.pv-divider {
    width: 1px;
    height: 40px;
    background-color: #f1f5f9;
}

.pv-menus {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.pv-menu-card {
    background-color: #ffffff;
    border-radius: 16px;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    overflow: hidden;
}

.pv-menu-title {
    padding: 12px 16px;
    font-size: 14px;
    font-weight: 600;
    color: #1e293b;
    border-bottom: 1px solid #f8fafc;
}

.pv-menu-list {
    display: flex;
    flex-direction: column;
}

.pv-menu-item {
    display: flex;
    align-items: center;
    padding: 14px 16px;
    cursor: pointer;
    transition: background-color 0.2s;
}

.pv-menu-item:hover {
    background-color: #f8fafc;
}

.pv-icon-box {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.pv-icon-box svg {
    width: 18px;
    height: 18px;
}

.pv-item-text {
    margin-left: 12px;
    font-size: 15px;
    color: #334155;
    font-weight: 500;
    flex: 1;
}

.pv-badge {
    font-size: 12px;
    font-weight: 700;
    color: #059669;
    background-color: #d1fae5;
    padding: 2px 8px;
    border-radius: 9999px;
    margin-right: 8px;
}

.pv-arrow {
    width: 20px;
    height: 20px;
    color: #cbd5e1;
}

.pv-line {
    height: 1px;
    background-color: #f8fafc;
    margin-left: 56px;
}
</style>
