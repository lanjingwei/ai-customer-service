<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePetStore } from '../stores/petStore'

const router = useRouter()
const petStore = usePetStore()

// 添加宠物表单
const showAddForm = ref(false)
const editingPet = ref(null)
const form = ref({ name: '', species: 'cat', breed: '', age: '', weight: '', gender: 'unknown', vaccinated: false, nextDeworming: '' })

// 宠物品种数据
const catBreeds = [
  '中华田园猫', '英国短毛猫', '美国短毛猫', '布偶猫', '加菲猫', '波斯猫', 
  '缅因猫', '暹罗猫', '金吉拉', '无毛猫(斯芬克斯)', '俄罗斯蓝猫', '阿比西尼亚猫', 
  '德文卷毛猫', '柯尼斯卷毛猫', '豹猫', '孟买猫', '折耳猫', '卷耳猫', '缅甸猫', '其他猫咪'
]

const dogBreeds = [
  '中华田园犬(土狗)', '金毛寻回犬', '拉布拉多', '哈士奇', '萨摩耶', '阿拉斯加', 
  '柯基犬', '柴犬', '贵宾犬(泰迪)', '比熊犬', '博美犬', '雪纳瑞', 
  '吉娃娃', '巴哥犬', '法国斗牛犬', '英国斗牛犬', '边境牧羊犬', '德国牧羊犬', 
  '秋田犬', '马犬', '杜宾犬', '罗威纳犬', '松狮犬', '斑点狗', '其他狗狗'
]

const otherBreeds = ['兔子', '仓鼠', '龙猫', '豚鼠(荷兰猪)', '刺猬', '鹦鹉', '乌龟', '蜥蜴', '蛇', '其他']

const currentBreeds = computed(() => {
  if (form.value.species === 'cat') return catBreeds
  if (form.value.species === 'dog') return dogBreeds
  return otherBreeds
})

// 监听物种变化，自动清空品种
import { watch } from 'vue'
watch(() => form.value.species, () => {
  form.value.breed = ''
})

// 异常行为分析器
const behaviorText = ref('')

// 添加提醒表单
const showAddReminder = ref(false)
const reminderForm = ref({ title: '', time: '08:00' })

const speciesEmoji = (s) => ({ cat: '🐱', dog: '🐶', other: '🐾' }[s] || '🐾')
const speciesLabel = (s) => ({ cat: '猫咪', dog: '狗狗', other: '其他' }[s] || '宠物')
const genderLabel = (g) => ({ male: '♂ 公', female: '♀ 母', unknown: '未知' }[g] || '')

const openAddForm = () => {
  editingPet.value = null
  form.value = { name: '', species: 'cat', breed: '', age: '', weight: '', gender: 'unknown', vaccinated: false, nextDeworming: '' }
  showAddForm.value = true
}

const openEditForm = (pet) => {
  editingPet.value = pet.id
  form.value = { ...pet }
  showAddForm.value = true
}

const submitPet = () => {
  if (!form.value.name.trim()) return alert('请输入宠物名字')
  if (editingPet.value) {
    petStore.updatePet(editingPet.value, form.value)
  } else {
    petStore.addPet(form.value)
  }
  showAddForm.value = false
}

const submitReminder = () => {
  if (!reminderForm.value.title.trim()) return alert('请输入提醒内容')
  petStore.addReminder(reminderForm.value)
  showAddReminder.value = false
  reminderForm.value = { title: '', time: '08:00' }
}

const dewormDaysLeft = computed(() => {
  if (!petStore.activePet?.nextDeworming) return null
  const diff = Math.ceil((new Date(petStore.activePet.nextDeworming) - new Date()) / 86400000)
  return diff > 0 ? diff : 0
})

const goAIConsult = () => {
  const ctx = petStore.getPetContext()
  const q = ctx ? ctx + '，请帮我进行定期的健康评估和喂养建议。' : '请给我一些养宠建议。'
  router.push({ path: '/chat', query: { q } })
}

