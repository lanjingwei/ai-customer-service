<script setup>
import { defineProps, defineEmits, ref, watch } from 'vue'

const props = defineProps({
  visible: Boolean,
  goods: Object
})

const emit = defineEmits(['update:visible', 'confirm'])

const selectedSku = ref({ color: '', size: '' })
const quantity = ref(1)

watch(() => props.visible, (newVal) => {
  if (newVal && props.goods) {
    selectedSku.value = {
      color: props.goods.skuOptions?.color?.[0] || '',
      size: props.goods.skuOptions?.size?.[0] || ''
    }
    quantity.value = 1
  }
})

const close = () => {
  emit('update:visible', false)
}

const selectSku = (type, value) => {
  selectedSku.value[type] = value
}

const changeQuantity = (delta) => {
  const newQ = quantity.value + delta
  if (newQ >= 1 && newQ <= 99) {
    quantity.value = newQ
  }
}

const confirm = () => {
  emit('confirm', {
    goods: props.goods,
    sku: selectedSku.value,
    quantity: quantity.value
  })
  close()
}
</script>

<template>
  <div v-if="visible && goods" class="sku-modal-overlay fixed inset-0 z-[100] bg-black/50 flex flex-col justify-end" @click.self="close">
    <div class="sku-modal bg-white rounded-t-2xl p-4 w-full max-w-[430px] mx-auto pb-8">
      <div class="sku-modal-header flex gap-4 border-b border-slate-100 pb-4 mb-4 relative">
        <img :src="goods.image" class="w-24 h-24 rounded-lg object-cover bg-slate-100" :alt="goods.name">
        <div class="flex-1 pt-2">
          <div class="text-xl font-bold text-red-500">¥{{ goods.price }}</div>
          <div class="text-sm text-slate-500 mt-1">库存充足</div>
          <div class="text-xs text-slate-400 mt-1">
            已选: {{ selectedSku.color }} {{ selectedSku.size }}
          </div>
        </div>
        <div class="absolute top-0 right-0 p-2 cursor-pointer text-slate-400 hover:text-slate-600" @click="close">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </div>
      </div>
      
      <!-- 颜色选项 -->
      <div v-if="goods.skuOptions?.color" class="mb-4">
        <div class="text-sm font-semibold mb-2">颜色</div>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="color in goods.skuOptions.color"
            :key="color"
            class="px-4 py-1.5 rounded-full text-sm cursor-pointer border"
            :class="selectedSku.color === color ? 'bg-red-50 border-red-500 text-red-500' : 'bg-slate-50 border-transparent text-slate-700'"
            @click="selectSku('color', color)"
          >{{ color }}</span>
        </div>
      </div>
      
      <!-- 尺码选项 -->
      <div v-if="goods.skuOptions?.size" class="mb-4">
        <div class="text-sm font-semibold mb-2">尺码</div>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="size in goods.skuOptions.size"
            :key="size"
            class="px-4 py-1.5 rounded-full text-sm cursor-pointer border"
            :class="selectedSku.size === size ? 'bg-red-50 border-red-500 text-red-500' : 'bg-slate-50 border-transparent text-slate-700'"
            @click="selectSku('size', size)"
          >{{ size }}</span>
        </div>
      </div>
      
      <!-- 数量 -->
      <div class="flex justify-between items-center mb-6">
        <div class="text-sm font-semibold">数量</div>
        <div class="flex items-center bg-slate-100 rounded-lg">
          <button class="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-200 rounded-l-lg" @click="changeQuantity(-1)" :disabled="quantity <= 1">−</button>
          <span class="w-10 text-center text-sm">{{ quantity }}</span>
          <button class="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-200 rounded-r-lg" @click="changeQuantity(1)" :disabled="quantity >= 99">+</button>
        </div>
      </div>
      
      <button class="w-full bg-gradient-to-r from-red-500 to-red-600 text-white font-bold py-3 rounded-full shadow-lg active:scale-[0.98] transition-transform" @click="confirm">
        加入购物车
      </button>
    </div>
  </div>
</template>
