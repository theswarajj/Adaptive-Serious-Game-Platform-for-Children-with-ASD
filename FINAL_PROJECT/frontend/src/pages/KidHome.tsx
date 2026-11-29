import { Link, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { useSensoryStore } from '../store/sensoryStore'
import { getGameById } from '../data/games'
import { apiGetStudentAssignments, apiGetStudentProfile } from '../api/client'
import { SkeletonCard, SkeletonCurriculum } from '../components/SkeletonLoader'
import NutmegMascot from '../components/NutmegMascot'
import SquirrelGuideCompanion, { type SquirrelGuideTarget } from '../components/SquirrelGuideCompanion'
import ConfettiBurst from '../components/ConfettiBurst'
import SlideDrawer from '../components/SlideDrawer'
import {
  playMascotChirp,
  playFanfare,
  playTapSound,
  playFilterSelectSound,
  playGameLaunchSound,
  playGentleNudge,
} from '../utils/soundFx'

// Collectible sticker album badges
const STICKER_COLLECTION = [
  { id: 'bubble', title: 'Bubble Popping Ace', emoji: '🎈', desc: 'Popped 15+ bubbles with pinch precision!', unlocked: true, color: 'from-amber-400 to-orange-500' },
  { id: 'star', title: 'Star Gazer Navigator', emoji: '⭐', desc: 'Maintained steady head alignment with the star!', unlocked: true, color: 'from-sky-400 to-blue-500' },
  { id: 'pattern', title: 'Pattern Trail Tracer', emoji: '✏️', desc: 'Traced intricate geometric ribbons smoothly!', unlocked: true, color: 'from-emerald-400 to-teal-500' },
  { id: 'emotion', title: 'Emotion Detective', emoji: '🎭', desc: 'Recognized and mirrored expressive facial clues!', unlocked: true, color: 'from-purple-400 to-indigo-500' },
  { id: 'story', title: 'Nutmeg Storyteller', emoji: '🐿️', desc: 'Described colorful scenes and expanded sentences!', unlocked: true, color: 'from-rose-400 to-pink-500' },
  { id: 'turn', title: 'Turn-Taking Champion', emoji: '🚦', desc: 'Practiced patient reciprocal waiting on green and red!', unlocked: false, color: 'from-slate-400 to-slate-600' },
]

export default function KidHome() {
  const { name, logout, childId } = useAuthStore()
  const {
    calmMode: softTheme,
    largeText,
    soundEnabled,
    toggleCalmMode,
    toggleLargeText,
    toggleSound,
  } = useSensoryStore()
  const navigate = useNavigate()

  const [studentProfile, setStudentProfile] = useState<any>(null)
  const [assignments, setAssignments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Guided Path & Companion Features
  const [viewMode, setViewMode] = useState<'winding' | 'grid'>('winding')
  const [showStickers, setShowStickers] = useState(false)
  const [showComfortDrawer, setShowComfortDrawer] = useState(false)
  const [confettiBurst, setConfettiBurst] = useState(false)

  useEffect(() => {
    const studentTarget = childId || 'STU-1001'
    setLoading(true)
    Promise.allSettled([
      apiGetStudentAssignments(studentTarget),
      apiGetStudentProfile(studentTarget),
    ]).then(([asgRes, profRes]) => {
      if (asgRes.status === 'fulfilled' && Array.isArray(asgRes.value)) {
        setAssignments(asgRes.value)
      }
      if (profRes.status === 'fulfilled') {
        setStudentProfile(profRes.value)
      }
      setLoading(false)
    })
  }, [childId])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const activeAssignment =
    assignments.find(
      (a) => a.status !== 'completed' && (a.is_unlocked === 1 || a.is_unlocked === true)
    ) ||
    assignments.find((a) => a.status !== 'completed') ||
    assignments[0]

  const activeGame = activeAssignment ? getGameById(activeAssignment.game_id) : undefined
  const completedCount = assignments.filter((a) => a.status === 'completed').length
  const progressPercent = assignments.length > 0 ? Math.round((completedCount / assignments.length) * 100) : 0

  const studentFirstName = (studentProfile?.full_name || name || 'Alex').split(' ')[0]

  const squirrelGuideTargets: SquirrelGuideTarget[] = [
    ...(activeGame
      ? [
          {
            id: 'start-quest',
            selector: '[data-guide="start-quest"]',
            label: `Play ${activeGame.name}`,
            message: `Tap the shiny green button to jump into "${activeGame.name}"! I will cheer for you!`,
            icon: activeGame.icon,
          },
        ]
      : []),
    {
      id: 'learning-path',
      selector: '[data-guide="learning-path"]',
      label: 'See Quest Map',
      message: `Here is your step-by-step adventure map! Glows show what's unlocked next.`,
      icon: '🗺️',
    },
    {
      id: 'sticker-album',
      selector: '[data-guide="sticker-album"]',
      label: 'Sticker Album',
      message: `Open your Trophy Cabinet to admire the badges you unlocked!`,
      icon: '🏆',
    },
    {
      id: 'all-missions',
      selector: '[data-guide="all-missions"]',
      label: 'Game Cards',
      message: `Browse all of your teacher-assigned activities in tidy 3D cards!`,
      icon: '🎮',
    },
    {
      id: 'comfort-settings',
      selector: '[data-guide="comfort-settings"]',
      label: 'Calm & Sound',
      message: `Adjust calmer colors, larger text, or playful sound chimes right here.`,
      icon: '🌿',
    },
  ]

  return (
    <div
      className={`min-h-screen relative overflow-hidden transition-colors duration-300 ${
        softTheme
          ? 'calm-theme bg-[#F7F9F6] text-slate-800'
          : 'bg-gradient-to-b from-[#EBF4FF] via-[#F5F8FF] to-[#FFF9E6] text-slate-800'
      } ${largeText ? 'text-lg' : 'text-base'}`}
    >
      <ConfettiBurst active={confettiBurst} count={28} />
      {/* Gentle Floating Magical Background Elements */}
      {!softTheme && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute top-20 right-12 text-5xl animate-float opacity-25">⭐</div>
          <div className="absolute bottom-28 left-8 text-4xl animate-float opacity-20" style={{ animationDelay: '1.2s' }}>🎈</div>
          <div className="absolute top-1/3 left-1/4 text-3xl animate-float opacity-15" style={{ animationDelay: '2.4s' }}>🌟</div>
          <div className="absolute bottom-1/3 right-1/4 text-4xl animate-float opacity-20" style={{ animationDelay: '0.8s' }}>🚀</div>
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-300/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-1/2 -right-32 w-96 h-96 bg-amber-300/20 rounded-full blur-3xl pointer-events-none" />
        </div>
      )}

      {/* ── Tactile 3D Top HUD & Navbar ──────────────────────────────────── */}
      <nav className="sticky top-0 z-40 backdrop-blur-xl bg-white/95 border-b-2 border-slate-200/80 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-2">
          <Link to="/kid" className="flex items-center gap-3 no-underline group">
            <div className="w-11 h-11 bg-gradient-to-tr from-amber-100 via-orange-50 to-sky-100 rounded-2xl flex items-center justify-center shadow-md border-2 border-amber-300 group-hover:scale-105 transition-transform">
              <NutmegMascot mood="happy" size="sm" interactive={false} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-[var(--font-fun)] font-black text-xl sm:text-2xl tracking-tight text-slate-800">
                  SkillSpark
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 hidden sm:inline">
                  Guided Path
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-400 hidden sm:block">
                Nutmeg&apos;s Learning Kingdom
              </span>
            </div>
          </Link>

          {/* Clean Student Top HUD Counters & Essential Comfort Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-50 border-2 border-amber-200 shadow-xs" title="3 Days Streak!">
              <span className="text-lg">🔥</span>
              <span className="font-[var(--font-fun)] font-black text-xs sm:text-sm text-amber-700">3 Days</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-sky-50 border-2 border-sky-200 shadow-xs" title="Stars Earned">
              <span className="text-lg">⭐</span>
              <span className="font-[var(--font-fun)] font-black text-xs sm:text-sm text-sky-700">{studentProfile?.stars_earned ?? 15}</span>
            </div>

            <Link
              to="/kid/games"
              data-guide="all-missions"
              onClick={() => playTapSound()}
              className="btn-3d btn-3d-slate text-xs px-3 py-1.5 font-black text-indigo-700 no-underline hidden sm:inline-flex items-center gap-1"
            >
              <span>🎮</span>
              <span>Games</span>
            </Link>

            <button
              type="button"
              data-guide="comfort-settings"
              onClick={() => {
                playTapSound()
                setShowComfortDrawer(true)
              }}
              title="Calm Mode, Sounds & Font Controls"
              className={`btn-3d text-xs px-3 py-1.5 font-black cursor-pointer flex items-center gap-1.5 ${
                softTheme ? 'btn-3d-teal text-white' : 'btn-3d-slate text-slate-700'
              }`}
            >
              <span>{softTheme ? '🌙' : '🌿'}</span>
              <span className="hidden md:inline">{softTheme ? 'Calm ON' : 'Comfort'}</span>
            </button>

            <button
              onClick={() => {
                playTapSound()
                handleLogout()
              }}
              className="btn-3d btn-3d-slate text-xs font-black text-slate-600 hover:text-rose-600 px-3 py-1.5 cursor-pointer"
            >
              👋 Bye!
            </button>
          </div>
        </div>
      </nav>

      {/* Kid Comfort, Sound & Quick Guide Sliding Drawer */}
      <SlideDrawer
        open={showComfortDrawer}
        onClose={() => setShowComfortDrawer(false)}
        side="right"
        title="Comfort & Play Guide"
        subtitle="Customize sounds, calmer colors, and text size"
        icon="🌿"
      >
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-emerald-50 border-2 border-sky-200/80 flex items-center gap-3.5">
            <NutmegMascot mood="happy" size="sm" onClick={() => playMascotChirp()} />
            <p className="text-xs font-bold text-slate-700 leading-relaxed">
              You are always in control! Turn sound chimes or calm colors on/off whenever you like.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                toggleCalmMode()
              }}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between cursor-pointer transition-all ${
                softTheme ? 'border-teal-400 bg-teal-50/90' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div>
                <div className="font-black text-sm text-slate-900">🌙 Sensory Calm Mode</div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">Softer pastel palette &amp; minimal motion</div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black ${softTheme ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {softTheme ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleSound()
              }}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between cursor-pointer transition-all ${
                soundEnabled ? 'border-sky-400 bg-sky-50/80' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div>
                <div className="font-black text-sm text-slate-900">🔊 Fun Sound Chimes</div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">Gentle musical pops &amp; streak cheers</div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black ${soundEnabled ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {soundEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound()
                toggleLargeText()
              }}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between cursor-pointer transition-all ${
                largeText ? 'border-amber-400 bg-amber-50/80' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div>
                <div className="font-black text-sm text-slate-900">🔤 Large Friendly Text</div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">Easier-to-read larger card typography</div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black ${largeText ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {largeText ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-600">
            <div className="font-black text-slate-800 uppercase tracking-wider text-[11px]">
              🎮 Quick Play Tips
            </div>
            <p className="font-medium leading-relaxed">
              • Click any glowing <strong>START!</strong> stepping stone to launch your quest.<br />
              • You can always use the camera, your voice, or simply tap cards directly on screen.<br />
              • Tap <strong>☕ Take a Break</strong> inside any game whenever you want to breathe and pause.
            </p>
          </div>

          <Link
            to="/kid/games"
            onClick={() => {
              playTapSound()
              setShowComfortDrawer(false)
            }}
            className="btn-3d btn-3d-blue w-full py-3 text-xs font-black text-white no-underline"
          >
            📚 View All My Assigned Quests
          </Link>
        </div>
      </SlideDrawer>

      <div className="max-w-5xl mx-auto px-6 py-8 relative z-10 space-y-8">
        {/* ── Student Hero Card with Claymorphism & 3D Badges ────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="clay-card p-7 md:p-8 relative overflow-hidden"
          style={{
            background: softTheme
              ? 'linear-gradient(135deg, #F4F7F4 0%, #EBF0EA 100%)'
              : 'linear-gradient(135deg, #E0F2FE 0%, #EDE9FE 50%, #FEF3C7 100%)',
          }}
        >
          <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
            {/* Animated Avatar Circle with 3D Border */}
            <div className="relative">
              <div className="w-24 h-24 md:w-28 md:h-28 bg-white rounded-3xl flex items-center justify-center text-5xl md:text-6xl shadow-xl border-4 border-amber-300 animate-bounceIn shrink-0">
                {studentProfile?.avatar === 'girl-1' ? '👧' : '👦'}
              </div>
              <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white rounded-full p-1 text-sm shadow-md border-2 border-white">
                ✨
              </div>
            </div>

            {/* Student Info & Learning Focus */}
            <div className="text-center md:text-left space-y-2 flex-1">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                <h1 className="text-3xl md:text-4xl font-black font-[var(--font-fun)] text-slate-800 tracking-tight">
                  Hi, {studentProfile?.full_name || name || 'Alex'}!
                </h1>
                <span className="px-3.5 py-1 rounded-full text-xs font-black bg-indigo-600 text-white shadow-sm font-mono tracking-wider border border-indigo-400">
                  ID: {studentProfile?.student_id || childId || 'STU-1001'}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-amber-950 shadow-xs border border-amber-500">
                  Level 3 Adventurer 🌟
                </span>
              </div>
              <p className="text-slate-600 text-sm font-medium">
                Room: <span className="font-bold text-slate-800">{studentProfile?.class_name || 'Sunflower Room'}</span> • Lead Educator:{' '}
                <span className="font-bold text-emerald-700">{studentProfile?.teacher_name || 'Ms. Sarah Wilson'}</span>
              </p>

              {/* Today's Learning Objective Focus Card */}
              <div className="mt-3 p-4 bg-white/85 backdrop-blur-md rounded-2xl border-2 border-amber-200/90 text-xs text-slate-700 shadow-xs flex items-start gap-3">
                <span className="text-2xl shrink-0 animate-bounce">🎯</span>
                <div>
                  <span className="font-black text-amber-900 uppercase tracking-wider text-[11px] block">
                    Your Tailored Skill Focus for Today:
                  </span>
                  <p className="font-semibold text-slate-800 mt-0.5 leading-relaxed">
                    {studentProfile?.learning_objectives ||
                      'Develop joint attention, practice reciprocal waiting, and build expressive speech communication.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Trophy Cabinet & Sticker Album Action Button */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              <button
                data-guide="sticker-album"
                onClick={() => {
                  playFanfare()
                  setConfettiBurst(true)
                  setShowStickers(true)
                  setTimeout(() => setConfettiBurst(false), 1100)
                }}
                className="btn-3d btn-3d-amber px-5 py-3 rounded-2xl font-black text-sm text-amber-950 flex items-center gap-2 shadow-md cursor-pointer"
              >
                <span>🏆</span>
                <span>Sticker Album</span>
                <span className="px-2 py-0.5 rounded-full bg-white text-amber-900 text-xs font-black">5/6</span>
              </button>
              <div className="text-center text-xs font-bold text-slate-500">
                <span>{completedCount} of {assignments.length} Quests Mastered</span>
              </div>
            </div>
          </div>

          {/* Interactive Quest Progress Bar with Glossy Highlight */}
          <div className="mt-6 pt-5 border-t border-slate-200/60">
            <div className="flex items-center justify-between text-xs font-black text-slate-700 mb-2">
              <span className="flex items-center gap-1.5">
                <span>🚀 Quest Path Progress</span>
                <span className="text-indigo-600">({progressPercent}%)</span>
              </span>
              <span>{completedCount} of {assignments.length} Adventures Mastered</span>
            </div>
            <div className="w-full h-4 bg-white/90 rounded-full p-0.5 border border-slate-200 overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500 transition-all duration-700 relative"
                style={{ width: `${Math.max(6, progressPercent)}%` }}
              >
                <div className="absolute inset-0 bg-white/25 rounded-full animate-pulse" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Active Mission Banner ────────────────────────────────────────── */}
        {loading ? (
          <SkeletonCard count={1} />
        ) : activeAssignment && activeGame ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="p-7 md:p-8 bg-gradient-to-r from-emerald-500 via-teal-600 to-cyan-600 text-white rounded-3xl shadow-xl relative overflow-hidden border-3 border-emerald-300/40"
          >
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-3xl bg-white text-5xl flex items-center justify-center shadow-xl border-4 border-amber-300 animate-bounce shrink-0">
                  {activeGame.icon}
                </div>
                <div>
                  <div className="inline-flex items-center gap-2 bg-black/20 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider mb-2">
                    <span className="text-amber-300">⭐</span>
                    <span>Next Up • Step #{activeAssignment.sequence_order || 1}</span>
                  </div>
                  <h2 className="text-2xl md:text-3xl font-black font-[var(--font-fun)] tracking-tight">
                    {activeGame.name}
                  </h2>
                  <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-xl leading-relaxed font-medium">
                    {activeGame.description}
                  </p>
                </div>
              </div>

              <Link
                to={`/kid/games/${activeGame.id}`}
                data-guide="start-quest"
                onClick={() => playGameLaunchSound(activeGame.level)}
                className="btn-3d btn-3d-amber text-lg px-8 py-4 text-amber-950 no-underline shrink-0 flex items-center gap-3 shadow-lg active:scale-95 transition-transform"
              >
                <span>▶ Start Adventure!</span>
                <span className="text-2xl animate-float">🚀</span>
              </Link>
            </div>
          </motion.div>
        ) : null}

        {/* ── Winding Stepping Stone Learning Path ───────────────────────── */}
        <div data-guide="learning-path" className="clay-card-3d p-6 md:p-10 relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-[var(--font-fun)] font-black text-2xl flex items-center gap-2 text-slate-800">
                <span>🗺️ My Learning Adventure Path</span>
                <span className="text-xs font-black px-3 py-1 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
                  {completedCount} of {assignments.length} Done
                </span>
              </h3>
              <p className="text-xs font-bold text-slate-400 mt-1">
                Step-by-step sequential quest map curated by your educator
              </p>
            </div>

            {/* View Mode Toggle: Winding Path vs Cards Grid */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
              <button
                onClick={() => {
                  playFilterSelectSound()
                  setViewMode('winding')
                }}
                className={`btn-3d text-xs px-3 py-1.5 font-black cursor-pointer ${
                  viewMode === 'winding' ? 'btn-3d-blue text-white' : 'btn-3d-slate text-slate-600'
                }`}
              >
                <span>🗺️ Winding Path</span>
              </button>
              <button
                onClick={() => {
                  playFilterSelectSound()
                  setViewMode('grid')
                }}
                className={`btn-3d text-xs px-3 py-1.5 font-black cursor-pointer ${
                  viewMode === 'grid' ? 'btn-3d-blue text-white' : 'btn-3d-slate text-slate-600'
                }`}
              >
                <span>📋 Cards</span>
              </button>
            </div>
          </div>

          {loading ? (
            <SkeletonCurriculum count={4} />
          ) : assignments.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-sm font-semibold bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              No assignments loaded. Please check with your teacher.
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {viewMode === 'winding' ? (
                /* Winding Stepping Stones View */
                <motion.div
                  key="kid-view-winding"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22 }}
                  className="relative py-6 max-w-md mx-auto flex flex-col items-center"
                >
              {assignments.map((asg, idx) => {
                const g = getGameById(asg.game_id)
                const isCompleted = asg.status === 'completed'
                const isCurrent = asg.id === activeAssignment?.id
                const isPlayable = isCompleted || isCurrent || asg.is_unlocked === 1

                // S-curve lateral offsets: 0 = center, 1 = left, 2 = center, 3 = right
                const offsetPattern = [0, -50, 0, 50]
                const xOffset = offsetPattern[idx % 4]

                return (
                  <div
                    key={asg.id || idx}
                    className="relative flex flex-col items-center my-4"
                    style={{ transform: `translateX(${xOffset}px)` }}
                  >
                    {/* Path connector line to previous node */}
                    {idx > 0 && (
                      <div
                        className="w-1.5 h-10 border-l-4 border-dashed mb-1"
                        style={{
                          borderColor: isCompleted || isCurrent ? '#10B981' : '#CBD5E1',
                        }}
                      />
                    )}

                    {/* Active Mission Mascot Crown & Tooltip */}
                    {isCurrent && (
                      <div className="absolute -top-11 z-20 animate-bounce flex flex-col items-center pointer-events-none">
                        <span className="text-2xl drop-shadow-md">👑</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-amber-950 shadow-md border border-amber-300">
                          START!
                        </span>
                      </div>
                    )}

                    {/* Stepping Stone Node Button */}
                    <div className="relative flex items-center justify-center">
                      {/* Pulsing Ring for current quest */}
                      {isCurrent && (
                        <div className="absolute -inset-2 rounded-full border-4 border-sky-400 duo-pulse-ring pointer-events-none" />
                      )}

                      {isPlayable && g ? (
                        <Link
                          to={`/kid/games/${g.id}`}
                          onClick={() => playGameLaunchSound(g.level)}
                          className={`w-20 h-20 rounded-full flex flex-col items-center justify-center text-3xl shadow-lg transition-transform duo-step-node active:scale-90 no-underline ${
                            isCompleted
                              ? 'btn-3d btn-3d-green text-white'
                              : isCurrent
                              ? 'btn-3d btn-3d-blue text-white shadow-blue-400/50'
                              : 'btn-3d btn-3d-slate text-slate-700'
                          }`}
                        >
                          <span>{isCompleted ? '⭐' : g.icon}</span>
                          <span className="text-[10px] font-black mt-0.5">#{asg.sequence_order || idx + 1}</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => playGentleNudge()}
                          title="Finish earlier steps first!"
                          className="w-18 h-18 rounded-full bg-slate-200 hover:bg-slate-300/70 active:scale-95 transition-transform border-4 border-slate-300 flex flex-col items-center justify-center text-slate-400 shadow-inner cursor-pointer"
                        >
                          <span className="text-xl">🔒</span>
                          <span className="text-[9px] font-black">#{asg.sequence_order || idx + 1}</span>
                        </button>
                      )}
                    </div>

                    {/* Node Title & Status */}
                    <div className="mt-2 text-center max-w-[140px]">
                      <div className="font-[var(--font-fun)] font-black text-xs text-slate-800 leading-tight">
                        {g?.name || asg.game_id}
                      </div>
                      <div className="text-[10px] font-bold mt-0.5">
                        {isCompleted ? (
                          <span className="text-emerald-700">✓ Mastered</span>
                        ) : isCurrent ? (
                          <span className="text-blue-700 font-extrabold animate-pulse">Current Quest</span>
                        ) : (
                          <span className="text-slate-400">Locked</span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
                </motion.div>
              ) : (
                /* Cards View */
                <motion.div
                  key="kid-view-grid"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22 }}
                  className="grid sm:grid-cols-2 md:grid-cols-3 gap-4"
                >
              {assignments.map((asg, idx) => {
                const g = getGameById(asg.game_id)
                const isCompleted = asg.status === 'completed'
                const isCurrent = asg.id === activeAssignment?.id
                const isPlayable = isCompleted || isCurrent || asg.is_unlocked === 1

                return (
                  <motion.div
                    key={asg.id || idx}
                    whileHover={{ scale: isPlayable ? 1.02 : 1 }}
                    className={`flex items-center gap-3.5 p-4 rounded-3xl border-2 transition-all shadow-xs ${
                      isCompleted
                        ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                        : isCurrent
                        ? 'bg-blue-50/95 border-blue-400 ring-4 ring-blue-200/60 shadow-md'
                        : 'bg-slate-50/80 border-slate-200 text-slate-400 opacity-80'
                    }`}
                  >
                    <div className="w-13 h-13 rounded-2xl bg-white flex items-center justify-center text-3xl shadow-sm border border-slate-200 shrink-0">
                      {isCompleted ? '✅' : g?.icon || '🎮'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Step #{asg.sequence_order || idx + 1}
                      </div>
                      <div className="font-[var(--font-fun)] font-black text-base truncate text-slate-800">
                        {g?.name || asg.game_id}
                      </div>
                      <div className="text-[11px] font-bold capitalize mt-0.5">
                        {isCompleted ? (
                          <span className="text-emerald-700">Completed ⭐</span>
                        ) : isCurrent ? (
                          <span className="text-blue-700 font-extrabold animate-pulse">Active Mission 🎯</span>
                        ) : (
                          <span className="text-slate-400">Locked 🔒</span>
                        )}
                      </div>
                    </div>

                    {isCompleted ? (
                      <Link
                        to={`/kid/games/${g?.id || asg.game_id}`}
                        onClick={() => playGameLaunchSound(g?.level || 1)}
                        className="btn-3d btn-3d-slate text-xs px-3 py-1.5 text-emerald-700 no-underline shrink-0 active:scale-95 transition-transform"
                        title="Replay for fun and extra stars"
                      >
                        ⭐ Replay
                      </Link>
                    ) : isPlayable && g ? (
                      <Link
                        to={`/kid/games/${g.id}`}
                        onClick={() => playGameLaunchSound(g.level)}
                        className="btn-3d btn-3d-blue text-xs px-3.5 py-1.5 text-white no-underline shrink-0 active:scale-95 transition-transform"
                      >
                        ▶ Play
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => playGentleNudge()}
                        className="text-xs font-black text-slate-400 px-3 py-1.5 rounded-xl bg-slate-200/80 hover:bg-slate-300/80 active:scale-95 transition-transform shrink-0 cursor-pointer"
                      >
                        🔒 Locked
                      </button>
                    )}
                  </motion.div>
                )
              })}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* ── Roaming, Hiding & Guiding Squirrel Companion ────────────── */}
      <SquirrelGuideCompanion
        studentName={studentFirstName}
        guideTargets={squirrelGuideTargets}
      />

      {/* ── Sticker Album & Trophy Cabinet Modal ─────────────────────────── */}
      <AnimatePresence>
        {showStickers && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="clay-card p-6 sm:p-8 max-w-2xl w-full bg-white rounded-3xl shadow-2xl border-4 border-amber-300 space-y-6 relative"
            >
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">🏆</span>
                  <div>
                    <h2 className="text-2xl font-black font-[var(--font-fun)] text-slate-900">
                      Alex's Sticker Album & Badges
                    </h2>
                    <p className="text-xs text-slate-500 font-bold">
                      Earned by completing teacher-assigned practice milestones
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowStickers(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-black flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Grid of 6 Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {STICKER_COLLECTION.map((badge) => (
                  <div
                    key={badge.id}
                    className={`p-4 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-between gap-2 ${
                      badge.unlocked
                        ? 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-300 shadow-sm'
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div
                      className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-md border-2 border-white bg-gradient-to-tr ${badge.color}`}
                    >
                      {badge.unlocked ? badge.emoji : '🔒'}
                    </div>
                    <div>
                      <h4 className="font-[var(--font-fun)] font-black text-xs text-slate-800">
                        {badge.title}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-medium leading-tight mt-1">
                        {badge.desc}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                        badge.unlocked
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {badge.unlocked ? '✓ Unlocked' : 'Locked'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => {
                    playFanfare()
                    setShowStickers(false)
                  }}
                  className="btn-3d btn-3d-blue px-6 py-2.5 rounded-xl font-black text-xs text-white cursor-pointer"
                >
                  Awesome! Back to Quests →
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