const goShop = (keyword) => {
  const p = petStore.activePet
  const ctx = p ? `${p.age ? p.age+'岁' : ''}${p.breed || speciesLabel(p.species)}` : '宠物'
  router.push({ path: '/chat', query: { q: `作为专业的导购，请为我的${ctx}推荐适合的${keyword}，请列出具体产品特点。` } })
}

const analyzeBehavior = () => {
  if (!behaviorText.value.trim()) return alert('请先描述宠物的异常行为或叫声')
  const ctx = petStore.getPetContext()
  const q = `${ctx}。最近它有以下异常行为或叫声：“${behaviorText.value}”。请作为专业的宠物行为学专家和兽医，帮我分析它可能在表达什么情绪、是否可能生病了，以及我该如何应对？（如果是叫声，请从动物行为学角度解读）`
  behaviorText.value = ''
  router.push({ path: '/chat', query: { q } })
}

const goBack = () => {
  router.push('/profile')
}
</script>

<template>
  <div class="pv-container">
    <!-- Header -->
    <header class="pv-header">
        <div class="pv-header-back" @click="goBack">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        </div>
        <div class="pv-header-title">智能宠物管家</div>
        <div class="pv-header-right">
            <button v-if="petStore.pets.length > 0" class="pv-add-mini-btn" @click="openAddForm">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            </button>
        </div>
    </header>

    <div class="pv-content scrollbar-hide">
      <!-- 宠物切换器 -->
      <div v-if="petStore.pets.length > 0" class="pv-tabs-wrapper">
        <div class="pv-tabs">
          <div v-for="pet in petStore.pets" :key="pet.id"
               class="pv-tab" :class="{ active: pet.id === petStore.activePetId }"
               @click="petStore.setActivePet(pet.id)">
            <span class="pv-tab-emoji">{{ speciesEmoji(pet.species) }}</span>
            <span class="pv-tab-name">{{ pet.name }}</span>
          </div>
        </div>
      </div>

      <!-- 宠物档案卡 (健康档案) -->
      <div v-if="petStore.activePet" class="pv-card mt-2">
        <div class="pv-card-bg-gradient"></div>
        <div class="pv-profile-top relative z-10">
          <div class="pv-avatar-box">
             <span class="text-4xl">{{ speciesEmoji(petStore.activePet.species) }}</span>
          </div>
          <div class="pv-info-box">
            <div class="flex-between">
                <div class="pv-name">{{ petStore.activePet.name }}</div>
                <div class="pv-edit-btn" @click="openEditForm(petStore.activePet)">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                </div>
            </div>
            <div class="pv-tags">
              <span class="pv-tag">{{ petStore.activePet.breed || speciesLabel(petStore.activePet.species) }}</span>
              <span v-if="petStore.activePet.age" class="pv-tag">{{ petStore.activePet.age }}岁</span>
              <span v-if="petStore.activePet.weight" class="pv-tag">{{ petStore.activePet.weight }}kg</span>
              <span v-if="petStore.activePet.gender !== 'unknown'" class="pv-tag">{{ genderLabel(petStore.activePet.gender) }}</span>
            </div>
          </div>
        </div>
        
        <div class="pv-stats-grid relative z-10">
          <div class="pv-stat-box">
            <div class="pv-stat-icon" :style="{ color: petStore.activePet.vaccinated ? '#10B981' : '#F43F5E', background: petStore.activePet.vaccinated ? '#D1FAE5' : '#FFE4E6' }">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
            </div>
            <div class="pv-stat-info">
              <div class="pv-stat-label">疫苗接种</div>
              <div class="pv-stat-val" :style="{ color: petStore.activePet.vaccinated ? '#059669' : '#E11D48' }">{{ petStore.activePet.vaccinated ? '已免疫' : '未接种' }}</div>
            </div>
          </div>
          <div class="pv-stat-box">
            <div class="pv-stat-icon" :style="{ color: dewormDaysLeft !== null && dewormDaysLeft <= 7 ? '#F59E0B' : '#3B82F6', background: dewormDaysLeft !== null && dewormDaysLeft <= 7 ? '#FEF3C7' : '#DBEAFE' }">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
            </div>
            <div class="pv-stat-info">
              <div class="pv-stat-label">驱虫倒计时</div>
              <div class="pv-stat-val" :style="{ color: dewormDaysLeft !== null && dewormDaysLeft <= 7 ? '#D97706' : '#2563EB' }">{{ dewormDaysLeft !== null ? (dewormDaysLeft === 0 ? '今日驱虫' : dewormDaysLeft + '天') : '未设置' }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态引导 -->
      <div v-else class="pv-empty-state">
        <div class="pv-empty-icon">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
        </div>
        <div class="pv-empty-title">欢迎来到智能宠物管家</div>
        <div class="pv-empty-desc">添加您的毛孩子，开启健康数据追踪、AI异常行为分析与个性化购物推荐。</div>
        <button class="pv-primary-btn w-full mt-4" @click="openAddForm">添加我的宠物</button>
      </div>

      <!-- AI 异常行为 & 叫声翻译器 -->
      <div v-if="petStore.activePet" class="pv-card ai-card">
        <div class="pv-card-header">
          <div class="pv-card-title flex items-center">
             <span class="mr-2">🔍</span> AI 行为与叫声翻译器
          </div>
          <span class="pv-card-subtitle text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded text-xs font-bold">深度解析</span>
        </div>
        <div class="text-sm text-slate-500 mb-3 leading-relaxed">
            宠物出现异常行为或连续发出奇怪的叫声？告诉AI，我们将从动物行为学及兽医角度为您解读它的潜在情绪与健康风险。
        </div>
        <div class="pv-ai-input-box">
            <textarea v-model="behaviorText" class="pv-ai-textarea" placeholder="例如：狗狗最近一直舔地板，还偶尔发出低沉的呜呜声，是怎么回事？"></textarea>
            <button class="pv-ai-send" :class="{'active': behaviorText.trim()}" @click="analyzeBehavior">
                立即分析 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
            </button>
        </div>
      </div>

      <!-- 智能商城推荐 (深度联动) -->
      <div v-if="petStore.activePet" class="pv-card shop-card">
        <div class="pv-card-header">
          <div class="pv-card-title flex items-center">
             <span class="mr-2">🛍️</span> {{ petStore.activePet.name }} 的专属好物
          </div>
        </div>
        <div class="text-sm text-slate-500 mb-3">基于 {{ petStore.activePet.age ? petStore.activePet.age + '岁' : '' }}{{ petStore.activePet.breed || speciesLabel(petStore.activePet.species) }} 的健康状况智能严选。</div>
        
        <div class="pv-shop-grid">
          <div class="pv-shop-item" @click="goShop(petStore.activePet.species === 'cat' ? '定制营养猫粮' : '护关节狗粮')">
            <div class="pv-shop-icon bg-amber-50 text-amber-600">🥩</div>
            <div class="pv-shop-name">专属主粮</div>
          </div>
          <div class="pv-shop-item" @click="goShop('内外同驱驱虫药')">
            <div class="pv-shop-icon bg-blue-50 text-blue-600">💊</div>
            <div class="pv-shop-name">定期驱虫</div>
          </div>
          <div class="pv-shop-item" @click="goShop(petStore.activePet.species === 'cat' ? '益生菌/化毛膏' : '关节宝/鱼油')">
            <div class="pv-shop-icon bg-emerald-50 text-emerald-600">🧪</div>
            <div class="pv-shop-name">保健营养</div>
          </div>
          <div class="pv-shop-item" @click="goShop('解闷互动玩具')">
            <div class="pv-shop-icon bg-purple-50 text-purple-600">🎾</div>
            <div class="pv-shop-name">解闷玩具</div>
          </div>
        </div>
      </div>

      <!-- 今日待办 -->
      <div v-if="petStore.activePet" class="pv-card">
        <div class="pv-card-header">
          <div class="pv-card-title flex items-center">
            <span class="mr-2">📋</span> 日常护理待办
          </div>
          <button class="text-sm font-medium text-blue-600 hover:text-blue-700" @click="showAddReminder = true">+ 添加</button>
        </div>
        <div v-if="petStore.todayReminders.length === 0" class="text-center py-6 text-slate-400 text-sm">
            您的毛孩子今天暂无待办事项~
        </div>
        <div v-for="rem in petStore.todayReminders" :key="rem.id" class="pv-rem-item" :class="{ 'done': rem.done }">
          <div class="pv-rem-check" @click="petStore.toggleReminder(rem.id)">
            <svg v-if="rem.done" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
            <div v-else class="pv-rem-circle"></div>
          </div>
          <div class="pv-rem-content">
            <div class="pv-rem-time">{{ rem.time }}</div>
            <div class="pv-rem-title">{{ rem.title }}</div>
          </div>
          <button class="pv-rem-del" @click="petStore.removeReminder(rem.id)">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zm2.46-7.12l1.41-1.41L12 12.59l2.12-2.12 1.41 1.41L13.41 14l2.12 2.12-1.41 1.41L12 15.41l-2.12 2.12-1.41-1.41L10.59 14l-2.13-2.12zM15.5 4l-1-1h-5l-1 1H5v2h14V4z"/></svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 添加/编辑宠物 Modal (完美滚动版) -->
    <div v-if="showAddForm" class="pv-modal-overlay" @click.self="showAddForm = false">
      <div class="pv-modal">
        <div class="pv-modal-header">
          <h3 class="font-bold text-lg text-slate-800">{{ editingPet ? '编辑宠物档案' : '建立宠物档案' }}</h3>
          <button class="pv-modal-close" @click="showAddForm = false">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          </button>
        </div>
        <div class="pv-modal-body">
          <div class="pv-form-group">
            <label>名字 *</label>
            <input v-model="form.name" class="pv-input" placeholder="给毛孩子取个名字">
          </div>
          <div class="pv-form-group">
            <label>物种</label>
            <div class="pv-segment-ctrl">
              <div class="pv-segment" :class="{ active: form.species === 'cat' }" @click="form.species = 'cat'">🐱 猫咪</div>
              <div class="pv-segment" :class="{ active: form.species === 'dog' }" @click="form.species = 'dog'">🐶 狗狗</div>
              <div class="pv-segment" :class="{ active: form.species === 'other' }" @click="form.species = 'other'">🐾 其他</div>
            </div>
          </div>
          <div class="flex gap-4">
            <div class="pv-form-group flex-1">
              <label>品种</label>
              <select v-model="form.breed" class="pv-input">
                <option value="" disabled>请选择品种</option>
                <option v-for="b in currentBreeds" :key="b" :value="b">{{ b }}</option>
              </select>
            </div>
            <div class="pv-form-group flex-1">
              <label>年龄 (岁)</label>
              <input v-model="form.age" type="number" class="pv-input" placeholder="0.5">
            </div>
          </div>
          <div class="flex gap-4">
            <div class="pv-form-group flex-1">
              <label>体重 (kg)</label>
              <input v-model="form.weight" type="number" step="0.1" class="pv-input" placeholder="kg">
            </div>
            <div class="pv-form-group flex-1">
              <label>性别</label>
              <div class="pv-gender-selector">
                <div 
                  class="pv-gender-btn male" 
                  :class="{ active: form.gender === 'male' }" 
                  @click="form.gender = 'male'"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="gender-icon"><circle cx="10" cy="14" r="5"></circle><path d="M14 9l5-5"></path><path d="M14 4h5v5"></path></svg>
                </div>
                <div 
                  class="pv-gender-btn female" 
                  :class="{ active: form.gender === 'female' }" 
                  @click="form.gender = 'female'"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="gender-icon"><circle cx="12" cy="9" r="5"></circle><path d="M12 14v7"></path><path d="M9 18h6"></path></svg>
                </div>
              </div>
            </div>
          </div>
          <div class="pv-form-group">
            <label>健康状况</label>
            <div class="pv-toggle-box" @click="form.vaccinated = !form.vaccinated">
              <div class="pv-toggle-dot" :class="{ active: form.vaccinated }"></div>
              <span class="ml-2 font-medium">{{ form.vaccinated ? '✅ 疫苗接种已完成' : '❌ 尚未接种全部疫苗' }}</span>
            </div>
          </div>
          <div class="pv-form-group pb-4">
            <label>下次驱虫日期</label>
            <input v-model="form.nextDeworming" type="date" class="pv-input">
          </div>
        </div>
        <div class="pv-modal-footer">
          <button v-if="editingPet" class="pv-btn-danger" @click="petStore.removePet(editingPet); showAddForm = false">删除</button>
          <div class="flex-1"></div>
          <button class="pv-btn-cancel" @click="showAddForm = false">取消</button>
          <button class="pv-btn-primary" @click="submitPet">{{ editingPet ? '保存档案' : '确认添加' }}</button>
        </div>
      </div>
    </div>

    <!-- 添加提醒 Modal -->
    <div v-if="showAddReminder" class="pv-modal-overlay" @click.self="showAddReminder = false">
      <div class="pv-modal">
        <div class="pv-modal-header">
          <h3 class="font-bold text-lg text-slate-800">添加日常护理待办</h3>
          <button class="pv-modal-close" @click="showAddReminder = false">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          </button>
        </div>
        <div class="pv-modal-body pb-4">
          <div class="pv-form-group">
            <label>提醒内容</label>
            <input v-model="reminderForm.title" class="pv-input" placeholder="如：喂食、梳毛、测体重">
          </div>
          <div class="pv-form-group">
            <label>时间</label>
            <input v-model="reminderForm.time" type="time" class="pv-input">
          </div>
        </div>
        <div class="pv-modal-footer">
          <div class="flex-1"></div>
          <button class="pv-btn-cancel" @click="showAddReminder = false">取消</button>
          <button class="pv-btn-primary" @click="submitReminder">确认添加</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 工具类 */
.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.justify-between { justify-content: space-between; }
.flex-between { display: flex; justify-content: space-between; align-items: center; }
.justify-center { justify-content: center; }
.gap-4 { gap: 16px; }
.flex-1 { flex: 1; }
.w-full { width: 100%; }
.mt-2 { margin-top: 8px; }
.mt-4 { margin-top: 16px; }
.mb-3 { margin-bottom: 12px; }
.pb-4 { padding-bottom: 16px; }
.mr-2 { margin-right: 8px; }
.ml-2 { margin-left: 8px; }
.ml-3 { margin-left: 12px; }
.ml-14 { margin-left: 56px; }
.text-center { text-align: center; }
.py-6 { padding-top: 24px; padding-bottom: 24px; }
.px-2 { padding-left: 8px; padding-right: 8px; }
.py-0\.5 { padding-top: 2px; padding-bottom: 2px; }
.rounded { border-radius: 4px; }
.rounded-full { border-radius: 9999px; }
.font-bold { font-weight: 700; }
.font-medium { font-weight: 500; }
.text-xs { font-size: 12px; }
.text-sm { font-size: 14px; }
.text-lg { font-size: 18px; }
.text-4xl { font-size: 36px; }
.leading-relaxed { line-height: 1.6; }
.relative { position: relative; }
.z-10 { z-index: 10; }
.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }

