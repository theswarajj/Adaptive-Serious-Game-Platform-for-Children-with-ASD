import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import {
  apiParentChildren,
  apiAddParentObservation,
  apiAddParentFeedback,
  apiGetMessages,
  apiSendMessage,
  apiGetStudentReport,
  apiGetParentProfile,
  apiUpdateParentProfile,
  apiParentUpdateChildPassword,
  apiParentUpdateOwnPassword,
  apiGetParentRecommendations,
  apiRefreshParentRecommendations,
  apiCompleteParentRecommendation,
  apiGetNotifications,
  apiMarkNotificationRead,
  apiMarkAllNotificationsRead,
  type ParentRecommendationItem,
  type NotificationItem,
} from '../api/client'
import { getGameById } from '../data/games'
import { SkeletonProfile360, SkeletonStatsGrid, SkeletonCurriculum } from '../components/SkeletonLoader'
import SlideDrawer from '../components/SlideDrawer'
import NutmegMascot from '../components/NutmegMascot'
import { playTapSound, playSuccessChime, playFilterSelectSound } from '../utils/soundFx'

const DEFAULT_CHILDREN = [
  {
    id: 'STU-1001',
    student_id: 'STU-1001',
    full_name: 'Alex Miller',
    age: 7,
    avatar: 'boy-1',
    class_name: 'Sunflower Room (Early Primary)',
    parent_name: 'Elena Miller',
    relationship: 'Mother',
    latest_teacher_note: 'Alex demonstrated wonderful joint attention and waiting during turn-taking today.',
    stars_earned: 15,
    assignments: [
      { id: 'asg-01', game_id: 'bubble-hunt', sequence_order: 1, difficulty: 'easy', status: 'completed', is_unlocked: 1 },
      { id: 'asg-02', game_id: 'pattern-trail', sequence_order: 2, difficulty: 'easy', status: 'completed', is_unlocked: 1 },
      { id: 'asg-03', game_id: 'talk-and-build', sequence_order: 3, difficulty: 'medium', status: 'in_progress', is_unlocked: 1 },
      { id: 'asg-04', game_id: 'my-turn-your-turn', sequence_order: 4, difficulty: 'medium', status: 'pending', is_unlocked: 0 },
      { id: 'asg-05', game_id: 'shopping-adventure', sequence_order: 5, difficulty: 'hard', status: 'pending', is_unlocked: 0 },
    ],
    assigned_games: [
      { id: 'asg-01', game_id: 'bubble-hunt', sequence_order: 1, difficulty: 'easy', status: 'completed', is_unlocked: 1 },
      { id: 'asg-02', game_id: 'pattern-trail', sequence_order: 2, difficulty: 'easy', status: 'completed', is_unlocked: 1 },
      { id: 'asg-03', game_id: 'talk-and-build', sequence_order: 3, difficulty: 'medium', status: 'in_progress', is_unlocked: 1 },
      { id: 'asg-04', game_id: 'my-turn-your-turn', sequence_order: 4, difficulty: 'medium', status: 'pending', is_unlocked: 0 },
      { id: 'asg-05', game_id: 'shopping-adventure', sequence_order: 5, difficulty: 'hard', status: 'pending', is_unlocked: 0 },
    ]
  }
]

type ParentTab = 'progress' | 'observation' | 'feedback' | 'messages' | 'report' | 'profile'

