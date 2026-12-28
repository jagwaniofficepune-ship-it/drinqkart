import React, { useEffect, useState, useRef } from 'react'
import { useChatStore } from '../../store/useChatStore'
import { checkChatSync, summarizeChatSync } from '../../store/checkChatSync'
import { chatDay } from '../../store/incomingHistory'
import IncomingHistory from './IncomingHistory'
import { supabase } from '../../lib/supabase'
import {
  ArrowLeft,
  Search,
  UserPlus,
  Send,
  Paperclip,
  Smile,
  FileText,
  Music,
  X,
  Loader2,
  Check,
  CheckCheck,
  MessageSquare,
  AlertCircle,
  Edit2,
  Image as ImageIcon
} from 'lucide-react'
import EditContactModal from './EditContactModal'
import WhatsAppContactAvatar from './WhatsAppContactAvatar'

export default function WhatsAppControlPanel() {
  const [showList, setShowList] = useState(false)
  const {
    whatsappConversations,
    selectedConversationId,
    whatsappMessages,
    chatListError,
    chatMessagesError,
    whatsappSearchQuery,
    setWhatsAppSearchQuery,
    setIsNewContactModalOpen,
    fetchWhatsAppConversations,
    selectWhatsAppConversation,
    fetchWhatsAppMessages,
    sendDirectWhatsAppMessage,
    uploadLiveChatMedia,
  } = useChatStore()

  const [inputText, setInputText] = useState('')
  const [mediaUrlInput, setMediaUrlInput] = useState('')
  const [attachedFile, setAttachedFile] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [activeEmojiCategory, setActiveEmojiCategory] = useState('smileys')
  const [isSending, setIsSending] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [contactToEdit, setContactToEdit] = useState(null)

  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const [report, setReport] = useState(null)
  const [checking, setChecking] = useState(false)
  const sync = report && !report.error
    ? summarizeChatSync(report, whatsappConversations, selectedConversationId, whatsappMessages)
    : null
  const [jump, setJump] = useState(null)
  const [showHistory, setShowHistory] = useState(false)
  const followLatest = useRef(true)

  async function checkSync() {
    setChecking(true)
    try {
      const [snapshot] = await Promise.all([
        checkChatSync(supabase, selectedConversationId),
        fetchWhatsAppConversations(),
        selectedConversationId && fetchWhatsAppMessages(selectedConversationId),
      ])
      setReport(snapshot)
    } catch (error) {
      setReport({ error: error.code || 'Network error' })
    } finally {
      setChecking(false)
    }
  }

  function openIncoming(message) {
    setWhatsAppSearchQuery('')
    setShowList(false)
    setJump(message)
    if (message.conversation_id !== selectedConversationId) selectWhatsAppConversation(message.conversation_id)
    else fetchWhatsAppMessages(message.conversation_id)
  }
  const imageInputRef = useRef(null)
  const docInputRef = useRef(null)
  const audioInputRef = useRef(null)

  const EMOJI_CATEGORIES = [
    {
      id: 'smileys',
      name: 'Smileys & Emotion',
      icon: '😊',
      emojis: [
        '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🥹', '☺️', '😊', '😇',
        '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛',
        '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳', '😏', '😒',
        '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢',
        '😭', '😮‍💨', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨',
        '😰', '😥', '😓', '🫣', '🤗', '🫡', '🤔', '🤭', '🤫', '🫠', '🤥', '😶',
        '😐', '😑', '😬', '🫨', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴'
      ]
    },
    {
      id: 'gestures',
      name: 'Gestures & Body',
      icon: '👍',
      emojis: [
        '👍', '👎', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈',
        '👉', '👆', '🖕', '👇', '☝️', '🫵', '✊', '👊', '🤛', '🤜', '👏', '🙌',
        '🫶', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦵', '🦶', '👂',
        '🦻', '👃', '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁️', '👅', '👄', '💋'
      ]
    },
    {
      id: 'business',
      name: 'Work & Business',
      icon: '💼',
      emojis: [
        '💼', '🏬', '🏪', '🏫', '🏦', '🏨', '🏢', '🏗️', '📦', '📊', '📈', '📉',
        '📄', '📃', '📑', '📜', '📋', '📅', '📆', '🗓️', '📇', '📱', '📲', '☎️',
        '📞', '📟', '📠', '🔋', '🔌', '💻', '🖥️', '🖨️', '⌨️', '💰', '💴', '💵',
        '💶', '💷', '💸', '💳', '🧾', '✉️', '📧', '📨', '📩', '🏷️', '🔖', '📌'
      ]
    },
    {
      id: 'food',
      name: 'Food & Drinks',
      icon: '🍷',
      emojis: [
        '🍷', '🍺', '🍻', '🥂', '🍾', '🍹', '🍸', '🥃', '🥤', '🧃', '🧋', '☕',
        '🍵', '🍼', '🍕', '🍔', '🍟', '🌭', '🍿', '🥓', '🥚', '🍳', '🧇', '🥞',
        '🧈', '🍞', '🥐', '🥖', '🥨', '🧀', '🥗', '🥣', '🍚', '🍜', '🍝', '🍣',
        '🍱', '🥟', '🍤', '🍙', '🍘', '🍥', '🍡', '🍢', '🍧', '🍨', '🍦', '🥧'
      ]
    },
    {
      id: 'alerts',
      name: 'Alerts & Celebration',
      icon: '🚨',
      emojis: [
        '🚨', '📢', '🔔', '🔕', '🎉', '🎊', '✨', '🔥', '💥', '💯', '⭐️', '🌟',
        '☀️', '🌈', '⚡️', '💣', '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
        '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '🎁', '🎈',
        '✅', '❌', '⚠️', '⛔️', '🛑', '⭕️', '❓', '❗', '🅰️', '🅱️', 'ℹ️', '🔝'
      ]
    }
  ]

  // 1. Initial Load & Sync on Mount / Select
  useEffect(() => {
    fetchWhatsAppConversations()
    if (selectedConversationId) {
      fetchWhatsAppMessages(selectedConversationId)
    }
  }, [fetchWhatsAppConversations, fetchWhatsAppMessages, selectedConversationId])

  // The shared Supabase client disables Realtime. Refresh only while Live Chats is visible.
  useEffect(() => {
    let busy = false
    const refresh = async () => {
      if (busy || document.hidden) return
      busy = true
      try {
        // Historical imports may leave the conversation preview and unread count unchanged.
        const id = useChatStore.getState().selectedConversationId
        await Promise.all([fetchWhatsAppConversations(), id && fetchWhatsAppMessages(id)])
      } finally {
        busy = false
      }
    }
    const timer = window.setInterval(refresh, 10000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [fetchWhatsAppConversations, fetchWhatsAppMessages])

  // Keep the reader's position when new messages arrive while browsing history.
  useEffect(() => { followLatest.current = true }, [selectedConversationId])
  useEffect(() => {
    if (messagesContainerRef.current && followLatest.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight
    }
  }, [whatsappMessages.at(-1)?.id, selectedConversationId])

  useEffect(() => {
    if (!jump || jump.conversation_id !== selectedConversationId) return
    const index = whatsappMessages.findIndex(m => m.id === jump.id)
    if (index < 0) return
    const row = messagesContainerRef.current?.querySelector(`[data-message-index="${index}"]`)
    followLatest.current = false
    row?.scrollIntoView({ block: 'center' })
    row?.animate?.([{ backgroundColor: '#fde68a' }, { backgroundColor: 'transparent' }], 1800)
    setJump(null)
  }, [jump, selectedConversationId, whatsappMessages])

  // Filter conversations by search query
  const filteredConversations = whatsappConversations.filter((c) => {
    const contactName = c.whatsapp_contacts?.name || ''
    const phone = c.whatsapp_contacts?.phone_number || c.id
    const search = whatsappSearchQuery.toLowerCase()
    return contactName.toLowerCase().includes(search) || phone.includes(search)
  })

  const activeConversation = whatsappConversations.find(
    (c) => c.id === selectedConversationId
  )
  const activeContact = activeConversation?.whatsapp_contacts

  const handleOpenContactProfile = (contactOrConv) => {
    if (!contactOrConv) return
    const contactData = contactOrConv.whatsapp_contacts || contactOrConv || {}
    const cid = contactOrConv.id || contactData.id || selectedConversationId
    const phone = contactData.phone_number || contactOrConv.phone_number || cid?.split('@')[0]
    const name = contactData.name || contactOrConv.name || phone
    const avatar = contactData.avatar_url || contactOrConv.avatar_url || null

    setContactToEdit({
      id: cid,
      phone_number: phone,
      name: name,
      avatar_url: avatar,
    })
    setIsEditModalOpen(true)
  }

  const handleSelectFile = async (e) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    const file = files[0]
    setShowAttachmentMenu(false)
    setIsUploading(true)

    const publicUrl = await uploadLiveChatMedia(file)
    setIsUploading(false)
    e.target.value = ''

    if (publicUrl) {
      setMediaUrlInput(publicUrl)
      setAttachedFile({
        name: file.name,
        size: `${(file.size / 1024).toFixed(0)} KB`,
        type: file.type?.startsWith('image/') ? 'Image' : file.type?.startsWith('audio/') ? 'Audio' : 'Document',
        url: publicUrl
      })
    }
  }

  const handleInsertEmoji = (emoji) => {
    setInputText((prev) => prev + emoji)
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!inputText.trim() && !mediaUrlInput.trim()) return

    setIsSending(true)
    await sendDirectWhatsAppMessage(inputText, mediaUrlInput || null)
    setInputText('')
    setMediaUrlInput('')
    setAttachedFile(null)
    setShowAttachmentMenu(false)
    setShowEmojiPicker(false)
    setIsSending(false)
  }

  // Format timestamps nicely (e.g. "10:42 AM", "Yesterday", "12/08/26")
  const formatMessageTime = (dateString) => {
    if (!dateString) return ''
    const d = new Date(dateString)
    if (isNaN(d.getTime())) return ''

    const now = new Date()
    const isToday = d.toDateString() === now.toDateString()

    if (isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    if (d.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    }

    return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  // Helper to check if string is automated caption
  const isHumanCaption = (content, mediaUrl) => {
    if (!content) return false
    if (content === mediaUrl) return false
    if (content.startsWith('false_') || content.startsWith('true_')) return false
    if (/\.(jpeg|jpg|png|gif|mp4|webm|pdf|doc|docx|xls|xlsx)$/i.test(content)) return false
    return true
  }

  // Smart Media Renderer (Handles Image, Video, Audio, Document PDF)
  const renderMediaElement = (msg) => {
    const url = msg.media_url || (msg.message_type === 'media' ? msg.content : null)
    if (!url) return null

    const lowerUrl = String(url).toLowerCase()

    if (/\.(mp4|webm|mov|ogg)$/i.test(lowerUrl)) {
      return (
        <div className="mb-1.5 rounded-xl overflow-hidden bg-black/10">
          <video src={url} controls className="max-w-full max-h-60 rounded-xl" />
        </div>
      )
    }

    if (/\.(mp3|wav|m4a|aac|opus)$/i.test(lowerUrl) || msg.message_type === 'audio') {
      return (
        <div className="mb-1.5 p-2 bg-emerald-50/50 rounded-xl border border-emerald-100">
          <audio src={url} controls className="w-full h-8" />
        </div>
      )
    }

    if (/\.(pdf|doc|docx|xls|xlsx|txt|csv)$/i.test(lowerUrl)) {
      const fileName = url.split('/').pop().split('?')[0] || 'Document'
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-1.5 p-2.5 bg-gray-50 hover:bg-emerald-50 rounded-xl border border-gray-200 flex items-center gap-2 text-emerald-700 transition-colors block"
        >
          <FileText className="w-5 h-5 shrink-0" />
          <span className="font-semibold truncate text-xs">{fileName}</span>
        </a>
      )
    }

    return (
      <div className="mb-1.5 rounded-xl overflow-hidden bg-gray-100">
        <img
          src={url}
          alt="WhatsApp Media"
          className="max-w-full max-h-64 object-cover rounded-xl hover:opacity-95 transition-opacity cursor-pointer"
          onClick={() => window.open(url, '_blank')}
          onError={(e) => {
            e.target.style.display = 'none'
          }}
        />
      </div>
    )
  }

  const renderConversationPreview = (lastText) => {
    if (!lastText) return <span className="italic text-gray-400">No messages</span>
    if (isHumanCaption(lastText, null)) {
      return <span>{lastText}</span>
    }
    return <span className="italic text-emerald-600 font-medium">[Media Attachment]</span>
  }

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-gray-100 flex flex-col md:flex-row h-full min-h-0 overflow-hidden">
      {/* ======================================================== */}
      {/* LEFT SIDEBAR: CONVERSATIONS LIST                          */}
      {/* ======================================================== */}
      <div className={`w-full md:w-1/3 md:min-w-[250px] border-r border-slate-200 flex-col h-full bg-white shrink-0 min-h-0 overflow-hidden ${selectedConversationId && !showList ? "hidden md:flex" : "flex"}`}>
        {/* Sidebar Header - Fixed Position */}
        <div className="sticky top-0 z-10 shrink-0 px-3 pt-2 pb-1 flex items-center justify-between gap-1 bg-slate-50">
          <h2 className="wa-list-title text-slate-800">
            <span>💬</span> WhatsApp Live Chats
          </h2>

          <button
            onClick={() => setIsNewContactModalOpen(true)}
            className="flex items-center gap-1 p-1.5 text-emerald-700 hover:bg-emerald-100 text-xs font-bold rounded-lg transition-all cursor-pointer"
            title="Start new WhatsApp Chat"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>New chat</span>
          </button>
        </div>

        {/* Search Bar - Fixed Position */}
        <div className="shrink-0 px-3 pb-3 border-b border-slate-100 bg-slate-50">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search chat or phone..."
              value={whatsappSearchQuery}
              onChange={(e) => setWhatsAppSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium outline-none focus:border-emerald-500 transition-colors shadow-2xs"
            />
          </div>
        </div>

        <div className="shrink-0 border-b bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
          <div className="flex justify-between items-center">
            <button type="button" disabled={checking} onClick={checkSync} className="font-semibold text-emerald-800">
              {checking ? 'Checking…' : 'Check sync'}
            </button>
            <button type="button" onClick={() => { setShowHistory(!showHistory); setReport(null) }}
              className="font-semibold text-emerald-800">{showHistory ? 'Chats' : '15-day history'}</button>
            {report && <button type="button" onClick={() => setReport(null)}>Dismiss</button>}
          </div>
          {report && <div role="status" className="mt-1 space-y-1">
            {report.error ? <p>Message query failed ({report.error}).</p> : <>
              <p>Incoming visible to your account: {report.count}</p>
              {report.latest ? <>
                <p>Latest incoming: {new Date(report.latest.timestamp).toLocaleString('en-IN')}</p>
                <p>Latest chat in sidebar: {sync.linked ? 'Yes' : 'No'}</p>
                {sync.linked && <button type="button" className="underline text-emerald-800" onClick={() => openIncoming(report.latest)}>View latest incoming</button>}
              </> : <p>No incoming rows visible. Check the account’s database access.</p>}
              {sync.loaded !== null && <>
                <p>Open chat: {sync.loaded} of {report.selectedCount} incoming loaded</p>
                {sync.latestLoaded && <button type="button" className="underline text-emerald-800" onClick={() => openIncoming(report.selectedLatest)}>Jump to last reply in this chat</button>}
              </>}
            </>}
          </div>}
        </div>

        {/* Conversations Scroll List */}
        {showHistory ? (
          <IncomingHistory selectedId={selectedConversationId} conversations={whatsappConversations}
            onOpen={openIncoming} onClose={() => setShowHistory(false)} />
        ) : <div className="flex-1 overflow-y-auto divide-y divide-gray-50 min-h-0">
          {chatListError && <p role="alert" className="p-3 text-xs text-red-700">Could not load chats. Check your connection and sign-in.</p>}
          {filteredConversations.length === 0 && !chatListError ? (
            <div className="p-6 text-center text-gray-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30 text-emerald-500" />
              <p className="text-xs font-medium">No conversations found</p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const contact = conv.whatsapp_contacts
              const displayName = contact?.name || contact?.phone_number || conv.id.split('@')[0]
              const isSelected = conv.id === selectedConversationId
              const hasUnread = conv.unread_count > 0

              return (
                <div
                  key={conv.id}
                  onClick={() => { setShowList(false); selectWhatsAppConversation(conv.id) }}
                  className={`px-3 py-3 flex items-center gap-2.5 cursor-pointer transition-colors hover:bg-slate-50 ${isSelected ? 'bg-emerald-50 hover:bg-emerald-50' : ''
                    }`}
                >
                  {/* Clickable Avatar to view profile & edit */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation()
                      handleOpenContactProfile(conv)
                    }}
                    title="Click to view profile & edit contact"
                    className="cursor-pointer hover:opacity-80 transition-all shrink-0 hover:scale-105 active:scale-95"
                  >
                    <WhatsAppContactAvatar
                      avatarUrl={contact?.avatar_url}
                      name={contact?.name || displayName}
                      phoneNumber={contact?.phone_number || conv.id}
                      size="md"
                      className="ring-2 ring-transparent hover:ring-emerald-500 transition-all"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <h4 className="text-xs font-bold text-gray-900 truncate">
                        {displayName}
                      </h4>
                      <span className="text-[10px] text-gray-400 font-medium shrink-0">
                        {formatMessageTime(conv.last_message_at)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-[11px] text-slate-500 truncate">
                        {renderConversationPreview(conv.last_message_text)}
                      </div>
                      {hasUnread && (
                        <span className="ml-2 min-w-4 px-1 h-4 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-sm">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>}
      </div>

      {/* ======================================================== */}
      {/* RIGHT MAIN VIEW: ACTIVE CHAT FEED & COMPOSER             */}
      {/* ======================================================== */}
      {selectedConversationId ? (
        <div className={`flex-1 min-w-0 flex-col h-full min-h-0 bg-[#EFEAE2] relative overflow-hidden ${showList ? "hidden md:flex" : "flex"}`}>
          {/* Chat Header - Fixed Position */}
          <div className="sticky top-0 z-20 shrink-0 px-3 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2 min-w-0">
              <button type="button" aria-label="Back to conversations" onClick={() => setShowList(true)}
                className="md:hidden shrink-0 p-2 text-slate-600">
                <ArrowLeft size={18} />
              </button>
              <div
                onClick={() => handleOpenContactProfile(activeConversation || { id: selectedConversationId, whatsapp_contacts: activeContact })}
                title="Click to view profile & edit contact"
                className="cursor-pointer hover:opacity-85 transition-all shrink-0 hover:scale-105 active:scale-95"
              >
                <WhatsAppContactAvatar
                  avatarUrl={activeContact?.avatar_url}
                  name={activeContact?.name || selectedConversationId}
                  phoneNumber={activeContact?.phone_number || selectedConversationId}
                  size="md"
                  className="ring-2 ring-transparent hover:ring-emerald-500 transition-all"
                />
              </div>
              <div className="min-w-0">
                <h3 onClick={() => handleOpenContactProfile(activeConversation || { id: selectedConversationId, whatsapp_contacts: activeContact })}
                  className="truncate text-sm font-bold text-gray-900 cursor-pointer hover:text-emerald-700 transition-colors"
                  title="Click to edit contact"
                >
                  {activeContact?.name || selectedConversationId.split('@')[0]}
                </h3>
                <p className="text-[10px] text-emerald-700 font-semibold truncate">
                  +{activeContact?.phone_number || selectedConversationId.split('@')[0]}
                </p>
              </div>
            </div>

            <div className="flex items-center">
              <button
                onClick={() => handleOpenContactProfile(activeConversation || { id: selectedConversationId, whatsapp_contacts: activeContact })}
                className="flex items-center gap-1.5 px-2 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span className="sr-only sm:not-sr-only">Edit Contact</span>
              </button>
            </div>
          </div>

          {/* Messages Scroll Feed */}
          <div ref={messagesContainerRef} className="flex-1 p-3 sm:p-4 overflow-y-auto space-y-3 min-h-0"
            onScroll={({ currentTarget: el }) => { followLatest.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60 }}>
            {chatMessagesError && <p role="alert" className="p-3 bg-white text-xs text-red-700">Could not refresh messages. Check your connection and sign-in.</p>}
            {whatsappMessages.length === 0 && !chatMessagesError ? (
              <div className="h-full flex items-center justify-center text-center text-gray-400">
                <div>
                  <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-30 text-emerald-500" />
                  <p className="text-xs font-medium">No messages yet. Send a message to start!</p>
                </div>
              </div>
            ) : (
              whatsappMessages.map((msg, index) => {
                const isMe = msg.from_me
                const day = chatDay(msg.timestamp)
                const showCaption = msg.message_type === 'text' || isHumanCaption(msg.content, msg.media_url)

                return (
                  <React.Fragment key={msg.id}>
                  {day && day !== chatDay(whatsappMessages[index - 1]?.timestamp) && (
                    <div className="mx-auto w-fit rounded-lg bg-white px-3 py-1 text-xs text-slate-600 shadow-sm">
                      {day.split('-').reverse().join('/')}
                    </div>
                  )}
                  <div
                    data-message-index={index}
                    className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[min(85%,28rem)] px-3.5 py-2.5 rounded-2xl shadow-sm text-xs relative ${isMe
                          ? 'bg-[#D9FDD3] text-slate-900 rounded-tr-sm'
                          : 'bg-white text-slate-800 rounded-tl-sm'
                        }`}
                    >
                      {/* Smart Media Component (Video/GIF, Audio, Document, Image) */}
                      {renderMediaElement(msg)}

                      {/* Human Message Content / Caption */}
                      {showCaption && (
                        <p className="leading-relaxed whitespace-pre-wrap break-words font-medium">
                          {msg.content}
                        </p>
                      )}

                      {/* Message Footer (Time & Read Status Ticks) */}
                      <div
                        className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500"
                      >
                        <span>{msg.timestamp && new Date(msg.timestamp).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}</span>

                        {isMe && (
                          <span className="ml-1">
                            {msg.status === 'failed' ? (
                              <span title={msg.error_message || "Delivery failed (SafeMode Volume Cap or invalid number)"}>
                                <AlertCircle className="w-3.5 h-3.5 text-red-600 inline" />
                              </span>
                            ) : msg.status === 'seen' || msg.ack_code === 3 ? (
                              <CheckCheck className="w-3.5 h-3.5 text-sky-500 inline" />
                            ) : msg.status === 'reached' || msg.ack_code === 2 ? (
                              <CheckCheck className="w-3.5 h-3.5 text-slate-500 inline" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-slate-500 inline" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  </React.Fragment>
                )
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Message Input Bar - Fixed bottom */}
          <div className="bottom-0 z-20 shrink-0 p-2 bg-white border-t border-gray-100 relative">
            {/* Attachment Menu Popup */}
            {showAttachmentMenu && (
              <div className="absolute bottom-16 left-3 bg-white border border-gray-200 rounded-2xl p-3 shadow-xl flex flex-col gap-2 z-30 animate-in fade-in slide-in-from-bottom-2 min-w-[200px]">
                <span className="text-[11px] font-bold text-gray-500 px-2 uppercase tracking-wider">Attach File</span>
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-purple-50 text-gray-700 hover:text-purple-700 font-semibold text-xs transition-all cursor-pointer text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block leading-tight">Photos & Videos</strong>
                    <span className="text-[10px] text-gray-400 font-normal">Images, Videos, GIFs</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => docInputRef.current?.click()}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-blue-50 text-gray-700 hover:text-blue-700 font-semibold text-xs transition-all cursor-pointer text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block leading-tight">Document</strong>
                    <span className="text-[10px] text-gray-400 font-normal">PDF, DOC, XLS, TXT</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-amber-50 text-gray-700 hover:text-amber-700 font-semibold text-xs transition-all cursor-pointer text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                    <Music className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block leading-tight">Audio / Voice</strong>
                    <span className="text-[10px] text-gray-400 font-normal">MP3, WAV, Voice note</span>
                  </div>
                </button>
              </div>
            )}

            {/* Hidden Native File Inputs */}
            <input
              type="file"
              ref={imageInputRef}
              accept="image/*,video/*"
              onChange={handleSelectFile}
              className="hidden"
            />
            <input
              type="file"
              ref={docInputRef}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
              onChange={handleSelectFile}
              className="hidden"
            />
            <input
              type="file"
              ref={audioInputRef}
              accept="audio/*"
              onChange={handleSelectFile}
              className="hidden"
            />

            {/* Emoji Picker Popup */}
            {showEmojiPicker && (
              <div className="absolute bottom-16 left-2 sm:left-12 bg-white border border-gray-200 rounded-2xl p-3 shadow-xl z-30 animate-in fade-in slide-in-from-bottom-2 w-72 max-w-[calc(100%-1rem)] sm:w-80 flex flex-col gap-2">
                <div className="flex justify-between items-center pb-1.5 border-b border-gray-100">
                  <span className="text-xs font-bold text-gray-800">Select Emoji</span>
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker(false)}
                    className="text-gray-400 hover:text-gray-600 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Category Tabs */}
                <div className="flex items-center gap-1 border-b border-gray-100 pb-1 overflow-x-auto">
                  {EMOJI_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveEmojiCategory(cat.id)}
                      className={`px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${activeEmojiCategory === cat.id
                          ? 'bg-emerald-100 text-emerald-800 font-bold'
                          : 'text-gray-500 hover:bg-gray-100'
                        }`}
                    >
                      <span>{cat.icon}</span>
                    </button>
                  ))}
                </div>

                {/* Emoji Grid */}
                <div className="grid grid-cols-7 gap-1 max-h-36 overflow-y-auto p-1">
                  {(EMOJI_CATEGORIES.find((c) => c.id === activeEmojiCategory)?.emojis || []).map((emoji, idx) => (
                    <button
                      key={`${emoji}-${idx}`}
                      type="button"
                      onClick={() => handleInsertEmoji(emoji)}
                      className="text-lg p-1 rounded-lg hover:bg-emerald-100 hover:scale-125 transition-transform text-center"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Uploading Progress Indicator */}
            {isUploading && (
              <div className="mb-2 p-2.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-semibold flex items-center gap-2 animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>Uploading media to Supabase storage...</span>
              </div>
            )}

            {/* Attached File Preview Card */}
            {attachedFile && !isUploading && (
              <div className="mb-2 p-2 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base">📎</span>
                  <div className="min-w-0">
                    <strong className="block text-xs text-gray-800 truncate" title={attachedFile.name}>
                      {attachedFile.name}
                    </strong>
                    <span className="text-[10px] text-gray-500">{attachedFile.type} • {attachedFile.size}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachedFile(null)
                    setMediaUrlInput('')
                  }}
                  className="text-gray-400 hover:text-rose-500 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Input Form Bar */}
            <form onSubmit={handleSendMessage} className="flex items-center gap-1.5 sm:gap-2">
              {/* Attachment '+' Button */}
              <button
                type="button"
                onClick={() => {
                  setShowAttachmentMenu(!showAttachmentMenu)
                  setShowEmojiPicker(false)
                }}
                className={`p-2.5 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors ${showAttachmentMenu ? 'bg-emerald-100 text-emerald-700' : ''
                  }`}
                title="Attach Media or File"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {/* Emoji Button */}
              <button
                type="button"
                onClick={() => {
                  setShowEmojiPicker(!showEmojiPicker)
                  setShowAttachmentMenu(false)
                }}
                className={`p-2.5 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors ${showEmojiPicker ? 'bg-emerald-100 text-emerald-700' : ''
                  }`}
                title="Add Emoji"
              >
                <Smile className="w-4 h-4" />
              </button>

              {/* Message Input Box */}
              <input
                type="text"
                placeholder={`Message ${activeContact?.name || selectedConversationId.split("@")[0]}...`}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="min-w-0 flex-1 px-3 py-2.5 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl text-xs font-medium outline-none transition-all"
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={isSending || isUploading || (!inputText.trim() && !mediaUrlInput.trim())}
                className="p-2.5 sm:px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold gap-1.5 disabled:opacity-40 transition-all flex items-center justify-center cursor-pointer"
              >
                <Send className="w-4 h-4" /><span className="sr-only sm:not-sr-only">Send</span>
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 hidden md:flex items-center justify-center bg-[#EFEAE2] text-center p-4">
          <div>
            <MessageSquare className="w-16 h-16 text-emerald-500/30 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-800 mb-1">Select a Conversation</h3>
            <p className="text-xs text-gray-400 max-w-sm">
              Choose a chat from the sidebar or click "+ New Chat" to start a live 1:1 WhatsApp conversation.
            </p>
          </div>
        </div>
      )}

      {/* Edit Contact Profile Modal */}
      <EditContactModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setContactToEdit(null)
        }}
        contact={
          contactToEdit ||
          activeContact || {
            id: selectedConversationId,
            phone_number: selectedConversationId?.split('@')[0],
            name: selectedConversationId?.split('@')[0],
            avatar_url: activeContact?.avatar_url,
          }
        }
      />
    </div>
  )
}
