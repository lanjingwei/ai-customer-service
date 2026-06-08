import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const usePetStore = defineStore('pet', () => {
  // 宠物列表
  const pets = ref(JSON.parse(localStorage.getItem('my_pets') || '[]'))

  // 当前选中的宠物
  const activePetId = ref(localStorage.getItem('active_pet_id') || '')
  const activePet = computed(() => pets.value.find(p => p.id === activePetId.value) || pets.value[0] || null)

  // 待办提醒
  const reminders = ref(JSON.parse(localStorage.getItem('pet_reminders') || '[]'))

  // 今日待办（自动根据日期筛选）
  const todayReminders = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return reminders.value.filter(r => {
      if (r.petId && activePet.value && r.petId !== activePet.value.id) return false
      if (r.repeat === 'daily') return true
      if (r.date === today) return true
      return false
    })
  })

  function savePets() {
    localStorage.setItem('my_pets', JSON.stringify(pets.value))
  }

  function saveReminders() {
    localStorage.setItem('pet_reminders', JSON.stringify(reminders.value))
  }

  function addPet(pet) {
    const newPet = {
      id: 'pet_' + Date.now(),
      name: pet.name || '未命名',
      species: pet.species || 'cat', // cat, dog, other
      breed: pet.breed || '',
      age: pet.age || '',
      weight: pet.weight || '',
      gender: pet.gender || 'unknown',
      avatar: pet.avatar || '',
      vaccinated: pet.vaccinated || false,
      nextDeworming: pet.nextDeworming || '',
      notes: pet.notes || '',
      createdAt: new Date().toISOString()
    }
    pets.value.push(newPet)
    if (!activePetId.value) activePetId.value = newPet.id
    savePets()
    localStorage.setItem('active_pet_id', activePetId.value)
    return newPet
  }

  function updatePet(id, updates) {
    const idx = pets.value.findIndex(p => p.id === id)
    if (idx !== -1) {
      pets.value[idx] = { ...pets.value[idx], ...updates }
      savePets()
    }
  }

  function removePet(id) {
    pets.value = pets.value.filter(p => p.id !== id)
    if (activePetId.value === id) {
      activePetId.value = pets.value[0]?.id || ''
    }
    savePets()
    localStorage.setItem('active_pet_id', activePetId.value)
  }

  function setActivePet(id) {
    activePetId.value = id
    localStorage.setItem('active_pet_id', id)
  }

  function addReminder(reminder) {
    reminders.value.push({
      id: 'rem_' + Date.now(),
      petId: reminder.petId || activePet.value?.id,
      title: reminder.title,
      time: reminder.time || '08:00',
      repeat: reminder.repeat || 'daily', // daily, once
      date: reminder.date || new Date().toISOString().split('T')[0],
      done: false,
      createdAt: new Date().toISOString()
    })
    saveReminders()
  }

  function toggleReminder(id) {
    const rem = reminders.value.find(r => r.id === id)
    if (rem) {
      rem.done = !rem.done
      saveReminders()
    }
  }

  function removeReminder(id) {
    reminders.value = reminders.value.filter(r => r.id !== id)
    saveReminders()
  }

  // 生成AI上下文字符串
  function getPetContext() {
    if (!activePet.value) return ''
    const p = activePet.value
    const speciesMap = { cat: '猫', dog: '狗', other: '宠物' }
    const genderMap = { male: '公', female: '母', unknown: '' }
    let ctx = `我的${speciesMap[p.species] || '宠物'}叫${p.name}`
    if (p.breed) ctx += `，品种${p.breed}`
    if (p.age) ctx += `，${p.age}岁`
    if (p.weight) ctx += `，体重${p.weight}kg`
    if (p.gender !== 'unknown') ctx += `，${genderMap[p.gender]}`
    if (p.vaccinated) ctx += `，已完成疫苗`
    if (p.nextDeworming) ctx += `，下次驱虫${p.nextDeworming}`
    return ctx
  }

  // 初始化默认提醒（如果是新用户）
  function initDefaults() {
    if (pets.value.length === 0 && reminders.value.length === 0) {
      // 不自动添加，让用户手动添加
    }
  }

  initDefaults()

  return {
    pets, activePetId, activePet, reminders, todayReminders,
    addPet, updatePet, removePet, setActivePet,
    addReminder, toggleReminder, removeReminder,
    getPetContext, savePets, saveReminders
  }
})