export default function ParentDashboard() {
  const { name, logout, userId, childId } = useAuthStore()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<ParentTab>('progress')
  const [profileSubView, setProfileSubView] = useState<'details' | 'security'>('details')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [homeGuideOpen, setHomeGuideOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [children, setChildren] = useState<any[]>(DEFAULT_CHILDREN)
  const [selectedChild, setSelectedChild] = useState<any>(DEFAULT_CHILDREN[0])
  const [messages, setMessages] = useState<any[]>([])
  const [newMessageText, setNewMessageText] = useState<string>('')
  const [reportData, setReportData] = useState<any>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [parentRecs, setParentRecs] = useState<ParentRecommendationItem[]>([])
  const [behavioralInsights, setBehavioralInsights] = useState<{
    strengths: string[]
    growth_areas: string[]
    confidence_score: number
    last_calculated_at?: string | null
  } | null>(null)
  const [attentionStatus, setAttentionStatus] = useState<string>('engaged')
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0)
  const [notifDrawerOpen, setNotifDrawerOpen] = useState<boolean>(false)
  const [refreshingRecs, setRefreshingRecs] = useState<boolean>(false)
  const [completingRecId, setCompletingRecId] = useState<string | null>(null)

  // Parent Profile state
  const [parentProfile, setParentProfile] = useState<any>(null)
  const [profileForm, setProfileForm] = useState({ display_name: '', email: '', phone: '', relationship: '' })
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null)

  // Password & PIN Management States
  const [parentNewPassword, setParentNewPassword] = useState('')
  const [parentConfirmPassword, setParentConfirmPassword] = useState('')
  const [parentPasswordSuccess, setParentPasswordSuccess] = useState<string | null>(null)
  const [parentPasswordError, setParentPasswordError] = useState<string | null>(null)

  const [childNewPin, setChildNewPin] = useState('')
  const [childConfirmPin, setChildConfirmPin] = useState('')
  const [childPinSuccess, setChildPinSuccess] = useState<string | null>(null)
  const [childPinError, setChildPinError] = useState<string | null>(null)

  const handleUpdateParentPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setParentPasswordError(null)
    setParentPasswordSuccess(null)
    if (!parentNewPassword || parentNewPassword.length < 3) {
      setParentPasswordError('Password must be at least 3 characters.')
      return
    }
    if (parentNewPassword !== parentConfirmPassword) {
      setParentPasswordError('Passwords do not match.')
      return
    }
    try {
      await apiParentUpdateOwnPassword(parentNewPassword)
      setParentPasswordSuccess('✓ Your parent portal password has been updated successfully!')
      setParentNewPassword('')
      setParentConfirmPassword('')
      setTimeout(() => setParentPasswordSuccess(null), 5000)
    } catch (err: any) {
      setParentPasswordError(err?.message || 'Failed to update password')
    }
  }

  const handleUpdateChildPin = async (e: React.FormEvent) => {
    e.preventDefault()
    setChildPinError(null)
    setChildPinSuccess(null)
    if (!childNewPin || childNewPin.length < 2) {
      setChildPinError('Child PIN/Password must be at least 2 characters.')
      return
    }
    if (childNewPin !== childConfirmPin) {
      setChildPinError('Child PIN confirmation does not match.')
      return
    }
    try {
      const studentId = selectedChild?.id || selectedChild?.student_id || 'STU-1001'
      await apiParentUpdateChildPassword(studentId, childNewPin)
      setChildPinSuccess(`✓ Success! ${selectedChild?.full_name || 'Your child'}'s login PIN/Password updated to '${childNewPin}'. They can now log in with this PIN!`)
      setChildNewPin('')
      setChildConfirmPin('')
      setTimeout(() => setChildPinSuccess(null), 6000)
    } catch (err: any) {
      setChildPinError(err?.message || 'Failed to update child PIN')
    }
  }

  // Home Observation Form
  const [obsForm, setObsForm] = useState({
    routine_transitions: 4,
    communication_attempts: 5,
    sensory_sensitivity: 2,
    regulation_strategies: '',
    home_notes: '',
  })
  const [obsSavedMessage, setObsSavedMessage] = useState<string | null>(null)

  // Game Feedback Form
  const [feedbackForm, setFeedbackForm] = useState({
    game_id: 'talk-and-build',
    enjoyment_rating: 5,
    frustration_level: 1,
    assistance_needed: 2,
    comments: '',
  })
  const [feedbackSavedMessage, setFeedbackSavedMessage] = useState<string | null>(null)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const loadParentCoach = async (studentId: string, pid?: string) => {
    try {
      const res = await apiGetParentRecommendations(studentId, pid)
      if (Array.isArray(res?.recommendations)) {
        setParentRecs(res.recommendations)
      }
      if (res?.behavioral_insights) {
        setBehavioralInsights(res.behavioral_insights)
      }
      if (res?.attention_status) {
        setAttentionStatus(res.attention_status)
      }
      if (Array.isArray(res?.notifications)) {
        setNotifications(res.notifications)
        setUnreadNotifCount(res.unread_count ?? res.notifications.filter(n => !n.is_read).length)
      }
    } catch (err) {
      console.error('Error loading parent AI coach recommendations:', err)
      try {
        const nRes = await apiGetNotifications({ role: 'parent' })
        setNotifications(nRes.notifications || [])
        setUnreadNotifCount(nRes.unread_count || 0)
      } catch {
        // ignore offline fallback
      }
    }
  }

  const handleRefreshParentRecs = async (studentId: string) => {
    try {
      setRefreshingRecs(true)
      playTapSound()
      const res = await apiRefreshParentRecommendations(studentId)
      if (Array.isArray(res?.recommendations)) {
        setParentRecs(res.recommendations)
      }
      if (res?.behavioral_insights) {
        setBehavioralInsights(prev => ({
          strengths: res.behavioral_insights.strengths || prev?.strengths || [],
          growth_areas: res.behavioral_insights.growth_areas || prev?.growth_areas || [],
          confidence_score: res.behavioral_insights.confidence_score ?? prev?.confidence_score ?? 0.5,
          last_calculated_at: new Date().toISOString(),
        }))
        if (res.behavioral_insights.attention_status) {
          setAttentionStatus(res.behavioral_insights.attention_status)
        }
      }
      playSuccessChime()
      setToastMsg('AI Home Coach synced fresh recommendations from recent sessions & observations!')
      setTimeout(() => setToastMsg(null), 4000)
    } catch (err) {
      console.error('Error refreshing parent recommendations:', err)
    } finally {
      setRefreshingRecs(false)
    }
  }

  const handleCompleteParentRec = async (recId: string) => {
    try {
      setCompletingRecId(recId)
      const res = await apiCompleteParentRecommendation(recId)
      setParentRecs(prev =>
        prev.map(r => (r.id === recId ? { ...r, status: 'completed', completed_at: res.completed_at } : r))
      )
      playSuccessChime()
      setToastMsg('Great job! Home activity logged & class teacher notified.')
      setTimeout(() => setToastMsg(null), 4000)
    } catch (err) {
      console.error('Error completing parent recommendation:', err)
    } finally {
      setCompletingRecId(null)
    }
  }

  const handleMarkParentNotifRead = async (notifId: string) => {
    try {
      await apiMarkNotificationRead(notifId)
      setNotifications(prev => prev.map(n => (n.id === notifId ? { ...n, is_read: 1 } : n)))
      setUnreadNotifCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error('Error marking notification read:', err)
    }
  }

  const handleMarkAllParentNotifsRead = async () => {
    try {
      await apiMarkAllNotificationsRead({ role: 'parent', userId: parentProfile?.id })
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })))
      setUnreadNotifCount(0)
      playTapSound()
    } catch (err) {
      console.error('Error marking all notifications read:', err)
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)
      const results = await Promise.allSettled([
        apiParentChildren(),
        apiGetParentProfile(),
      ])
      const kidsList = results[0].status === 'fulfilled' ? results[0].value : []
      const profData = results[1].status === 'fulfilled' ? results[1].value : null

      if (Array.isArray(kidsList) && kidsList.length > 0) {
        setChildren(kidsList)
        setSelectedChild(kidsList[0])
        if (Array.isArray(kidsList[0].parent_recommendations) && kidsList[0].parent_recommendations.length > 0) {
          setParentRecs(kidsList[0].parent_recommendations)
        }
        if (Array.isArray(kidsList[0].notifications)) {
          setNotifications(kidsList[0].notifications)
          setUnreadNotifCount(kidsList[0].notifications.filter((n: any) => !n.is_read).length)
        }
        loadMessages(kidsList[0].id)
        loadParentCoach(kidsList[0].id, profData?.parent?.id)
      } else {
        loadMessages('STU-1001')
        loadParentCoach('STU-1001', profData?.parent?.id)
      }
      if (profData?.parent) {
        setParentProfile(profData.parent)
        setProfileForm({
          display_name: profData.parent.display_name || '',
          email: profData.parent.email || 'elena.miller@example.com',
          phone: profData.parent.phone || '+1 (555) 234-5678',
          relationship: profData.children?.[0]?.relationship || 'Mother / Primary Caregiver',
        })
      }
    } catch (err) {
      console.error('Error loading parent data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiUpdateParentProfile(profileForm)
      setProfileSavedMsg('Contact details updated successfully!')
      setParentProfile((prev: any) => ({ ...prev, ...profileForm }))
      setTimeout(() => setProfileSavedMsg(null), 3500)
    } catch (err) {
      console.error('Error updating parent profile:', err)
    }
  }

  const loadMessages = async (studentId: string) => {
    try {
      const msgs = await apiGetMessages(studentId)
      setMessages(msgs)
    } catch (err) {
      console.error('Error loading messages:', err)
    }
  }

  const loadReport = async (studentId: string) => {
    try {
      const rep = await apiGetStudentReport(studentId)
      setReportData(rep)
      setActiveTab('report')
    } catch (err) {
      console.error('Error loading report:', err)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Submit Observation
  const handleSubmitObservation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!obsForm.home_notes.trim() || !selectedChild) return
    try {
      await apiAddParentObservation({
        student_id: selectedChild.id,
        ...obsForm,
      })
      setObsSavedMessage('Home observation submitted! AI Home Coach & teacher view updated.')
      setObsForm({
        routine_transitions: 4,
        communication_attempts: 5,
        sensory_sensitivity: 2,
        regulation_strategies: '',
        home_notes: '',
      })
      loadParentCoach(selectedChild.id, parentProfile?.id)
      setTimeout(() => setObsSavedMessage(null), 3500)
    } catch (err) {
      console.error('Error submitting parent observation:', err)
    }
  }

  // Submit Feedback
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedChild) return
    try {
      await apiAddParentFeedback({
        student_id: selectedChild.id,
        ...feedbackForm,
      })
      setFeedbackSavedMessage('Game feedback recorded! Recommendations refreshed.')
      setFeedbackForm({
        game_id: 'talk-and-build',
        enjoyment_rating: 5,
        frustration_level: 1,
        assistance_needed: 2,
        comments: '',
      })
      loadParentCoach(selectedChild.id, parentProfile?.id)
      setTimeout(() => setFeedbackSavedMessage(null), 3500)
    } catch (err) {
      console.error('Error submitting feedback:', err)
    }
  }

  // Send Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessageText.trim() || !selectedChild) return
    try {
      await apiSendMessage({
        sender_id: parentProfile?.id || userId || 'parent-user',
        receiver_id: 'teacher-user',
        student_id: selectedChild.id,
        content: newMessageText.trim(),
      })
      setNewMessageText('')
      await loadMessages(selectedChild.id)
    } catch (err) {
      console.error('Error sending message:', err)
    }
  }

  const child = selectedChild || children[0]

  const switchParentTab = (tab: ParentTab) => {
    playFilterSelectSound()
    setActiveTab(tab)
    setMobileNavOpen(false)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            className="fixed top-20 right-6 z-[95] px-5 py-3.5 rounded-2xl bg-emerald-600 text-white shadow-xl border-2 border-emerald-400 text-xs font-black flex items-center gap-2.5 max-w-sm"
          >
            <span className="text-base">✨</span>
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Sliding Navigation Drawer */}
      <SlideDrawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        side="left"
        title="Parent Portal"
        subtitle="Switch dashboard view anytime"
        icon="👨‍👩‍👧"
        widthClass="max-w-xs"
      >
        <div className="space-y-2">
          {[
            { id: 'progress' as ParentTab, icon: '📊', label: 'Child Progress' },
            { id: 'profile' as ParentTab, icon: '👤', label: 'Profile & Student ID' },
            { id: 'observation' as ParentTab, icon: '🏡', label: 'Home Observation' },
            { id: 'feedback' as ParentTab, icon: '⭐', label: 'Game Feedback' },
            { id: 'messages' as ParentTab, icon: '💬', label: 'Teacher Chat' },
            ...(reportData ? [{ id: 'report' as ParentTab, icon: '📑', label: 'Progress Report' }] : []),
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => switchParentTab(item.id)}
              className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 text-sm font-black transition-all cursor-pointer ${
                activeTab === item.id
                  ? 'border-amber-400 bg-amber-50 text-amber-950'
                  : 'border-slate-100 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </SlideDrawer>

      {/* Home Play & Transfer Guide Sliding Window */}
      <SlideDrawer
        open={homeGuideOpen}
        onClose={() => setHomeGuideOpen(false)}
        side="right"
        title="Home Co-Regulation Guide"
        subtitle="Everyday carryover strategies tailored for home"
        icon="💡"
      >
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 flex items-center gap-3.5">
            <NutmegMascot mood="cheering" size="sm" />
            <p className="text-xs font-bold text-emerald-950 leading-relaxed">
              Short 2-minute playful routines during dinner or playtime build real-world confidence faster than long drills.
            </p>
          </div>
          {[
            { title: '1. Pause & Wait (3-Second Rule)', desc: 'When taking turns, pause 3 full seconds silently before prompting so your child initiates independently.', icon: '⏱️' },
            { title: '2. Narrate Feelings Gently', desc: 'Connect Emotion Mirror clues to real moments: "Your eyes got wide—that looked surprising!"', icon: '🪞' },
            { title: '3. Celebrate Effort Over Speed', desc: 'Notice effort specifically: "I saw how calmly you waited for the green light!"', icon: '🌟' },
          ].map((tip) => (
            <div key={tip.title} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
              <div className="font-black text-sm text-slate-900 flex items-center gap-2">
                <span>{tip.icon}</span>
                <span>{tip.title}</span>
              </div>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">{tip.desc}</p>
            </div>
          ))}
        </div>
      </SlideDrawer>

      {/* Top 3D Navbar */}
      <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b-2 border-slate-200/80 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                playTapSound()
                setMobileNavOpen(true)
              }}
              aria-label="Open navigation menu"
              className="md:hidden btn-3d btn-3d-slate w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 font-black cursor-pointer"
            >
              ☰
            </button>
            <div className="w-10 h-10 bg-gradient-to-tr from-amber-500 to-orange-400 rounded-xl flex items-center justify-center text-xl text-white shadow-md shadow-amber-200 border-b-4 border-amber-700 shrink-0">
              👨‍👩‍👧
            </div>
            <div>
              <span className="font-black text-lg text-slate-900 tracking-tight">Parent Portal</span>
              <span className="ml-2 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 hidden xl:inline">
                Home Care &amp; Sync
              </span>
            </div>
          </div>

          {/* Balanced Animated Sliding Tabs */}
          <div className="hidden md:flex items-center gap-1 tab-shell-3d">
            {[
              { id: 'progress' as ParentTab, label: '📊 Progress' },
              { id: 'observation' as ParentTab, label: '🏡 Home Log' },
              { id: 'feedback' as ParentTab, label: '⭐ Game Review' },
              { id: 'messages' as ParentTab, label: '💬 Teacher Chat' },
              { id: 'profile' as ParentTab, label: '👪 Family' },
            ].map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => switchParentTab(tab.id)}
                  className={`relative px-3.5 py-1.5 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                    isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="parent-tab-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 bg-white rounded-xl shadow-sm border border-slate-200/80 border-b-2"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTapSound()
                setNotifDrawerOpen(true)
              }}
              title="Notifications & Teacher Approvals"
              className="btn-3d btn-3d-slate px-2.5 py-1.5 rounded-xl text-xs font-black text-indigo-800 cursor-pointer flex items-center gap-1"
            >
              <span>🔔</span>
              {unreadNotifCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-rose-500 text-white">
                  {unreadNotifCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSound()
                setHomeGuideOpen(true)
              }}
              className="btn-3d btn-3d-slate hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black text-emerald-700 cursor-pointer"
            >
              <span>💡</span>
              <span className="hidden lg:inline">Tips</span>
            </button>
            <button
              onClick={() => {
                playTapSound()
                handleLogout()
              }}
              className="btn-3d btn-3d-slate px-3 py-1.5 rounded-xl text-xs font-black text-rose-600 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {loading ? (
          <div className="space-y-6 animate-fadeInUp">
            <SkeletonProfile360 />
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-4">
                <div className="h-6 w-48 rounded-lg skeleton-shimmer" />
                <div className="space-y-3 pt-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-8 rounded-xl skeleton-shimmer" />
                  ))}
                </div>
              </div>
              <SkeletonCurriculum count={4} />
            </div>
          </div>
        ) : (
          <>
            {/* Compact 3D Child Summary Header */}
        {child && (
          <div className="clay-card-3d p-5 bg-gradient-to-r from-amber-50/90 via-white to-sky-50/70 border-amber-200/90 border-b-amber-300 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-400 p-0.5 shadow-md flex items-center justify-center shrink-0">
                <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center text-3xl">
                  {child.avatar === 'girl-1' ? '👧' : '👦'}
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">{child.full_name}</h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-indigo-100 text-indigo-800 font-mono">
                    {child.student_id || child.id}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    • {child.class_name || 'Sunflower Room'} • Age {child.age || 7}
                  </span>
                </div>
                {child.latest_teacher_note && (
                  <p className="text-xs text-amber-900 italic font-medium bg-amber-100/60 px-3 py-1 rounded-xl border border-amber-200/60 inline-block">
                    💬 <strong>Teacher Note:</strong> &ldquo;{child.latest_teacher_note.notes || child.latest_teacher_note}&rdquo;
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {children.length > 1 && (
                <select
                  value={child.id}
                  onChange={e => {
                    const c = children.find(item => item.id === e.target.value)
                    if (c) {
                      setSelectedChild(c)
                      loadMessages(c.id)
                      loadParentCoach(c.id, parentProfile?.id)
                    }
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold border-2 border-amber-300 bg-white cursor-pointer"
                >
                  {children.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.id})
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={() => loadReport(child.id)}
                className="btn-3d btn-3d-blue px-4 py-2 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5 text-white"
              >
                <span>📑</span> Full Report
              </button>
            </div>
          </div>
        )}

        {/* TAB PANELS WITH SMOOTH SLIDING TRANSITION */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {/* TAB 1: CHILD PROGRESS, AI HOME COACH & LEARNING PATH */}
        {activeTab === 'progress' && child && (
          <div className="space-y-6">
          <div className="clay-card-3d p-5 bg-gradient-to-r from-emerald-50/90 via-teal-50/80 to-sky-50/90 border-emerald-200/90 border-b-emerald-300 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center text-xl shadow-sm shrink-0">
                  💡
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                      AI Home Coach &amp; Teacher-Synced Plans
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                        attentionStatus === 're_engage_needed'
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : attentionStatus === 'mild_drift'
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : 'bg-sky-100 text-sky-800 border-sky-300'
                      }`}
                    >
                      {attentionStatus === 're_engage_needed'
                        ? '⏸️ Gentle Reset Suggested'
                        : attentionStatus === 'mild_drift'
                        ? '👀 Light Attention Support'
                        : '✨ Steady Focus Momentum'}
                    </span>
                    {behavioralInsights && (
                      <span className="text-[11px] font-bold text-slate-500">
                        Confidence: {Math.round((behavioralInsights.confidence_score || 0.7) * 100)}%
                      </span>
                    )}
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-800">
                    Personalized Home Follow-Ups for {child.full_name}
                  </h3>
                  {behavioralInsights?.growth_areas && behavioralInsights.growth_areas.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      <span className="font-bold text-slate-500">Priority Targets:</span>
                      {behavioralInsights.growth_areas.slice(0, 3).map((g, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-white/80 border border-emerald-200 font-bold text-emerald-800">
                          {g}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleRefreshParentRecs(child.id)}
                  disabled={refreshingRecs}
                  className="btn-3d btn-3d-green px-3.5 py-2 rounded-xl text-xs font-black text-white cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
                >
                  <span>{refreshingRecs ? '⏳' : '🔄'}</span>
                  <span>{refreshingRecs ? 'Syncing...' : 'Refresh Tips'}</span>
                </button>
              </div>
            </div>

            {parentRecs.length === 0 ? (
              <div className="p-4 bg-white/80 rounded-2xl border border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
                <span>
                  Generate a personalized home routine synced with {child.full_name}&apos;s latest sessions.
                </span>
                <button
                  type="button"
                  onClick={() => handleRefreshParentRecs(child.id)}
                  className="btn-3d btn-3d-blue px-4 py-2 rounded-xl text-xs font-black text-white shrink-0 cursor-pointer"
                >
                  ⚡ Generate Plan
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {parentRecs.slice(0, 3).map(rec => {
                  const linkedGame = rec.recommended_game_id ? getGameById(rec.recommended_game_id) : null
                  const isDone = rec.status === 'completed'
                  return (
                    <div
                      key={rec.id}
                      className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between gap-3 ${
                        isDone
                          ? 'bg-emerald-50/60 border-emerald-300/80 opacity-85'
                          : 'bg-white border-emerald-200/80 shadow-xs hover:shadow-md'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {rec.focus_domain}
                          </span>
                          {rec.teacher_approved === 1 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                              ✓ Teacher Synced
                            </span>
                          )}
                        </div>
                        <h4 className="font-black text-sm text-slate-900 leading-snug">{rec.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{rec.home_activity}</p>

                        {(rec.sensory_tip || rec.co_regulation_cue) && (
                          <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1 text-[11px] text-amber-950">
                            {rec.sensory_tip && (
                              <div><strong className="font-black">Sensory:</strong> {rec.sensory_tip}</div>
                            )}
                            {rec.co_regulation_cue && (
                              <div><strong className="font-black">Co-Reg:</strong> {rec.co_regulation_cue}</div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        {linkedGame ? (
                          <Link
                            to={`/kid/games/${linkedGame.id}`}
                            className="text-[11px] font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                          >
                            <span>{linkedGame.icon}</span>
                            <span>Practice</span>
                          </Link>
                        ) : (
                          <span className="text-[11px] font-bold text-slate-400">Routine</span>
                        )}

                        {isDone ? (
                          <span className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                            ✓ Done
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCompleteParentRec(rec.id)}
                            disabled={completingRecId === rec.id}
                            className="btn-3d btn-3d-green px-3 py-1.5 rounded-xl text-[11px] font-black text-white cursor-pointer disabled:opacity-60"
                          >
                            {completingRecId === rec.id ? '...' : '✓ Mark Done'}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Multi-Domain Behavioral Radar */}
            <div className="clay-card-3d p-6 space-y-4">
              <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                <span>📊</span> Developmental Practice Domains
              </h2>
              <p className="text-xs text-slate-500">
                Tracked practice progress across 6 developmental skill areas:
              </p>

              <div className="space-y-3 pt-2">
                {[
                  { label: 'Motor Skills & Coordination', score: child.motor_skills, color: 'bg-emerald-500' },
                  { label: 'Attention & Visual Focus', score: child.attention_focus, color: 'bg-sky-500' },
                  { label: 'Emotion Recognition', score: child.emotion_recognition, color: 'bg-amber-500' },
                  { label: 'Communication & Speech', score: child.communication_language, color: 'bg-indigo-500' },
                  { label: 'Social Turn-Taking', score: child.social_interaction, color: 'bg-purple-500' },
                  { label: 'Daily Living Routines', score: child.daily_living, color: 'bg-teal-500' },
                ].map((d, i) => {
                  const pct = Math.round((d.score || 0.6) * 100)
                  return (
                    <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex justify-between items-center text-xs font-bold mb-1">
                        <span className="text-slate-700">{d.label}</span>
                        <span className="text-slate-900">{pct}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${d.color}`} style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Approved Learning Path Sequence */}
            <div className="clay-card-3d p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <span>🎯</span> Teacher-Approved Learning Quests
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-indigo-100 text-indigo-800">
                  {(child.assignments || []).filter((a: any) => a.status === 'completed').length} / {(child.assignments || []).length} Mastered
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Curated specifically for {child.full_name} by Lead Educator Ms. Sarah Wilson. Non-assigned activities remain hidden to preserve a calm, focused schedule.
              </p>

              <div className="space-y-2.5 pt-2">
                {(child.assignments || []).length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs">
                    Your educator is currently planning upcoming learning quests.
                  </div>
                ) : (
                  (child.assignments || []).map((asg: any) => {
                    const g = getGameById(asg.game_id)
                    const isCompleted = asg.status === 'completed'
                    const isUnlocked = asg.is_unlocked === 1 && !isCompleted
                    return (
                      <div
                        key={asg.id}
                        className={`p-3.5 rounded-2xl border-2 flex items-center justify-between text-xs transition-all ${
                          isCompleted
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : isUnlocked
                            ? 'bg-blue-50/80 border-blue-400 ring-2 ring-blue-200 shadow-xs'
                            : 'bg-slate-50 border-slate-200 opacity-65'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-white border border-slate-300 flex items-center justify-center font-bold text-[11px] text-slate-700">
                            #{asg.sequence_order}
                          </span>
                          <span className="text-2xl">{g?.icon || '🎮'}</span>
                          <div>
                            <div className="font-bold text-slate-900">{g?.name || asg.game_id}</div>
                            <div className="text-[11px] text-slate-500">
                              Difficulty: <span className="capitalize font-semibold">{asg.difficulty || 'Easy'}</span> • Level {g?.level || 1}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isCompleted
                              ? 'bg-emerald-200 text-emerald-800'
                              : isUnlocked
                              ? 'bg-blue-200 text-blue-900 animate-pulse font-extrabold'
                              : 'bg-slate-200 text-slate-600'
                          }`}>
                            {isCompleted ? '✓ Mastered' : isUnlocked ? '🎯 Active Quest' : '🔒 Locked'}
                          </span>
                          {isUnlocked && (
                            <Link
                              to={`/kid/games/${g?.id || asg.game_id}`}
                              className="btn-3d btn-3d-blue px-3.5 py-1.5 rounded-xl text-xs font-bold text-white no-underline shadow-xs inline-flex items-center gap-1"
                            >
                              ▶ Play
                            </Link>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
          </div>
        )}

        {/* TAB 2: RECORD HOME OBSERVATION */}
        {activeTab === 'observation' && child && (
          <div className="clay-card-3d max-w-2xl mx-auto p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                <span>🏡</span> Home Routine Observation
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Quickly tap ratings below—notes feed directly into {child.full_name}&apos;s AI coach and teacher updates.
              </p>
            </div>

            {obsSavedMessage && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
                ✓ {obsSavedMessage}
              </div>
            )}

            <form onSubmit={handleSubmitObservation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { key: 'routine_transitions' as const, label: '🔄 Transitions', hint: '1 difficult → 5 smooth' },
                  { key: 'communication_attempts' as const, label: '🗣️ Communication', hint: '1 minimal → 5 frequent' },
                  { key: 'sensory_sensitivity' as const, label: '🔊 Sensory Reactivity', hint: '1 calm → 5 sensitive' },
                ].map(item => (
                  <div key={item.key} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <label className="block text-xs font-black text-slate-700">{item.label}</label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            playTapSound()
                            setObsForm(prev => ({ ...prev, [item.key]: val }))
                          }}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                            obsForm[item.key] === val
                              ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                    <span className="block text-[10px] text-slate-400">{item.hint}</span>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Regulation Strategies Used at Home
                </label>
                <input
                  type="text"
                  value={obsForm.regulation_strategies}
                  onChange={e => setObsForm(prev => ({ ...prev, regulation_strategies: e.target.value }))}
                  placeholder="e.g. Quiet music, visual countdown, cozy break"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Home Notes &amp; Milestones *
                </label>
                <textarea
                  rows={4}
                  required
                  value={obsForm.home_notes}
                  onChange={e => setObsForm(prev => ({ ...prev, home_notes: e.target.value }))}
                  placeholder="Share dinner conversations, transitions, or new words used today..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                />
              </div>

              <button
                type="submit"
                className="btn-3d btn-3d-amber w-full py-3 rounded-2xl font-black text-xs text-white cursor-pointer flex items-center justify-center gap-2"
              >
                <span>✓</span> Save Home Observation
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: GAME FEEDBACK */}
        {activeTab === 'feedback' && child && (
          <div className="clay-card-3d max-w-2xl mx-auto p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                <span>⭐</span> Per-Game Session Review
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Let the AI coach &amp; teacher know how a specific activity felt at home.
              </p>
            </div>

            {feedbackSavedMessage && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
                ✓ {feedbackSavedMessage}
              </div>
            )}

            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Select Game</label>
                <select
                  value={feedbackForm.game_id}
                  onChange={e => setFeedbackForm(prev => ({ ...prev, game_id: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                >
                  {(child.assignments || []).length > 0 ? (
                    (child.assignments || []).map((asg: any) => {
                      const g = getGameById(asg.game_id)
                      return (
                        <option key={asg.id} value={asg.game_id}>
                          #{asg.sequence_order}: {g?.name || asg.game_id} ({asg.difficulty || 'Easy'})
                        </option>
                      )
                    })
                  ) : (
                    <>
                      <option value="bubble-hunt">Bubble Hunt (Lvl 1)</option>
                      <option value="follow-the-star">Follow the Star (Lvl 1)</option>
                      <option value="pattern-trail">Pattern Trail (Lvl 1)</option>
                      <option value="emotion-mirror">Emotion Mirror (Lvl 2)</option>
                      <option value="talk-and-build">Talk &amp; Build (Lvl 3)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { key: 'enjoyment_rating' as const, label: '😊 Enjoyment', activeCls: 'bg-emerald-600 text-white border-emerald-700' },
                  { key: 'frustration_level' as const, label: '⚡ Frustration', activeCls: 'bg-rose-500 text-white border-rose-600' },
                  { key: 'assistance_needed' as const, label: '🤝 Help Needed', activeCls: 'bg-indigo-600 text-white border-indigo-700' },
                ].map(item => (
                  <div key={item.key} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <label className="block text-xs font-black text-slate-700">{item.label}</label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            playTapSound()
                            setFeedbackForm(prev => ({ ...prev, [item.key]: val }))
                          }}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                            feedbackForm[item.key] === val
                              ? item.activeCls
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Comments &amp; Reactions</label>
                <textarea
                  rows={3}
                  value={feedbackForm.comments}
                  onChange={e => setFeedbackForm(prev => ({ ...prev, comments: e.target.value }))}
                  placeholder="e.g. Loved Nutmeg the squirrel cheering, wanted another round!"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                />
              </div>

              <button
                type="submit"
                className="btn-3d btn-3d-blue w-full py-3 rounded-2xl font-black text-xs text-white cursor-pointer flex items-center justify-center gap-2"
              >
                <span>⭐</span> Submit Game Review
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: TEACHER MESSAGES */}
        {activeTab === 'messages' && child && (
          <div className="clay-card-3d max-w-3xl mx-auto overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-black text-base text-slate-900">Direct Chat with Lead Educator</h3>
                <p className="text-xs text-slate-500">Teacher: Ms. Sarah Wilson • Re: {child.full_name}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">
                Active
              </span>
            </div>

            <div className="p-6 space-y-4 max-h-96 min-h-[260px] overflow-y-auto bg-white">
              {messages.map((m: any) => {
                const isMe = m.sender_role === 'parent'
                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-md p-4 rounded-2xl text-xs space-y-1 shadow-2xs ${
                      isMe ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-800'
                    }`}>
                      <div className={`font-bold text-[11px] ${isMe ? 'text-amber-200' : 'text-slate-500'}`}>
                        {m.sender_name}
                      </div>
                      <p className="leading-relaxed">{m.content}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="px-4 pt-3 pb-1 bg-slate-50 border-t border-slate-100 flex flex-wrap gap-1.5">
              {[
                'We completed today’s home activity together!',
                'Calm and engaged using visual timer cues.',
                'Had mild sensitivity during transitions tonight.',
              ].map((chip, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setNewMessageText(chip)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-slate-200 hover:border-amber-400 text-slate-600 cursor-pointer"
                >
                  + {chip}
                </button>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="p-4 bg-slate-50 flex gap-3">
              <input
                type="text"
                value={newMessageText}
                onChange={e => setNewMessageText(e.target.value)}
                placeholder="Ask Ms. Wilson a question or share home feedback..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="btn-3d btn-3d-amber px-5 py-2.5 rounded-xl font-black text-xs text-white cursor-pointer flex items-center gap-1.5"
              >
                <span>💬</span> Send
              </button>
            </form>
          </div>
        )}

        {/* TAB: PARENT & STUDENT PROFILE WITH CLEAN SUB-VIEWS */}
        {activeTab === 'profile' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                  <span>👪</span> Family Profile &amp; Account Access
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Review your child&apos;s school plan &amp; accommodations or manage login credentials.
                </p>
              </div>
              <div className="tab-shell-3d flex items-center gap-1 self-start sm:self-auto">
                {[
                  { id: 'details' as const, label: '📋 Child & Guardian Info' },
                  { id: 'security' as const, label: '🔐 Passwords & Child PIN' },
                ].map(v => {
                  const active = profileSubView === v.id
                  return (
                    <button
                      key={v.id}
                      onClick={() => {
                        playFilterSelectSound()
                        setProfileSubView(v.id)
                      }}
                      className={`relative px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                        active ? 'text-indigo-700' : 'text-slate-600'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="parent-profile-sub"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/80"
                        />
                      )}
                      <span className="relative z-10">{v.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {profileSavedMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
                ✓ {profileSavedMsg}
              </div>
            )}

            {profileSubView === 'details' ? (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Linked Student Card */}
              <div className="clay-card-3d p-6 space-y-4">
                <div className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{child?.avatar === 'girl-1' ? '👧' : '👦'}</span>
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900">{child?.full_name || 'Alex Miller'}</h3>
                      <span className="text-xs text-slate-500">Student Profile</span>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-indigo-100 text-indigo-800 border border-indigo-200 font-mono">
                    ID: {child?.student_id || child?.id || 'STU-1001'}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 font-medium">Age &amp; DOB:</span>
                    <span className="font-bold text-slate-800">{child?.age || 7} yrs • {child?.dob || '2019-04-12'}</span>
                  </div>
                  <div className="flex justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 font-medium">Classroom:</span>
                    <span className="font-bold text-slate-800">{child?.class_name || 'Sunflower Room'}</span>
                  </div>
                  <div className="flex justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 font-medium">Lead Educator:</span>
                    <span className="font-bold text-emerald-700">Ms. Sarah Wilson</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                    <span className="text-slate-500 font-bold block">Individual Learning Goals:</span>
                    <p className="text-slate-700">{child?.learning_objectives || 'Develop joint attention, practice reciprocal waiting, and enhance speech vocabulary.'}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                    <span className="text-slate-500 font-bold block">Support &amp; Sensory Accommodations:</span>
                    <p className="text-slate-700">{child?.support_requirements || 'Low auditory stress, visual countdown timer, positive reinforcement tokens.'}</p>
                  </div>
                </div>
              </div>

              {/* Parent Account Details & Contact Form */}
              <div className="clay-card-3d p-6 space-y-5">
                <div className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">🏡</span>
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900">{parentProfile?.display_name || name || 'Elena Miller'}</h3>
                      <span className="text-xs font-bold text-slate-500 font-mono">@{parentProfile?.username || 'parent'}</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                    Verified Parent
                  </span>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Guardian Full Name</label>
                    <input
                      type="text"
                      value={profileForm.display_name}
                      onChange={e => setProfileForm(prev => ({ ...prev, display_name: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Relationship</label>
                    <input
                      type="text"
                      value={profileForm.relationship}
                      onChange={e => setProfileForm(prev => ({ ...prev, relationship: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={e => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Contact Phone</label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={e => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-3d btn-3d-blue w-full py-2.5 rounded-xl font-black text-xs text-white cursor-pointer"
                  >
                    Save Contact Details
                  </button>
                </form>
              </div>
            </div>
            ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Child Login PIN */}
              <div className="clay-card-3d p-6 space-y-4">
                <div className="flex items-center gap-3 border-b pb-4">
                  <span className="text-2xl">🔑</span>
                  <div>
                    <h4 className="font-black text-base text-slate-900">Child Login PIN</h4>
                    <p className="text-xs text-slate-500">Username: <strong className="font-mono text-indigo-700">@{child?.username || 'alex'}</strong></p>
                  </div>
                </div>

                {childPinSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold">{childPinSuccess}</div>
                )}
                {childPinError && (
                  <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-bold">{childPinError}</div>
                )}

                <form onSubmit={handleUpdateChildPin} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">New PIN / Password</label>
                    <input
                      type="text"
                      value={childNewPin}
                      onChange={e => setChildNewPin(e.target.value)}
                      placeholder="e.g. 1234"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Confirm PIN</label>
                    <input
                      type="text"
                      value={childConfirmPin}
                      onChange={e => setChildConfirmPin(e.target.value)}
                      placeholder="Re-enter PIN"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-3d btn-3d-blue w-full py-2.5 rounded-xl font-black text-xs text-white cursor-pointer"
                  >
                    ✓ Update Child PIN
                  </button>
                </form>
              </div>

              {/* Parent Portal Password */}
              <div className="clay-card-3d p-6 space-y-4">
                <div className="flex items-center gap-3 border-b pb-4">
                  <span className="text-2xl">🔐</span>
                  <div>
                    <h4 className="font-black text-base text-slate-900">Parent Portal Password</h4>
                    <p className="text-xs text-slate-500">Keep your caregiver portal access secure.</p>
                  </div>
                </div>

                {parentPasswordSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold">{parentPasswordSuccess}</div>
                )}
                {parentPasswordError && (
                  <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-bold">{parentPasswordError}</div>
                )}

                <form onSubmit={handleUpdateParentPassword} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">New Password</label>
                    <input
                      type="password"
                      value={parentNewPassword}
                      onChange={e => setParentNewPassword(e.target.value)}
                      placeholder="Min 3 characters"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Confirm Password</label>
                    <input
                      type="password"
                      value={parentConfirmPassword}
                      onChange={e => setParentConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-3d btn-3d-amber w-full py-2.5 rounded-xl font-black text-xs text-white cursor-pointer"
                  >
                    ✓ Update Parent Password
                  </button>
                </form>
              </div>
            </div>
            )}
          </div>
        )}

        {/* TAB 5: PRINTABLE REPORT */}
        {activeTab === 'report' && reportData && (
          <div className="clay-card-3d max-w-4xl mx-auto p-10 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-6">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">
                  Individual Student Progress Report
                </span>
                <h1 className="text-2xl font-black text-slate-900 mt-1">{reportData.title}</h1>
                <p className="text-xs text-slate-500 mt-1">Generated: {reportData.generated_at}</p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  onClick={() => switchParentTab('progress')}
                  className="btn-3d btn-3d-slate px-3.5 py-2 rounded-xl text-xs font-black text-slate-700 cursor-pointer"
                >
                  ← Back
                </button>
                <button
                  onClick={() => window.print()}
                  className="btn-3d btn-3d-blue px-4 py-2 rounded-xl text-xs font-black text-white cursor-pointer flex items-center gap-1.5"
                >
                  <span>🖨️</span> Print / Save PDF
                </button>
              </div>
            </div>

            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="font-bold text-slate-400 block">CHILD NAME</span>
                <span className="font-extrabold text-slate-800 text-sm">{reportData.student?.name}</span>
              </div>
              <div>
                <span className="font-bold text-slate-400 block">STUDENT ID</span>
                <span className="font-extrabold text-slate-800 text-sm">{reportData.student?.student_id}</span>
              </div>
              <div>
                <span className="font-bold text-slate-400 block">CLASSROOM</span>
                <span className="font-extrabold text-slate-800 text-sm">{reportData.student?.class}</span>
              </div>
              <div>
                <span className="font-bold text-slate-400 block">TOTAL PRACTICE</span>
                <span className="font-extrabold text-slate-800 text-sm">{reportData.student?.total_minutes} mins</span>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-extrabold text-base text-slate-900">Skill Domain Index</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {Object.entries(reportData.radar_profile || {}).map(([dom, score]: any) => (
                  <div key={dom} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center text-xs font-bold mb-1">
                      <span className="text-slate-700">{dom}</span>
                      <span className="text-indigo-600">{score}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${score}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {Array.isArray(reportData.recommendations) && reportData.recommendations.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-extrabold text-base text-slate-900">AI & Educator Action Recommendations</h3>
                <div className="space-y-2.5">
                  {reportData.recommendations.map((rec: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-xs text-slate-900">{rec.activity}</div>
                        <div className="text-[11px] font-semibold text-indigo-700">{rec.target}</div>
                        <p className="text-xs text-slate-600 mt-1">{rec.rationale}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-white border border-indigo-200 text-indigo-800 shrink-0 self-start sm:self-center">
                        {rec.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs italic leading-relaxed text-center">
              ⚠️ {reportData.disclaimer}
            </div>
          </div>
        )}
          </motion.div>
        </AnimatePresence>
          </>
        )}
      </main>

      <SlideDrawer
        open={notifDrawerOpen}
        onClose={() => setNotifDrawerOpen(false)}
        title="Notifications & Teacher Sync"
        subtitle={unreadNotifCount > 0 ? `${unreadNotifCount} unread updates` : 'All caught up'}
        widthClass="max-w-md"
      >
        <div className="space-y-4">
          {notifications.length > 0 && unreadNotifCount > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleMarkAllParentNotifsRead}
                className="text-xs font-black text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                ✓ Mark all as read
              </button>
            </div>
          )}

          {notifications.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              No updates yet. Teacher approvals and AI coaching alerts will appear here automatically.
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.is_read) handleMarkParentNotifRead(n.id)
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    n.is_read
                      ? 'bg-white border-slate-200/80'
                      : 'bg-indigo-50/80 border-indigo-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-xs text-slate-900">{n.title}</span>
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.body}</p>
                  <div className="text-[10px] font-mono text-slate-400 mt-2">
                    {n.created_at ? new Date(n.created_at).toLocaleString() : 'Recent'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SlideDrawer>
    </div>
  )
}
