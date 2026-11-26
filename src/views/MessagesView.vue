<template>
  <div class="messages-page">
    <div class="messages-layout">
      <!-- Left Pane: Conversation List -->
      <aside class="conversation-list" :class="{ 'hidden-mobile': activeConversation }">
        <div class="list-header">
          <h2>Messages</h2>
          <button @click="showNewChatModal = true" class="icon-btn new-chat-btn" title="New Message">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
        </div>
        
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-icon"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input v-model="searchQuery" type="text" placeholder="Search messages..." />
        </div>

        <div class="conversations-scroll">
          <div v-if="isLoading" class="loading-skeleton">
            <div class="skeleton-item"></div>
            <div class="skeleton-item"></div>
          </div>
          <div v-else-if="conversations.length === 0" class="empty-list">
            <p>No messages yet.</p>
            <button @click="showNewChatModal = true" class="start-chat-btn">Start a conversation</button>
          </div>
          <div 
            v-for="conv in filteredConversations" 
            :key="conv.userId" 
            class="conversation-item" 
            :class="{ active: activeConversation?.userId === conv.userId }" 
            @click="selectConversation(conv)"
          >
            <img :src="conv.avatar || 'https://ui-avatars.com/api/?name=' + (conv.name || 'User') + '&background=B7E4A0&color=163D2A'" class="conv-avatar" />
            <div class="conv-details">
              <div class="conv-top">
                <span class="conv-name">{{ conv.name }}</span>
                <span class="conv-time">{{ formatTime(conv.lastMessageTime) }}</span>
              </div>
              <div class="conv-bottom">
                <span class="conv-preview">{{ conv.lastMessage.startsWith('http') ? '📷 Photo' : conv.lastMessage }}</span>
                <span v-if="conv.unreadCount > 0" class="unread-badge">{{ conv.unreadCount }}</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- Right Pane: Active Chat -->
      <main class="chat-window" :class="{ 'hidden-mobile': !activeConversation }">
        <div v-if="!activeConversation" class="no-chat-selected">
          <div class="no-chat-icon">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </div>
          <h3>Select a conversation</h3>
          <p>Choose a farmer or expert from the list to start chatting.</p>
        </div>

        <template v-else>
          <header class="chat-header">
            <button @click="activeConversation = null" class="mobile-back-btn">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <img :src="activeConversation.avatar || 'https://ui-avatars.com/api/?name=' + (activeConversation.name || 'User') + '&background=B7E4A0&color=163D2A'" class="chat-avatar" />
            <div class="chat-user-info">
              <span class="chat-name">{{ activeConversation.name }}</span>
              <span class="chat-status">Active now</span>
            </div>
          </header>

          <div class="messages-area" ref="messagesArea">
            <div v-if="messagesLoading" class="loading-messages">Loading messages...</div>
            
            <div 
              v-for="msg in activeMessages" 
              :key="msg.id" 
              class="message-wrapper" 
              :class="{ 'is-sender-wrapper': msg.sender_id === user?.id }"
            >
              <!-- Message Bubble -->
              <div class="message-bubble" :class="{ 'is-sender': msg.sender_id === user?.id }">
                <img v-if="msg.image_url" :src="msg.image_url" class="message-image" />
                
                <!-- Edit Mode -->
                <div v-if="editingMessageId === msg.id" class="edit-mode">
                  <input v-model="editText" @keyup.enter="saveEdit(msg.id)" class="edit-input" />
                  <div class="edit-actions">
                    <button @click="saveEdit(msg.id)" class="btn-save">Save</button>
                    <button @click="editingMessageId = null" class="btn-cancel">Cancel</button>
                  </div>
                </div>

                <!-- Normal Mode -->
                <p v-else-if="msg.content">{{ msg.content }}</p>
                <span class="msg-time">{{ formatTime(msg.created_at) }}</span>

                <!-- Action Menu (Hover) -->
                <div class="msg-actions" v-if="editingMessageId !== msg.id">
                  <button @click="copyMessage(msg.content)" title="Copy">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </button>
                  <button @click="forwardMessage(msg)" title="Forward">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 17 20 12 15 7"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/></svg>
                  </button>
                  <button v-if="msg.sender_id === user?.id && !msg.image_url" @click="startEdit(msg)" title="Edit">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button v-if="msg.sender_id === user?.id" @click="deleteMessage(msg.id)" title="Delete" class="danger">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </div>
            </div>
            
            <div v-if="activeMessages.length === 0" class="empty-chat">
              <p>No messages yet. Say hello! 👋</p>
            </div>
          </div>

          <div v-if="imagePreview" class="image-preview-bar">
            <img :src="imagePreview" alt="Preview" />
            <button @click="clearImage" class="remove-preview">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <footer class="chat-input-area">
            <label class="attach-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
              <input type="file" accept="image/*" @change="handleImageSelect" hidden />
            </label>
            <input 
              v-model="newMessage" 
              type="text" 
              placeholder="Type a message..." 
              @keyup.enter="sendMessage"
              class="message-input"
              :disabled="isUploading"
            />
            <button @click="sendMessage" class="send-btn" :disabled="(!newMessage.trim() && !selectedImage) || isUploading">
              <span v-if="isUploading" class="spinner-small"></span>
              <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </footer>
        </template>
      </main>
    </div>

    <!-- NEW CHAT MODAL -->
    <div v-if="showNewChatModal" class="modal-overlay" @click.self="showNewChatModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3>New Message</h3>
          <button @click="showNewChatModal = false" class="close-modal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <p class="modal-subtitle">Select a user to start chatting with:</p>
          <div v-if="availableUsers.length === 0" class="empty-modal">No other users found.</div>
          <div v-for="u in availableUsers" :key="u.id" class="user-select-item" @click="startChatWith(u)">
            <img :src="u.avatar_url || 'https://ui-avatars.com/api/?name=' + (u.full_name || 'User') + '&background=B7E4A0&color=163D2A'" class="user-select-avatar" />
            <div class="user-select-info">
              <span class="user-select-name">{{ u.full_name }}</span>
              <span class="user-select-role">{{ u.role || 'Farmer' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { supabase } from '../lib/supabase'
import { useAuth } from '../composables/useAuth'

const { user } = useAuth()

const allMessages = ref([])
const profilesMap = ref({})
const searchQuery = ref('')
const activeConversation = ref(null)
const isLoading = ref(true)
const messagesLoading = ref(false)
const messagesArea = ref(null)
const newMessage = ref('')
const selectedImage = ref(null)
const imagePreview = ref(null)
const isUploading = ref(false)
const showNewChatModal = ref(false)
const availableUsers = ref([])

const editingMessageId = ref(null)
const editText = ref('')

let realtimeChannel = null

const conversations = computed(() => {
  const convMap = new Map()
  allMessages.value.forEach(msg => {
    const otherUserId = msg.sender_id === user.value?.id ? msg.receiver_id : msg.sender_id
    const otherProfile = profilesMap.value[otherUserId] || {}
    
    if (!convMap.has(otherUserId)) {
      convMap.set(otherUserId, {
        userId: otherUserId,
        name: otherProfile.full_name || 'Unknown User',
        avatar: otherProfile.avatar_url,
        lastMessage: msg.image_url ? '📷 Photo' : msg.content,
        lastMessageTime: msg.created_at,
        unreadCount: (msg.receiver_id === user.value?.id && !msg.is_read) ? 1 : 0
      })
    } else {
      const conv = convMap.get(otherUserId)
      if (new Date(msg.created_at) > new Date(conv.lastMessageTime)) {
        conv.lastMessage = msg.image_url ? '📷 Photo' : msg.content
        conv.lastMessageTime = msg.created_at
      }
      if (msg.receiver_id === user.value?.id && !msg.is_read) {
        conv.unreadCount++
      }
    }
  })
  return Array.from(convMap.values()).sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime))
})