/* 颜色 */
.text-slate-400 { color: #94a3b8; }
.text-slate-500 { color: #64748b; }
.text-slate-700 { color: #334155; }
.text-slate-800 { color: #1e293b; }
.text-blue-600 { color: #2563eb; }
.hover\:text-blue-700:hover { color: #1d4ed8; }
.text-indigo-500 { color: #6366f1; }
.bg-indigo-50 { background-color: #eef2ff; }
.bg-amber-50 { background-color: #fffbeb; }
.text-amber-600 { color: #d97706; }
.bg-blue-50 { background-color: #eff6ff; }
.text-blue-600 { color: #2563eb; }
.bg-emerald-50 { background-color: #ecfdf5; }
.text-emerald-600 { color: #059669; }
.bg-purple-50 { background-color: #faf5ff; }
.text-purple-600 { color: #9333ea; }

/* 主容器 */
.pv-container {
    height: 100%;
    display: flex;
    flex-direction: column;
    background-color: #f8fafc;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    overflow: hidden;
}

/* 头部 */
.pv-header {
    background-color: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid #f1f5f9;
    padding: 10px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 56px;
    z-index: 50;
    flex-shrink: 0;
}

.pv-header-back {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: #334155;
    border-radius: 50%;
    margin-left: -8px;
    transition: background-color 0.2s;
}

.pv-header-back:hover { background-color: #f1f5f9; }
.pv-header-back svg { width: 24px; height: 24px; }
.pv-header-title { font-weight: 700; color: #1e293b; font-size: 17px; }
.pv-header-right { width: 36px; display: flex; justify-content: flex-end; }

.pv-add-mini-btn {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background-color: #f1f5f9;
    color: #3b82f6;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    cursor: pointer;
    transition: all 0.2s;
}
.pv-add-mini-btn:hover { background-color: #e2e8f0; }
.pv-add-mini-btn svg { width: 20px; height: 20px; }

/* 内容区 */
.pv-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    padding-bottom: 80px;
}

/* 标签页 */
.pv-tabs-wrapper {
    margin-bottom: 16px;
    overflow-x: auto;
}
.pv-tabs {
    display: flex;
    gap: 12px;
}
.pv-tab {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    background-color: #ffffff;
    border-radius: 9999px;
    border: 1px solid #e2e8f0;
    cursor: pointer;
    transition: all 0.2s;
    white-space: nowrap;
}
.pv-tab.active {
    background-color: #0f172a;
    color: #ffffff;
    border-color: #0f172a;
}
.pv-tab-emoji { margin-right: 6px; font-size: 16px; }
.pv-tab-name { font-size: 14px; font-weight: 500; }

/* 卡片 */
.pv-card {
    background-color: #ffffff;
    border-radius: 20px;
    padding: 20px;
    margin-bottom: 16px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.02);
    border: 1px solid #f8fafc;
    position: relative;
    overflow: hidden;
}

.pv-card-bg-gradient {
    position: absolute;
    top: 0; left: 0; right: 0; height: 80px;
    background: linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%);
    opacity: 0.5;
}

.pv-profile-top {
    display: flex;
    align-items: center;
    margin-bottom: 20px;
}

.pv-avatar-box {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background-color: #ffffff;
    border: 4px solid #ffffff;
    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 16px;
    flex-shrink: 0;
}

.pv-info-box {
    flex: 1;
}

.pv-name {
    font-size: 20px;
    font-weight: 800;
    color: #1e293b;
    margin-bottom: 6px;
}

.pv-edit-btn {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background-color: #f1f5f9;
    color: #64748b;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
}
.pv-edit-btn:hover { background-color: #e2e8f0; color: #334155; }
.pv-edit-btn svg { width: 14px; height: 14px; }

.pv-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.pv-tag {
    font-size: 11px;
    font-weight: 500;
    color: #475569;
    background-color: #f1f5f9;
    padding: 2px 8px;
    border-radius: 9999px;
}

.pv-stats-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
}

.pv-stat-box {
    background-color: #f8fafc;
    border-radius: 12px;
    padding: 12px;
    display: flex;
    align-items: center;
}

.pv-stat-icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 10px;
}
.pv-stat-icon svg { width: 18px; height: 18px; }

.pv-stat-label { font-size: 11px; color: #64748b; margin-bottom: 2px; }
.pv-stat-val { font-size: 14px; font-weight: 700; }

/* 卡片标题 */
.pv-card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
}
.pv-card-title {
    font-size: 16px;
    font-weight: 700;
    color: #1e293b;
}

/* AI 行为卡片 */
.ai-card {
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
    border: 1px solid #e2e8f0;
}
.pv-ai-input-box {
    position: relative;
    margin-top: 12px;
}
.pv-ai-textarea {
    width: 100%;
    box-sizing: border-box;
    background-color: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    padding: 12px;
    font-size: 14px;
    color: #334155;
    resize: none;
    min-height: 80px;
    outline: none;
    transition: all 0.2s;
    box-shadow: inset 0 1px 2px rgba(0,0,0,0.02);
}
.pv-ai-textarea:focus { border-color: #6366f1; box-shadow: inset 0 1px 2px rgba(0,0,0,0.02), 0 0 0 2px rgba(99,102,241,0.1); }
.pv-ai-send {
    position: absolute;
    bottom: 12px;
    right: 12px;
    background-color: #f1f5f9;
    color: #94a3b8;
    border: none;
    padding: 6px 12px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 4px;
    transition: all 0.2s;
    pointer-events: none;
}
.pv-ai-send svg { width: 14px; height: 14px; }
.pv-ai-send.active {
    background-color: #6366f1;
    color: #ffffff;
    pointer-events: auto;
    cursor: pointer;
    box-shadow: 0 2px 4px rgba(99,102,241,0.2);
}
.pv-ai-send.active:hover { background-color: #4f46e5; transform: translateY(-1px); }

/* 商城网格 */
.pv-shop-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-top: 12px;
}
.pv-shop-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    transition: transform 0.2s;
}
.pv-shop-item:hover { transform: translateY(-2px); }
.pv-shop-icon {
    width: 48px;
    height: 48px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    margin-bottom: 8px;
}
.pv-shop-name {
    font-size: 12px;
    font-weight: 500;
    color: #475569;
}

/* 待办列表 */
.pv-rem-item {
    display: flex;
    align-items: center;
    padding: 12px 0;
    border-bottom: 1px solid #f1f5f9;
}
.pv-rem-item:last-child { border-bottom: none; padding-bottom: 0; }
.pv-rem-check {
    width: 24px;
    height: 24px;
    margin-right: 12px;
    cursor: pointer;
    color: #10b981;
    flex-shrink: 0;
}
.pv-rem-circle {
    width: 20px;
    height: 20px;
    border: 2px solid #cbd5e1;
    border-radius: 50%;
    margin: 2px;
    transition: all 0.2s;
}
.pv-rem-check:hover .pv-rem-circle { border-color: #10b981; }
.pv-rem-content { flex: 1; }
.pv-rem-title { font-size: 14px; font-weight: 500; color: #1e293b; transition: all 0.2s; }
.pv-rem-time { font-size: 11px; color: #64748b; margin-bottom: 2px; }
.pv-rem-item.done .pv-rem-title { color: #94a3b8; text-decoration: line-through; }
.pv-rem-del {
    color: #cbd5e1;
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
}
.pv-rem-del:hover { color: #f43f5e; }
.pv-rem-del svg { width: 20px; height: 20px; }

/* 模态框 (绝对完美滚动版) */
.pv-modal-overlay {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background-color: rgba(15, 23, 42, 0.6);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
}

.pv-modal {
    background-color: #ffffff;
    border-radius: 24px;
    width: 100%;
    max-width: 400px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.pv-modal-header {
    padding: 20px 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #f1f5f9;
    flex-shrink: 0;
}

.pv-modal-close {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background-color: #f1f5f9;
    color: #64748b;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    cursor: pointer;
    transition: all 0.2s;
}
.pv-modal-close:hover { background-color: #e2e8f0; color: #1e293b; }
.pv-modal-close svg { width: 18px; height: 18px; }

.pv-modal-body {
    padding: 20px 24px;
    overflow-y: auto;
    flex: 1;
}

.pv-modal-footer {
    padding: 16px 24px;
    border-top: 1px solid #f1f5f9;
    display: flex;
    gap: 12px;
    flex-shrink: 0;
    background-color: #f8fafc;
    border-bottom-left-radius: 24px;
    border-bottom-right-radius: 24px;
}

/* 表单元素 */
.pv-form-group {
    margin-bottom: 16px;
}
.pv-form-group label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: #475569;
    margin-bottom: 8px;
}
.pv-input {
    width: 100%;
    box-sizing: border-box;
    height: 44px;
    background-color: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 0 16px;
    font-size: 14px;
    color: #1e293b;
    outline: none;
    transition: all 0.2s;
}
.pv-input:focus { border-color: #3b82f6; background-color: #ffffff; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }

.pv-segment-ctrl {
    display: flex;
    background-color: #f1f5f9;
    border-radius: 12px;
    padding: 4px;
    gap: 4px;
}
.pv-segment {
    flex: 1;
    text-align: center;
    padding: 8px 0;
    font-size: 13px;
    font-weight: 500;
    color: #64748b;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s;
}
.pv-segment.active {
    background-color: #ffffff;
    color: #1e293b;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}

.pv-gender-selector {
    display: flex;
    gap: 12px;
}
.pv-gender-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 48px;
    border-radius: 14px;
    border: 1.5px solid #f1f5f9;
    background-color: #ffffff;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.pv-gender-btn.male {
    color: #60a5fa;
}
.pv-gender-btn.female {
    color: #fb7185;
}
.gender-icon {
    width: 22px;
    height: 22px;
}
.pv-gender-btn.male.active {
    background-color: #eff6ff;
    border-color: #3b82f6;
    color: #2563eb;
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.12);
}
.pv-gender-btn.female.active {
    background-color: #fff1f2;
    border-color: #f43f5e;
    color: #e11d48;
    box-shadow: 0 4px 12px rgba(244, 63, 94, 0.12);
}
.pv-gender-btn:hover:not(.active) {
    background-color: #f8fafc;
    border-color: #e2e8f0;
}

.pv-toggle-box {
    display: flex;
    align-items: center;
    background-color: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 12px 16px;
    cursor: pointer;
    font-size: 14px;
    color: #334155;
}
.pv-toggle-dot {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid #cbd5e1;
    transition: all 0.2s;
}
.pv-toggle-dot.active {
    border-color: #10b981;
    background-color: #10b981;
    box-shadow: inset 0 0 0 4px #ffffff;
}

/* 按钮 */
.pv-btn-primary {
    padding: 0 24px;
    height: 44px;
    background-color: #0f172a;
    color: #ffffff;
    font-weight: 600;
    font-size: 14px;
    border-radius: 12px;
    border: none;
    cursor: pointer;
    transition: all 0.2s;
}
.pv-btn-primary:hover { background-color: #1e293b; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); transform: translateY(-1px); }
.pv-btn-primary:active { transform: translateY(0); }

.pv-btn-cancel {
    padding: 0 20px;
    height: 44px;
    background-color: #ffffff;
    color: #475569;
    font-weight: 500;
    font-size: 14px;
    border-radius: 12px;
    border: 1px solid #cbd5e1;
    cursor: pointer;
    transition: all 0.2s;
}
.pv-btn-cancel:hover { background-color: #f8fafc; color: #1e293b; }

.pv-btn-danger {
    padding: 0 16px;
    height: 44px;
    background-color: #fff1f2;
    color: #e11d48;
    font-weight: 500;
    font-size: 14px;
    border-radius: 12px;
    border: none;
    cursor: pointer;
}
.pv-btn-danger:hover { background-color: #ffe4e6; }

/* 空状态 */
.pv-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    text-align: center;
}
.pv-empty-icon {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background-color: #e0f2fe;
    color: #0ea5e9;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 20px;
}
.pv-empty-icon svg { width: 40px; height: 40px; }
.pv-empty-title { font-size: 18px; font-weight: 700; color: #1e293b; margin-bottom: 8px; }
.pv-empty-desc { font-size: 14px; color: #64748b; line-height: 1.5; max-width: 280px; }
.pv-primary-btn {
    padding: 0 24px;
    height: 48px;
    background-color: #0f172a;
    color: #ffffff;
    font-weight: 600;
    font-size: 15px;
    border-radius: 14px;
    border: none;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
}
.pv-primary-btn:hover { background-color: #1e293b; transform: translateY(-1px); }

</style>
