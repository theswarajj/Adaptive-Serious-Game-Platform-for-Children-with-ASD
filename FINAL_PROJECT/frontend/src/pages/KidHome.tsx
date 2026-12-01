import { Link, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Flame,
  Star,
  Gamepad2,
  SlidersHorizontal,
  Trophy,
  Play,
  Map,
  LayoutGrid,
  Lock,
  LogOut,
  CheckCircle2,
  X,
  Wind,
  Pencil,
  Award,
} from 'lucide-react'
import { getAccountProfileKey, useAuthStore } from '../store/authStore'
import { useSensoryStore } from '../store/sensoryStore'
import { getGameById } from '../data/games'
import { apiGetStudentAssignments, apiGetStudentProfile } from '../api/client'
import { SkeletonCard, SkeletonCurriculum } from '../components/SkeletonLoader'
import NutmegMascot from '../components/NutmegMascot'
import PremiumGameCard from '../components/PremiumGameCard'
import SquirrelGuideCompanion, { type SquirrelGuideTarget } from '../components/SquirrelGuideCompanion'
import ConfettiBurst from '../components/ConfettiBurst'
import SlideDrawer from '../components/SlideDrawer'
import CalmBreatherModal from '../components/CalmBreatherModal'
import UserAvatar from '../components/UserAvatar'
import ProfileSettingsModal from '../components/ProfileSettingsModal'
import {
  AmbientAuroraBg,
  AnimatedCounter,
  FloatingPageDock,
  GlassButton3D,
  GlassLink3D,
  RadialProgressRing,
  TiltCard3D,
} from '../components/PremiumMotion'
import {
  playMascotChirp,
  playFanfare,
  playTapSound,
  playGameLaunchSound,
  playGentleNudge,
} from '../utils/soundFx'

const STICKER_COLLECTION = [
  { id: 'bubble', title: 'Bubble Popping Ace', emoji: '🎈', desc: 'Popped 15+ bubbles with precision.', unlocked: true, color: 'from-amber-400 to-orange-500' },
  { id: 'star', title: 'Star Gazer Navigator', emoji: '⭐', desc: 'Sustained smooth head tracking.', unlocked: true, color: 'from-sky-400 to-blue-500' },
  { id: 'pattern', title: 'Pattern Trail Tracer', emoji: '✏️', desc: 'Traced shape ribbons smoothly.', unlocked: true, color: 'from-emerald-400 to-teal-500' },
  { id: 'emotion', title: 'Emotion Detective', emoji: '🎭', desc: 'Mirrored expressive facial clues.', unlocked: true, color: 'from-purple-400 to-indigo-500' },
  { id: 'story', title: 'Nutmeg Storyteller', emoji: '🐿️', desc: 'Described lively scenes clearly.', unlocked: true, color: 'from-rose-400 to-pink-500' },
  { id: 'turn', title: 'Turn-Taking Champion', emoji: '🚦', desc: 'Practiced calm green-light turns.', unlocked: false, color: 'from-slate-400 to-slate-500' },
]