const filteredConversations = computed(() => {
  if (!searchQuery.value) return conversations.value
  return conversations.value.filter(c => c.name.toLowerCase().includes(searchQuery.value.toLowerCase()))
})

const activeMessages = computed(() => {
  if (!activeConversation.value) return []
  return allMessages.value
    .filter(m => 
      (m.sender_id === user.value?.id && m.receiver_id === activeConversation.value.userId) ||
      (m.receiver_id === user.value?.id && m.sender_id === activeConversation.value.userId)
    )
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
})

onMounted(async () => {
  if (user.value) {
    await fetchMessages()
    await fetchAvailableUsers()
    setupRealtime()
  }
})

onUnmounted(() => {
  if (realtimeChannel) supabase.removeChannel(realtimeChannel)
})

const fetchMessages = async () => {
  if (!user.value) return
  isLoading.value = true
  
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(`sender_id.eq.${user.value.id},receiver_id.eq.${user.value.id}`)
    .order('created_at', { ascending: false })
  
  if (!error && data) {
    allMessages.value = data
    
    const otherUserIds = [...new Set(data.map(m => m.sender_id === user.value.id ? m.receiver_id : m.sender_id))]
    
    if (otherUserIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, role')
        .in('id', otherUserIds)
      
      if (profiles) {
        const map = {}
        profiles.forEach(p => { map[p.id] = p })
        profilesMap.value = map
      }
    }
  }
  isLoading.value = false
}

const fetchAvailableUsers = async () => {
  if (!user.value) return
  const { data } = await supabase.from('profiles').select('id, full_name, avatar_url, role').limit(50)
  if (data) availableUsers.value = data.filter(u => u.id !== user.value.id)
}

const setupRealtime = () => {
  if (realtimeChannel) supabase.removeChannel(realtimeChannel)

  realtimeChannel = supabase
    .channel('messages-room-' + Date.now()) 
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${user.value.id}` }, async (payload) => {
      const msg = payload.new
      if (!allMessages.value.find(m => m.id === msg.id)) {
        allMessages.value.push(msg)
        
        if (!profilesMap.value[msg.sender_id]) {
          const { data } = await supabase.from('profiles').select('id, full_name, avatar_url, role').eq('id', msg.sender_id).single()
          if (data) profilesMap.value[msg.sender_id] = data
        }
        
        if (activeConversation.value?.userId === msg.sender_id) {
          scrollToBottom()
          await supabase.from('messages').update({ is_read: true }).eq('id', msg.id)
          const m = allMessages.value.find(m => m.id === msg.id)
          if (m) m.is_read = true
        }
      }
    })
    .subscribe()
}

const selectConversation = async (conv) => {
  activeConversation.value = conv
  messagesLoading.value = true
  const unreadIds = allMessages.value.filter(m => m.sender_id === conv.userId && m.receiver_id === user.value.id && !m.is_read).map(m => m.id)
  if (unreadIds.length > 0) {
    await supabase.from('messages').update({ is_read: true }).in('id', unreadIds)
    allMessages.value.forEach(m => { if (unreadIds.includes(m.id)) m.is_read = true })
  }
  messagesLoading.value = false
  scrollToBottom()
}

const startChatWith = (u) => {
  activeConversation.value = { userId: u.id, name: u.full_name, avatar: u.avatar_url }
  showNewChatModal.value = false
  scrollToBottom()
}

const handleImageSelect = (event) => {
  const file = event.target.files[0]
  if (file) { selectedImage.value = file; imagePreview.value = URL.createObjectURL(file) }
}

const clearImage = () => { selectedImage.value = null; imagePreview.value = null }

const sendMessage = async () => {
  if ((!newMessage.value.trim() && !selectedImage.value) || !activeConversation.value) return
  
  let imageUrl = null
  if (selectedImage.value) {
    isUploading.value = true
    const fileExt = selectedImage.value.name.split('.').pop()
    const fileName = `${user.value.id}-${Date.now()}.${fileExt}`
    const { error: uploadError } = await supabase.storage.from('chat-images').upload(fileName, selectedImage.value)
    if (uploadError) { alert('Failed to upload image.'); isUploading.value = false; return }
    const { data } = supabase.storage.from('chat-images').getPublicUrl(fileName)
    imageUrl = data.publicUrl
    isUploading.value = false
  }

  const messageData = {
    sender_id: user.value.id,
    receiver_id: activeConversation.value.userId,
    content: newMessage.value.trim(),
    image_url: imageUrl,
    is_read: false
  }
  
  const { error } = await supabase.from('messages').insert(messageData)
  if (!error) {
    newMessage.value = ''
    clearImage()
    await fetchMessages()
    scrollToBottom()
  }
}

const copyMessage = (text) => {
  if (!text) return
  navigator.clipboard.writeText(text)
  alert('Message copied to clipboard!')
}

const deleteMessage = async (msgId) => {
  if (!confirm('Delete this message?')) return
  await supabase.from('messages').delete().eq('id', msgId)
  allMessages.value = allMessages.value.filter(m => m.id !== msgId)
}

const startEdit = (msg) => {
  editingMessageId.value = msg.id
  editText.value = msg.content
}

const saveEdit = async (msgId) => {
  if (!editText.value.trim()) return
  await supabase.from('messages').update({ content: editText.value.trim() }).eq('id', msgId)
  const msg = allMessages.value.find(m => m.id === msgId)
  if (msg) msg.content = editText.value.trim()
  editingMessageId.value = null
  editText.value = ''
}

const forwardMessage = async (msg) => {
  const userName = prompt("Enter the exact name of the user to forward to:")
  if (!userName) return
  
  const targetUser = availableUsers.value.find(u => u.full_name.toLowerCase().includes(userName.toLowerCase()))
  if (!targetUser) {
    alert("User not found.")
    return
  }

  await supabase.from('messages').insert({
    sender_id: user.value.id,
    receiver_id: targetUser.id,
    content: `[Forwarded]: ${msg.content}`,
    is_read: false
  })
  alert(`Message forwarded to ${targetUser.full_name}!`)
}

const scrollToBottom = async () => {
  await nextTick()
  if (messagesArea.value) messagesArea.value.scrollTop = messagesArea.value.scrollHeight
}

const formatTime = (dateString) => {
  const date = new Date(dateString)
  const diff = (new Date() - date) / 1000
  if (diff < 60) return 'Now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return date.toLocaleDateString()
}

watch(activeMessages, () => scrollToBottom())
</script>

<style scoped>
.messages-page { display: flex; flex-direction: column; height: calc(100vh - 2rem); min-height: 500px; max-width: 1200px; margin: 1rem auto; background: var(--color-white); border-radius: var(--radius-lg); border: 1px solid var(--color-border); overflow: hidden; box-shadow: var(--shadow-sm); }
.messages-layout { display: grid; grid-template-columns: 340px 1fr; width: 100%; height: 100%; min-height: 0; }
.conversation-list { border-right: 1px solid var(--color-border); display: flex; flex-direction: column; background: var(--color-white); min-height: 0; }
.list-header { padding: 1.25rem; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; }
.list-header h2 { font-size: 1.25rem; font-weight: 700; color: var(--color-text-dark); margin: 0; }
.icon-btn { background: transparent; border: none; color: var(--color-text-muted); cursor: pointer; padding: 0.5rem; border-radius: 50%; transition: background var(--transition-fast); display: flex; align-items: center; justify-content: center; }
.icon-btn:hover { background: var(--color-cream); color: var(--color-text-dark); }
.search-box { padding: 1rem 1.25rem; position: relative; }
.search-box input { width: 100%; padding: 0.6rem 1rem 0.6rem 2.5rem; border-radius: var(--radius-lg); border: 1px solid var(--color-border); background: var(--color-cream); font-size: 0.9rem; outline: none; transition: all var(--transition-fast); }
.search-box input:focus { border-color: var(--color-primary); background: var(--color-white); }
.search-icon { position: absolute; left: 2rem; top: 50%; transform: translateY(-50%); color: var(--color-text-muted); }
.conversations-scroll { flex: 1; overflow-y: auto; min-height: 0; }
.conversation-item { display: flex; align-items: center; gap: 1rem; padding: 1rem 1.25rem; cursor: pointer; transition: background var(--transition-fast); border-bottom: 1px solid var(--color-border); }
.conversation-item:hover { background: var(--color-cream); }
.conversation-item.active { background: #F0FDF4; border-left: 3px solid var(--color-primary); }
.conv-avatar { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
.conv-details { flex: 1; min-width: 0; }
.conv-top { display: flex; justify-content: space-between; margin-bottom: 0.25rem; }
.conv-name { font-weight: 600; font-size: 0.95rem; color: var(--color-text-dark); }
.conv-time { font-size: 0.75rem; color: var(--color-text-muted); }
.conv-bottom { display: flex; justify-content: space-between; align-items: center; }
.conv-preview { font-size: 0.85rem; color: var(--color-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px; }
.unread-badge { background: var(--color-primary); color: white; font-size: 0.7rem; font-weight: 700; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.chat-window { display: flex; flex-direction: column; background: #FAFAFA; min-height: 0; }
.no-chat-selected { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--color-text-muted); text-align: center; padding: 2rem; }
.no-chat-icon { margin-bottom: 1rem; opacity: 0.3; }
.no-chat-selected h3 { font-size: 1.25rem; color: var(--color-text-dark); margin-bottom: 0.5rem; }
.chat-header { padding: 1rem 1.5rem; background: var(--color-white); border-bottom: 1px solid var(--color-border); display: flex; align-items: center; gap: 1rem; flex-shrink: 0; }
.mobile-back-btn { display: none; background: none; border: none; color: var(--color-text-dark); cursor: pointer; }
.chat-avatar { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
.chat-user-info { flex: 1; display: flex; flex-direction: column; }
.chat-name { font-weight: 600; font-size: 0.95rem; color: var(--color-text-dark); }
.chat-status { font-size: 0.75rem; color: var(--color-primary); }
.messages-area { flex: 1; overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; min-height: 0; }
.message-wrapper { display: flex; width: 100%; }
.message-wrapper.is-sender-wrapper { justify-content: flex-end; }
.message-bubble { max-width: 75%; padding: 0.75rem 1rem; border-radius: 18px; font-size: 0.95rem; line-height: 1.4; position: relative; word-wrap: break-word; display: flex; flex-direction: column; gap: 0.25rem; }
.message-bubble:not(.is-sender) { background: var(--color-white); color: var(--color-text-dark); border: 1px solid var(--color-border); border-bottom-left-radius: 4px; }
.message-bubble.is-sender { background: var(--color-primary); color: white; border-bottom-right-radius: 4px; }
.message-image { max-width: 100%; border-radius: 12px; margin-bottom: 0.25rem; cursor: pointer; max-height: 300px; object-fit: cover; }
.msg-time { font-size: 0.65rem; opacity: 0.7; text-align: right; margin-top: 4px; }
.message-bubble.is-sender .msg-time { color: rgba(255,255,255,0.8); }
.msg-actions { position: absolute; top: -20px; right: 10px; background: white; border: 1px solid var(--color-border); border-radius: 8px; display: flex; padding: 2px; opacity: 0; pointer-events: none; transition: opacity 0.2s; box-shadow: var(--shadow-sm); z-index: 10; }
.message-wrapper:hover .msg-actions { opacity: 1; pointer-events: auto; }
.msg-actions button { background: none; border: none; padding: 4px; cursor: pointer; color: var(--color-text-muted); border-radius: 4px; display: flex; align-items: center; }
.msg-actions button:hover { background: var(--color-cream); color: var(--color-text-dark); }
.msg-actions button.danger:hover { background: #fee2e2; color: #dc2626; }
.edit-mode { display: flex; flex-direction: column; gap: 0.5rem; min-width: 200px; }
.edit-input { padding: 0.5rem; border-radius: 4px; border: none; outline: none; width: 100%; color: #000; }
.edit-actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
.btn-save, .btn-cancel { padding: 0.25rem 0.5rem; border-radius: 4px; border: none; cursor: pointer; font-size: 0.75rem; font-weight: 600; }
.btn-save { background: #fff; color: var(--color-primary); }
.btn-cancel { background: transparent; color: #fff; }
.image-preview-bar { padding: 0.5rem 1.5rem; background: var(--color-cream); border-top: 1px solid var(--color-border); display: flex; align-items: center; gap: 0.75rem; flex-shrink: 0; }
.image-preview-bar img { height: 60px; border-radius: 8px; object-fit: cover; border: 1px solid var(--color-border); }
.remove-preview { background: var(--color-danger); color: white; border: none; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.chat-input-area { padding: 1rem 1.5rem; background: var(--color-white); border-top: 1px solid var(--color-border); display: flex; align-items: center; gap: 0.75rem; flex-shrink: 0; }
.attach-btn { background: none; border: none; color: var(--color-text-muted); cursor: pointer; padding: 0.5rem; border-radius: 50%; display: flex; align-items: center; }
.attach-btn:hover { background: var(--color-cream); color: var(--color-primary); }
.message-input { flex: 1; padding: 0.75rem 1rem; border-radius: var(--radius-full); border: 1px solid var(--color-border); background: var(--color-cream); font-size: 0.95rem; outline: none; transition: all var(--transition-fast); }
.message-input:focus { border-color: var(--color-primary); background: var(--color-white); }
.send-btn { background: var(--color-primary); color: white; border: none; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
.send-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.spinner-small { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.loading-skeleton { padding: 1rem 1.25rem; }
.skeleton-item { height: 70px; background: var(--color-cream); border-radius: var(--radius-md); margin-bottom: 1rem; animation: pulse 1.5s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
.empty-list, .empty-chat { text-align: center; padding: 2rem; color: var(--color-text-muted); font-size: 0.9rem; }
.start-chat-btn { margin-top: 1rem; padding: 0.5rem 1rem; background: var(--color-primary); color: white; border: none; border-radius: var(--radius-md); cursor: pointer; font-weight: 600; }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal-content { background: var(--color-white); border-radius: var(--radius-lg); width: 90%; max-width: 400px; max-height: 80vh; overflow: hidden; display: flex; flex-direction: column; box-shadow: var(--shadow-lg); }
.modal-header { padding: 1.25rem; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; }
.modal-header h3 { margin: 0; font-size: 1.1rem; color: var(--color-text-dark); }
.close-modal { background: none; border: none; cursor: pointer; color: var(--color-text-muted); padding: 0.25rem; }
.close-modal:hover { color: var(--color-text-dark); }
.modal-body { padding: 1rem; overflow-y: auto; }
.modal-subtitle { font-size: 0.85rem; color: var(--color-text-muted); margin-bottom: 1rem; }
.user-select-item { display: flex; align-items: center; gap: 1rem; padding: 0.75rem; border-radius: var(--radius-md); cursor: pointer; transition: background var(--transition-fast); }
.user-select-item:hover { background: var(--color-cream); }
.user-select-avatar { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
.user-select-info { display: flex; flex-direction: column; }
.user-select-name { font-weight: 600; font-size: 0.95rem; color: var(--color-text-dark); }
.user-select-role { font-size: 0.8rem; color: var(--color-text-muted); }
.empty-modal { text-align: center; padding: 2rem; color: var(--color-text-muted); }
@media (max-width: 768px) {
  .messages-page { height: 100dvh; margin: 0; border-radius: 0; border: none; }
  .messages-layout { grid-template-columns: 1fr; }
  .conversation-list.hidden-mobile { display: none; }
  .chat-window.hidden-mobile { display: none; }
  .mobile-back-btn { display: block; }
  .message-bubble { max-width: 85%; }
}
</style>