export default function KidHome() {
  const {
    name,
    logout,
    childId,
    userId,
    username,
    profiles,
    bandCertificates,
    schoolName: globalSchoolName,
    teacherName: globalTeacherName,
  } = useAuthStore()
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
  const [viewMode, setViewMode] = useState<'winding' | 'grid'>('winding')
  const [showStickers, setShowStickers] = useState(false)
  const [showComfortDrawer, setShowComfortDrawer] = useState(false)
  const [showBreather, setShowBreather] = useState(false)
  const [showProfileModal, setShowProfileModal] = useState(false)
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
  const kidProfileKey = getAccountProfileKey('kid', userId, studentProfile?.student_id || childId, username)
  const kidCustom = profiles[kidProfileKey] || {}
  const kidFullName = kidCustom.displayName || studentProfile?.full_name || name || 'Alex Miller'
  const studentFirstName = kidFullName.split(' ')[0]
  const kidAvatar = kidCustom.avatar || studentProfile?.avatar || 'preset:boy'
  const kidClassName = kidCustom.className || studentProfile?.class_name || 'Sunflower Room'
  const kidSchoolName =
    kidCustom.schoolName || studentProfile?.school_name || globalSchoolName || 'SkillSpark Inclusive Learning Academy'
  const kidTeacherName =
    kidCustom.teacherName || studentProfile?.teacher_name || globalTeacherName || 'Ms. Sarah Wilson (Lead Special Educator)'
  const kidBio = kidCustom.bio || 'Ready for your next quest'
  const sid = studentProfile?.student_id || childId || 'STU-1001'
  const earnedBand =
    bandCertificates[sid]?.teacherFinalBand ??
    studentProfile?.band_certificate?.teacher_final_band ??
    null

  const squirrelGuideTargets: SquirrelGuideTarget[] = [
    ...(activeGame
      ? [
        {
          id: 'start-quest',
          selector: '[data-guide="start-quest"]',
          label: `Play ${activeGame.name}`,
          message: `Tap "Start Adventure" to jump into "${activeGame.name}"!`,
          icon: activeGame.icon,
        },
      ]
      : []),
    {
      id: 'learning-path',
      selector: '[data-guide="learning-path"]',
      label: 'Quest Map',
      message: 'Follow the stepping stones one quest at a time.',
      icon: '🗺️',
    },
    {
      id: 'sticker-album',
      selector: '[data-guide="sticker-album"]',
      label: 'Stickers',
      message: 'Open your Trophy Cabinet to view unlocked stickers!',
      icon: '🏆',
    },
    {
      id: 'all-missions',
      selector: '[data-guide="all-missions"]',
      label: 'All Games',
      message: 'Browse all of your assigned activities in one place.',
      icon: '🎮',
    },
    {
      id: 'comfort-settings',
      selector: '[data-guide="comfort-settings"]',
      label: 'Calm Controls',
      message: 'Adjust calmer colors, larger text, or gentle audio anytime.',
      icon: '🌿',
    },
  ]

  return (
    <div
      className={`min-h-screen relative overflow-x-clip transition-colors duration-300 ${softTheme ? 'calm-theme bg-[#F4F7F3] text-slate-800' : 'hero-mesh-bg text-slate-900'
        } ${largeText ? 'text-lg' : 'text-base'}`}
    >
      <AmbientAuroraBg />
      <ConfettiBurst active={confettiBurst} count={28} />

      {/* ── Floating Liquid-Glass Kid HUD Bar ────────────────────────────── */}
      <div className="sticky top-0 z-40 px-3 sm:px-6 pt-3 pointer-events-none">
        <nav className="max-w-5xl mx-auto rounded-2xl glass-surface px-4 h-16 flex items-center justify-between gap-2 pointer-events-auto">
          <Link to="/kid" className="flex items-center gap-2.5 no-underline">
            <div className="w-10 h-10 rounded-xl glass-pill flex items-center justify-center">
              <NutmegMascot mood="happy" size="sm" interactive={false} />
            </div>
            <div>
              <span className="font-[var(--font-display)] font-bold text-xl text-slate-900">
                Skill<span className="text-[#58CC02]">Spark</span>
              </span>
              <span className="hidden sm:block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Explorer Map
              </span>
            </div>
          </Link>

          {/* Essential HUD Stats & Comfort Controls */}
          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/12 border border-amber-300/60 text-amber-800"
              title="Daily Streak"
            >
              <Flame className="w-4 h-4 text-[#FF9600] fill-[#FF9600]" />
              <span className="font-[var(--font-display)] font-bold text-xs tabular-nums">3d</span>
            </div>

            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/12 border border-sky-300/60 text-sky-800"
              title="Stars Earned"
            >
              <Star className="w-4 h-4 text-[#1CB0F6] fill-[#1CB0F6]" />
              <AnimatedCounter
                value={studentProfile?.stars_earned ?? 15}
                className="font-[var(--font-display)] font-bold text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                playTapSound()
                setShowBreather(true)
              }}
              title="20s Calm Breather"
              className="px-3 py-1.5 rounded-xl glass-pill hover:bg-white text-teal-800 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition-all"
            >
              <Wind className="w-3.5 h-3.5 text-teal-600" />
              <span className="hidden md:inline">Breather</span>
            </button>

            <GlassLink3D
              to="/kid/games"
              variant="frosted"
              className="hidden sm:inline-flex px-3 py-1.5 text-xs"
            >
              <Gamepad2 className="w-4 h-4 text-[#1CB0F6]" />
              <span>Library</span>
            </GlassLink3D>

            <button
              type="button"
              data-guide="comfort-settings"
              onClick={() => {
                playTapSound()
                setShowComfortDrawer(true)
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 border transition-all ${softTheme
                ? 'bg-teal-500/15 border-teal-400/60 text-teal-800'
                : 'glass-pill hover:bg-white text-slate-700'
                }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{softTheme ? 'Calm ON' : 'Comfort'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound()
                setShowProfileModal(true)
              }}
              title="Edit Profile & Display Picture"
              className="px-2.5 py-1.5 rounded-xl glass-pill hover:bg-white text-slate-700 text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition-all"
            >
              <UserAvatar avatar={kidAvatar} name={kidFullName} size="xs" />
              <span className="hidden lg:inline">DP &amp; Profile</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound()
                handleLogout()
              }}
              aria-label="Sign out"
              className="p-2 rounded-xl glass-pill hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </nav>
      </div>

      {/* Comfort & Play Controls Drawer */}
      <SlideDrawer
        open={showComfortDrawer}
        onClose={() => setShowComfortDrawer(false)}
        side="right"
        title="Comfort Controls"
        subtitle="Adjust colors, sounds & font size anytime"
        icon="🌿"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl glass-surface flex items-center gap-3.5">
            <NutmegMascot mood="happy" size="sm" onClick={() => playMascotChirp()} />
            <p className="text-xs font-medium text-slate-600 leading-relaxed">
              Customize how SkillSpark looks and sounds whenever you want.
            </p>
          </div>

          {[
            {
              title: 'Sensory Calm Colors',
              desc: 'Softer pastel tones with zero decorative motion',
              on: softTheme,
              action: toggleCalmMode,
              activeCls: 'border-teal-400 bg-teal-50/80',
              pillCls: 'bg-teal-600 text-white',
            },
            {
              title: 'Gentle Sound Effects',
              desc: 'Soft chimes & positive celebration audio',
              on: soundEnabled,
              action: toggleSound,
              activeCls: 'border-sky-400 bg-sky-50/80',
              pillCls: 'bg-[#1CB0F6] text-white',
            },
            {
              title: 'Larger Friendly Text',
              desc: 'Extra-clear typography on cards',
              on: largeText,
              action: () => {
                playTapSound()
                toggleLargeText()
              },
              activeCls: 'border-amber-400 bg-amber-50/80',
              pillCls: 'bg-[#FF9600] text-white',
            },
          ].map((ctrl) => (
            <button
              key={ctrl.title}
              type="button"
              onClick={ctrl.action}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between cursor-pointer transition-all ${ctrl.on ? ctrl.activeCls : 'border-slate-200 bg-white/80 hover:bg-white'
                }`}
            >
              <div>
                <div className="font-[var(--font-display)] font-bold text-sm text-slate-900">
                  {ctrl.title}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{ctrl.desc}</div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${ctrl.on ? ctrl.pillCls : 'bg-slate-200 text-slate-600'
                  }`}
              >
                {ctrl.on ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              playTapSound()
              setShowComfortDrawer(false)
              setShowBreather(true)
            }}
            className="w-full p-4 rounded-2xl border-2 border-teal-300/80 bg-teal-50/70 hover:bg-teal-50 text-left flex items-center justify-between cursor-pointer transition-all"
          >
            <div>
              <div className="font-[var(--font-display)] font-bold text-sm text-teal-950">
                20-Second Calm Breather
              </div>
              <div className="text-xs text-teal-700 mt-0.5">Guided 4-2-4 glass halo reset</div>
            </div>
            <Wind className="w-5 h-5 text-teal-600 shrink-0" />
          </button>

          <GlassLink3D
            to="/kid/games"
            data-guide="all-missions"
            variant="blue"
            onClick={() => setShowComfortDrawer(false)}
            className="w-full py-3 text-xs uppercase tracking-wider"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Open Assigned Library</span>
          </GlassLink3D>
        </div>
      </SlideDrawer>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7 relative z-10 space-y-6">
        {/* ── Essential Student Hero Strip ───────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38 }}
          className="glass-surface-elevated p-6 sm:p-7"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  playTapSound()
                  setShowProfileModal(true)
                }}
                title="Change Display Picture & Name"
                className="relative group cursor-pointer bg-transparent border-0 p-0"
              >
                <RadialProgressRing percent={progressPercent} size={88} strokeWidth={5} colorHex="#58CC02">
                  <UserAvatar avatar={kidAvatar} name={kidFullName} size="lg" />
                </RadialProgressRing>
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-600 group-hover:text-[#1CB0F6]">
                  <Pencil className="w-3 h-3" />
                </span>
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-[var(--font-display)] font-bold text-2xl sm:text-3xl text-slate-900">
                    Hi, {studentFirstName}!
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-500/12 text-indigo-700 border border-indigo-200">
                    {studentProfile?.student_id || childId || 'STU-1001'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                  {kidSchoolName} • {kidClassName} • Teacher: {kidTeacherName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
              {earnedBand !== null && (
                <div
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-amber-300 border border-amber-400/50 shadow-sm text-xs font-bold"
                  title="Official Educator-Certified Performance Band"
                >
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="tabular-nums">Band {Number(earnedBand).toFixed(1)} / 10</span>
                </div>
              )}

              <GlassButton3D
                variant="amber"
                onClick={() => {
                  playFanfare()
                  setConfettiBurst(true)
                  setShowStickers(true)
                  window.setTimeout(() => setConfettiBurst(false), 1100)
                }}
                className="px-4 py-2.5 text-xs"
              >
                <Trophy className="w-4 h-4" />
                <span>Stickers</span>
                <span
                  data-guide="sticker-album"
                  className="px-2 py-0.5 rounded-full bg-white/90 text-amber-900 text-[11px] font-bold tabular-nums"
                >
                  5/6
                </span>
              </GlassButton3D>
            </div>
          </div>

          {/* Clean Progress Meter */}
          <div className="mt-5 pt-4 border-t border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600">
              <span>Quest Progress</span>
              <span className="tabular-nums text-emerald-700">
                {completedCount} of {assignments.length} mastered ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden p-0.5">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#58CC02] to-[#1CB0F6]"
                animate={{ width: `${Math.max(6, progressPercent)}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
              />
            </div>
          </div>
        </motion.div>

        {/* ── Up Next Spotlight Mission ──────────────────────────────────── */}
        {loading ? (
          <SkeletonCard count={1} />
        ) : activeAssignment && activeGame ? (
          <TiltCard3D intensity={4} glowColor="rgba(88, 204, 2, 0.2)" className="p-6 sm:p-7">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-18 h-18 rounded-3xl bg-gradient-to-br from-emerald-50 to-sky-50 border-2 border-emerald-200 flex items-center justify-center text-4xl shrink-0">
                  {activeGame.icon}
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-800 mb-1.5">
                    Up Next • Step #{activeAssignment.sequence_order || 1}
                  </span>
                  <h2 className="font-[var(--font-display)] font-bold text-2xl sm:text-3xl text-slate-900">
                    {activeGame.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium line-clamp-1 mt-0.5">
                    {activeGame.description}
                  </p>
                </div>
              </div>

              <div data-guide="start-quest" className="shrink-0">
                <GlassLink3D
                  to={`/kid/games/${activeGame.id}`}
                  variant="green"
                  onClick={() => playGameLaunchSound(activeGame.level)}
                  className="w-full md:w-auto px-7 py-4 text-base"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Play Now</span>
                </GlassLink3D>
              </div>
            </div>
          </TiltCard3D>
        ) : null}

        {/* ── Quest Map & Page Mode Selector ─────────────────────────────── */}
        <div data-guide="learning-path" className="glass-surface-elevated p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/70">
            <div>
              <h3 className="font-[var(--font-display)] font-bold text-2xl text-slate-900">
                Your Adventure Path
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Complete one stepping stone to unlock the next.
              </p>
            </div>

            <FloatingPageDock<'winding' | 'grid'>
              layoutId="kid-view-dock"
              activeId={viewMode}
              onChange={setViewMode}
              items={[
                { id: 'winding', label: 'Path Map', icon: <Map className="w-3.5 h-3.5" /> },
                { id: 'grid', label: 'Cards', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
              ]}
            />
          </div>

          {loading ? (
            <SkeletonCurriculum count={4} />
          ) : assignments.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-sm font-medium bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
              No quests assigned yet. Check back with your teacher soon.
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {viewMode === 'winding' ? (
                <motion.div
                  key="kid-path"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.2 }}
                  className="py-5 max-w-md mx-auto flex flex-col items-center"
                >
                  {assignments.map((asg, idx) => {
                    const g = getGameById(asg.game_id)
                    const isCompleted = asg.status === 'completed'
                    const isCurrent = asg.id === activeAssignment?.id
                    const isPlayable = isCompleted || isCurrent || asg.is_unlocked === 1
                    const offsetPattern = [0, -48, 0, 48]
                    const xOffset = offsetPattern[idx % 4]
                    const prevXOffset = idx > 0 ? offsetPattern[(idx - 1) % 4] : 0
                    const svgCenter = 110
                    const x1 = svgCenter + prevXOffset
                    const x2 = svgCenter + xOffset
                    const strokeColor = isCompleted || isCurrent ? '#58CC02' : '#CBD5E1'

                    return (
                      <div key={asg.id || idx} className="w-full flex flex-col items-center">
                        {idx > 0 && (
                          <svg
                            width={220}
                            height={44}
                            viewBox="0 0 220 44"
                            className="overflow-visible pointer-events-none my-0.5"
                            aria-hidden
                          >
                            <path
                              d={`M ${x1} 2 C ${x1} 22, ${x2} 22, ${x2} 42`}
                              fill="none"
                              stroke={strokeColor}
                              strokeOpacity={isCompleted || isCurrent ? 0.32 : 0.45}
                              strokeWidth={5}
                              strokeLinecap="round"
                            />
                            <path
                              d={`M ${x1} 2 C ${x1} 22, ${x2} 22, ${x2} 42`}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={3}
                              strokeLinecap="round"
                              strokeDasharray="6 6"
                              className={!softTheme && (isCompleted || isCurrent) ? 'animate-flow-dash' : ''}
                            />
                          </svg>
                        )}

                        <div
                          className="relative flex flex-col items-center my-2"
                          style={{ transform: `translateX(${xOffset}px)` }}
                        >
                          {isCurrent && (
                            <div className="mb-2 px-3 py-0.5 rounded-full bg-[#FF9600] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm animate-bounce">
                              Next Step
                            </div>
                          )}

                          <div className="relative flex items-center justify-center">
                            {isCurrent && (
                              <div className="absolute -inset-2.5 rounded-full border-4 border-[#1CB0F6]/50 duo-pulse-ring pointer-events-none" />
                            )}

                            {isPlayable && g ? (
                              <Link
                                to={`/kid/games/${g.id}`}
                                onClick={() => playGameLaunchSound(g.level)}
                                className={`w-20 h-20 rounded-full flex flex-col items-center justify-center text-3xl no-underline duo-step-node glass-btn-3d ${isCompleted
                                  ? 'glass-btn-green'
                                  : isCurrent
                                    ? 'glass-btn-blue'
                                    : 'glass-btn-frosted'
                                  }`}
                              >
                                <span>{isCompleted ? '⭐' : g.icon}</span>
                                <span className="text-[10px] font-mono font-bold mt-0.5 tabular-nums">
                                  #{asg.sequence_order || idx + 1}
                                </span>
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={() => playGentleNudge()}
                                title="Finish the earlier step first"
                                className="w-18 h-18 rounded-full bg-slate-100 border-2 border-slate-200 flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-200/70 transition-colors"
                              >
                                <Lock className="w-5 h-5" />
                                <span className="text-[10px] font-mono font-bold mt-0.5 tabular-nums">
                                  #{asg.sequence_order || idx + 1}
                                </span>
                              </button>
                            )}
                          </div>

                          <div className="mt-2 text-center max-w-[140px]">
                            <div className="font-[var(--font-display)] font-bold text-xs text-slate-900 leading-tight">
                              {g?.name || asg.game_id}
                            </div>
                            <div className="text-[11px] font-semibold mt-0.5">
                              {isCompleted ? (
                                <span className="text-[#58CC02]">Mastered</span>
                              ) : isCurrent ? (
                                <span className="text-[#1CB0F6]">Ready</span>
                              ) : (
                                <span className="text-slate-400">Locked</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </motion.div>
              ) : (
                <motion.div
                  key="kid-grid"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  className="grid sm:grid-cols-2 md:grid-cols-3 gap-4"
                >
                  {assignments.map((asg, idx) => {
                    const g = getGameById(asg.game_id)
                    if (!g) return null
                    const isCompleted = asg.status === 'completed'
                    const isCurrent = asg.id === activeAssignment?.id
                    const isPlayable = isCompleted || isCurrent || asg.is_unlocked === 1

                    return (
                      <PremiumGameCard
                        key={asg.id || idx}
                        game={g}
                        stepOrder={asg.sequence_order || idx + 1}
                        difficulty={asg.difficulty}
                        isCompleted={isCompleted}
                        isCurrent={isCurrent}
                        isUnlocked={isPlayable}
                        compact
                        unlockAfterStep={asg.sequence_order ? asg.sequence_order - 1 : idx}
                      />
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Interactive 3D Pets Companion */}
      <SquirrelGuideCompanion studentName={studentFirstName} guideTargets={squirrelGuideTargets} />

      {/* Sticker Album Modal */}
      <AnimatePresence>
        {showStickers && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="glass-surface-elevated p-6 sm:p-8 max-w-2xl w-full rounded-3xl space-y-5 relative"
            >
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-[#FF9600] flex items-center justify-center">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold font-[var(--font-display)] text-slate-900">
                      {studentFirstName}&apos;s Sticker Album
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      Badges unlocked through daily quests
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStickers(false)}
                  className="w-9 h-9 rounded-full glass-pill hover:bg-white text-slate-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {STICKER_COLLECTION.map((badge) => (
                  <div
                    key={badge.id}
                    className={`p-4 rounded-2xl border text-center flex flex-col items-center gap-2 ${badge.unlocked
                      ? 'glass-surface border-amber-200/80'
                      : 'bg-slate-50/70 border-slate-200/70 opacity-60'
                      }`}
                  >
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm bg-gradient-to-tr ${badge.color}`}
                    >
                      {badge.unlocked ? badge.emoji : '🔒'}
                    </div>
                    <div>
                      <h4 className="font-[var(--font-display)] font-bold text-xs text-slate-900">
                        {badge.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{badge.desc}</p>
                    </div>
                    {badge.unlocked && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 text-[#58CC02]" /> Unlocked
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <GlassButton3D
                  variant="blue"
                  onClick={() => {
                    playFanfare()
                    setShowStickers(false)
                  }}
                  className="px-6 py-2.5 text-xs"
                >
                  Back to Quests →
                </GlassButton3D>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CalmBreatherModal open={showBreather} onClose={() => setShowBreather(false)} />

      <ProfileSettingsModal
        open={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        portalRole="kid"
        accountKeyOverride={kidProfileKey}
        seed={{
          displayName: kidFullName,
          avatar: kidAvatar,
          className: kidClassName,
          schoolName: kidSchoolName,
          teacherName: kidTeacherName,
          age: studentProfile?.age ?? 7,
          bio: kidBio,
          learningGoals: studentProfile?.learning_objectives,
          studentId: studentProfile?.student_id || childId || 'STU-1001',
        }}
        onSaved={(saved) =>
          setStudentProfile((prev: any) =>
            prev
              ? {
                ...prev,
                full_name: saved.displayName,
                avatar: saved.avatar,
                age: saved.age,
                class_name: saved.className,
                school_name: saved.schoolName,
                teacher_name: saved.teacherName,
              }
              : prev
          )
        }
      />
    </div>
  )
}
