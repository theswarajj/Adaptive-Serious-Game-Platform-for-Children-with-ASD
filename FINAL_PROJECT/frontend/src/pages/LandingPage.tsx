import { useState, useEffect, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  Sparkles,
  Play,
  ArrowRight,
  Camera,
  Mic,
  Brain,
  ShieldCheck,
  HeartHandshake,
  GraduationCap,
  Volume2,
  VolumeX,
  Moon,
  Sun,
  CheckCircle2,
  Cpu,
  Layers,
  Activity,
  RotateCcw,
  Menu,
} from 'lucide-react'
import { LEVEL_INFO, GAME_CATALOGUE } from '../data/games'
import type { GameDefinition } from '../types/game'
import { apiSystemTelemetry } from '../api/client'
import NutmegMascot from '../components/NutmegMascot'
import type { Squirrel3DAction } from '../components/Nutmeg3D'
import ConfettiBurst from '../components/ConfettiBurst'
import BackendStatusPill from '../components/BackendStatusPill'
import InteractiveIntroWizard from '../components/InteractiveIntroWizard'
import WelcomeSplash from '../components/WelcomeSplash'
import SlideDrawer from '../components/SlideDrawer'
import { useSensoryStore } from '../store/sensoryStore'
import { useAuthStore } from '../store/authStore'
import {
  playTapSound,
  playSuccessChime,
  playFanfare,
  playGentleNudge,
  playMascotChirp,
  playSquirrelChirp,
  playSquirrelNibble,
  playSquirrelSpinYay,
  playFilterSelectSound,
  playGameLaunchSound,
} from '../utils/soundFx'

const Nutmeg3D = lazy(() => import('../components/Nutmeg3D'))

const LEVEL_ACCENTS: Record<number, { hex: string; border: string; bg: string; badge: string }> = {
  1: { hex: '#1CB0F6', border: 'border-[#1CB0F6]', bg: 'bg-[#EBF9FF]', badge: 'bg-[#1CB0F6] text-white' },
  2: { hex: '#CE82FF', border: 'border-[#CE82FF]', bg: 'bg-[#F8F0FF]', badge: 'bg-[#A855F7] text-white' },
  3: { hex: '#FF9600', border: 'border-[#FF9600]', bg: 'bg-[#FFF7E6]', badge: 'bg-[#FF9600] text-white' },
  4: { hex: '#58CC02', border: 'border-[#58CC02]', bg: 'bg-[#F0FDF4]', badge: 'bg-[#58CC02] text-white' },
  5: { hex: '#FF4B4B', border: 'border-[#FF4B4B]', bg: 'bg-[#FEF2F2]', badge: 'bg-[#FF4B4B] text-white' },
}

const HERO_TRIALS = [
  {
    id: 1,
    tag: 'Level 2 • Emotion Mirror Trial',
    prompt: 'Look at Nutmeg! Which feeling is Nutmeg showing right now?',
    mascotMood: 'cheering' as const,
    options: [
      { id: 'happy', label: '😊 Happy & Excited', correct: true },
      { id: 'sad', label: '😢 Feeling Sad', correct: false },
      { id: 'sleepy', label: '😴 Ready to Sleep', correct: false },
    ],
    successMsg: 'Spot on! Mirroring smiles strengthens affective empathy!',
  },
  {
    id: 2,
    tag: 'Level 4 • Turn-Taking Trial',
    prompt: 'The crosswalk light just turned GREEN! What is the safe move?',
    mascotMood: 'excited' as const,
    options: [
      { id: 'look-walk', label: '👀 Look both ways & walk calmly', correct: true },
      { id: 'sprint', label: '🏃 Sprint without looking', correct: false },
      { id: 'stop-green', label: '🛑 Sit down in the crosswalk', correct: false },
    ],
    successMsg: 'Brilliant! Real-life adaptive reasoning unlocked!',
  },
]

export default function LandingPage() {
  const {
    calmMode,
    soundEnabled,
    heroXp,
    hasSeenIntro,
    toggleCalmMode,
    toggleSound,
    addHeroXp,
  } = useSensoryStore()
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)

  const [introOpen, setIntroOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [inspectedGame, setInspectedGame] = useState<GameDefinition | null>(null)
  const [selectedLevel, setSelectedLevel] = useState<number | 'all'>('all')
  const [trialIndex, setTrialIndex] = useState(0)
  const [pickedOption, setPickedOption] = useState<string | null>(null)
  const [trialCompleted, setTrialCompleted] = useState(false)
  const [allTrialsDone, setAllTrialsDone] = useState(false)
  const [wrongNudge, setWrongNudge] = useState(false)
  const [confettiActive, setConfettiActive] = useState(false)
  const [simulatedSkill, setSimulatedSkill] = useState<'low' | 'mid' | 'high'>('mid')
  const [hero3dTrick, setHero3dTrick] = useState<Squirrel3DAction | null>(null)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })

  const { data: telemetry } = useQuery({
    queryKey: ['system-telemetry'],
    queryFn: apiSystemTelemetry,
    staleTime: 30_000,
    retry: 1,
  })

  // Optional subtle nudge badge for brand-new visitors
  useEffect(() => {
    // Keep hero interactive immediately on first load (no blocking overlay until user clicks Watch Intro)
  }, [hasSeenIntro])

  const currentTrial = HERO_TRIALS[trialIndex]
  const filteredGames =
    selectedLevel === 'all'
      ? GAME_CATALOGUE
      : GAME_CATALOGUE.filter((g) => g.level === selectedLevel)

  const handleTrialAnswer = (optId: string, isCorrect: boolean) => {
    setPickedOption(optId)
    if (isCorrect) {
      playSuccessChime()
      setWrongNudge(false)
      setTrialCompleted(true)
      setConfettiActive(true)
      addHeroXp(15)
      setTimeout(() => setConfettiActive(false), 1100)
    } else {
      playGentleNudge()
      setWrongNudge(true)
      setTimeout(() => setWrongNudge(false), 450)
    }
  }

  const handleNextTrial = () => {
    playTapSound()
    if (trialIndex < HERO_TRIALS.length - 1) {
      setTrialIndex((i) => i + 1)
      setPickedOption(null)
      setTrialCompleted(false)
    } else {
      playFanfare()
      setAllTrialsDone(true)
      setConfettiActive(true)
      setTimeout(() => setConfettiActive(false), 1200)
    }
  }

  const handleResetTrial = () => {
    playTapSound()
    setTrialIndex(0)
    setPickedOption(null)
    setTrialCompleted(false)
    setAllTrialsDone(false)
  }

  const qDecisionMap = {
    low: {
      difficulty: 'Easy + Visual Guide',
      badge: 'bg-[#EBF9FF] text-[#0284C7] border-[#1CB0F6]',
      note: 'Q-Policy reduces target speed by 30% & keeps audio hints visible.',
    },
    mid: {
      difficulty: 'Medium • Adaptive Pace',
      badge: 'bg-[#FFF7E6] text-[#B45309] border-[#FF9600]',
      note: 'Q-Policy maintains optimal flow zone with gradual prompt fading.',
    },
    high: {
      difficulty: 'Hard • Mastery Sprint',
      badge: 'bg-[#D7FFB8] text-[#3B8700] border-[#58CC02]',
      note: 'Q-Policy unlocks multi-step sequences & nominates Level Promotion.',
    },
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        calmMode ? 'calm-theme bg-[#F7F9F6] text-slate-800' : 'bg-[#FFFFFF] text-slate-900'
      }`}
    >
      <ConfettiBurst active={confettiActive} count={32} />
      <WelcomeSplash
        onStartTour={() => setIntroOpen(true)}
        onEnterHomepage={() => {}}
      />
      <InteractiveIntroWizard open={introOpen} onClose={() => setIntroOpen(false)} />

      {/* Mobile Sliding Navigation Drawer */}
      <SlideDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        title="SkillSpark Menu"
        subtitle="Jump to any section or portal"
        icon="✨"
        widthClass="max-w-xs"
      >
        <div className="space-y-2.5">
          {[
            { href: '#features', label: 'Why SkillSpark', icon: '🧠' },
            { href: '#games', label: 'Explore 15 Games', icon: '🎮' },
            { href: '#architecture', label: 'AI Architecture', icon: '⚡' },
            { href: '#portals', label: 'Role Portals', icon: '🚪' },
          ].map((nav) => (
            <a
              key={nav.href}
              href={nav.href}
              onClick={() => {
                playTapSound()
                setMobileMenuOpen(false)
              }}
              className="flex items-center gap-3 p-3.5 rounded-2xl border-2 border-slate-100 hover:border-sky-300 hover:bg-sky-50/70 text-slate-800 font-bold text-sm no-underline transition-all"
            >
              <span className="text-xl">{nav.icon}</span>
              <span>{nav.label}</span>
            </a>
          ))}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <button
              onClick={() => {
                playMascotChirp()
                setMobileMenuOpen(false)
                setIntroOpen(true)
              }}
              className="duo-btn duo-btn-blue w-full py-3 text-xs uppercase tracking-wider"
            >
              ✨ Launch Web Intro
            </button>
            <Link
              to="/login"
              onClick={() => {
                playTapSound()
                setMobileMenuOpen(false)
              }}
              className="duo-btn duo-btn-green w-full py-3 text-xs uppercase tracking-wider"
            >
              🚀 Get Started
            </Link>
          </div>
        </div>
      </SlideDrawer>

      {/* Quest Preview Sliding Window */}
      <SlideDrawer
        open={Boolean(inspectedGame)}
        onClose={() => setInspectedGame(null)}
        side="right"
        title={inspectedGame?.name}
        subtitle={inspectedGame ? `Level ${inspectedGame.level} • ${LEVEL_INFO[inspectedGame.level]?.name}` : ''}
        icon={inspectedGame?.icon}
      >
        {inspectedGame && (
          <div className="space-y-6">
            <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-indigo-50/60 border-2 border-slate-200 flex items-center gap-4">
              <div className="w-18 h-18 rounded-2xl bg-white border-2 border-indigo-200 flex items-center justify-center text-4xl shadow-sm shrink-0">
                {inspectedGame.icon}
              </div>
              <div className="space-y-1">
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${LEVEL_ACCENTS[inspectedGame.level]?.badge}`}>
                  Level {inspectedGame.level} • Active Quest
                </span>
                <p className="text-sm font-semibold text-slate-700 leading-relaxed">
                  {inspectedGame.description}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Sensor & Interaction Support
              </h4>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 font-bold text-sky-900 flex items-center gap-2">
                  <span>{inspectedGame.needs.camera ? '📷' : '🖱️'}</span>
                  <span>{inspectedGame.needs.camera ? 'MediaPipe Webcam CV' : 'Touch & Click Ready'}</span>
                </div>
                <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 font-bold text-purple-900 flex items-center gap-2">
                  <span>{inspectedGame.needs.microphone ? '🎙️' : '🖥️'}</span>
                  <span>{inspectedGame.needs.microphone ? 'Dual Speech Recognition' : inspectedGame.needs.webgl ? 'Interactive 3D WebGL' : 'Real-Time Stream'}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 font-semibold leading-relaxed">
              ✨ Includes Calm Sensory Mode compatibility, TEACCH visual step schedules, instant audio reward chimes, and Q-Learning adaptive difficulty telemetry.
            </div>

            <Link
              to={isLoggedIn ? `/kid/games/${inspectedGame.id}` : '/login?role=kid'}
              onClick={() => playGameLaunchSound(inspectedGame.level)}
              className="duo-btn duo-btn-green w-full py-3.5 text-sm uppercase tracking-wider no-underline"
            >
              ▶ {isLoggedIn ? `Play ${inspectedGame.name} Now 🚀` : `Sign In & Play ${inspectedGame.name} 🚀`}
            </Link>
          </div>
        )}
      </SlideDrawer>

      {/* ── Sticky Crisp Navbar ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b-2 border-[#E5E7EB]">
        <motion.div
          style={{ scaleX, transformOrigin: '0%' }}
          className="h-1 bg-gradient-to-r from-[#58CC02] via-[#1CB0F6] to-[#FF9600]"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTapSound()
                setMobileMenuOpen(true)
              }}
              aria-label="Open menu"
              className="md:hidden w-10 h-10 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
              <Link to="/" className="flex items-center gap-2.5 no-underline group shrink-0">
              <NutmegMascot size="sm" mood="happy" interactive={false} />
              <div>
                <span className="font-[var(--font-fun)] font-black text-2xl tracking-tight text-slate-900">
                  Skill<span className="text-[#58CC02]">Spark</span>
                </span>
                <span className="hidden sm:block text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  ASD Adaptive Learning
                </span>
              </div>
            </Link>
          </div>

          {/* Center Anchor Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-extrabold uppercase tracking-wider text-slate-500">
            <a href="#features" className="hover:text-[#58CC02] transition-colors no-underline text-inherit">
              Why SkillSpark
            </a>
            <a href="#games" className="hover:text-[#1CB0F6] transition-colors no-underline text-inherit">
              15 Games
            </a>
            <a href="#architecture" className="hover:text-[#A855F7] transition-colors no-underline text-inherit">
              AI Architecture
            </a>
            <a href="#portals" className="hover:text-[#FF9600] transition-colors no-underline text-inherit">
              Portals
            </a>
          </nav>

          {/* Right Action Toolbar */}
          <div className="flex items-center gap-2.5 shrink-0">
            <BackendStatusPill />

            <button
              onClick={() => {
                toggleSound()
              }}
              aria-label={soundEnabled ? 'Mute UI sounds' : 'Enable UI sounds'}
              title={soundEnabled ? 'UI Sound Effects: ON' : 'UI Sound Effects: OFF'}
              className="w-10 h-10 rounded-xl border-2 border-[#E5E7EB] bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#58CC02]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <button
              onClick={() => {
                playTapSound()
                toggleCalmMode()
              }}
              aria-label="Toggle sensory calm mode"
              title={calmMode ? 'Sensory Calm Mode Active' : 'Switch to Sensory Calm Colors'}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-all ${
                calmMode
                  ? 'border-[#14B8A6] bg-[#F0FDFA] text-[#0F766E]'
                  : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {calmMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-[#FF9600]" />}
              <span className="hidden xl:inline">{calmMode ? 'Calm ON' : 'Calm Mode'}</span>
            </button>

            <button
              onClick={() => {
                playMascotChirp()
                setIntroOpen(true)
              }}
              className="hidden sm:inline-flex duo-btn duo-btn-white px-4 py-2 text-xs uppercase tracking-wider"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF9600]" />
              <span>Web Intro</span>
            </button>

            <Link
              to="/login"
              onClick={() => playTapSound()}
              className="duo-btn duo-btn-green px-5 py-2.5 text-xs sm:text-sm uppercase tracking-wider"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero Section (Edge-to-Edge Crisp Canvas + Live Interactive Trial) ── */}
      <section className="relative pt-10 pb-16 sm:pt-16 sm:pb-24 px-4 sm:px-6 overflow-hidden">
        {/* Subtle clean radial dot pattern */}
        {!calmMode && (
          <div
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              backgroundImage: 'radial-gradient(#CBD5E1 1.2px, transparent 1.2px)',
              backgroundSize: '28px 28px',
            }}
          />
        )}

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
          {/* Left Hero Pitch */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6 text-center lg:text-left"
          >
            {/* Mascot + Die-Cut Badge Row */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EAFCE0] border-2 border-[#BCEE9B] text-[#3B8700] text-xs font-black uppercase tracking-wider">
                <span>🎯</span>
                <span>15 Serious Games • 5 Developmental Levels</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF7E6] border-2 border-[#FDE68A] text-[#B45309] text-xs font-black">
                <span>⚡</span>
                <span>Q-Learning + MediaPipe AI</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center lg:items-start gap-5">
              <div className="shrink-0 flex flex-col items-center gap-1.5">
                <Suspense fallback={<NutmegMascot size="xl" mood={trialCompleted || allTrialsDone ? 'cheering' : 'happy'} onClick={() => playMascotChirp()} />}>
                  <Nutmeg3D
                    sizePx={172}
                    calmMode={calmMode}
                    action={hero3dTrick || (trialCompleted || allTrialsDone ? 'cheer' : 'idle')}
                    onClick={() => {
                      const picks: Squirrel3DAction[] = ['nibble', 'flip', 'cheer']
                      const chosen = picks[Math.floor(Math.random() * picks.length)]
                      setHero3dTrick(chosen)
                      if (chosen === 'nibble') playSquirrelNibble()
                      else if (chosen === 'flip') playSquirrelSpinYay()
                      else playSquirrelChirp()
                      window.setTimeout(() => setHero3dTrick(null), chosen === 'flip' ? 960 : 2400)
                    }}
                  />
                </Suspense>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setHero3dTrick('nibble')
                      playSquirrelNibble()
                      window.setTimeout(() => setHero3dTrick(null), 2800)
                    }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 cursor-pointer"
                  >
                    🌰 Nibble
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHero3dTrick('flip')
                      playSquirrelSpinYay()
                      window.setTimeout(() => setHero3dTrick(null), 960)
                    }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-300 cursor-pointer"
                  >
                    🤸 Flip!
                  </button>
                </div>
              </div>
              <div className="space-y-4">
                <h1 className="font-[var(--font-fun)] font-black text-4xl sm:text-5xl xl:text-[3.5rem] text-slate-900 tracking-tight leading-[1.08]">
                  The joyful, <span className="text-[#58CC02]">adaptive</span> way to build social &amp; life skills.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 font-semibold max-w-2xl leading-relaxed">
                  Powered by real-time <strong className="text-slate-800">webcam computer vision</strong>,{' '}
                  <strong className="text-slate-800">speech processing</strong>, and{' '}
                  <strong className="text-slate-800">Reinforcement Learning</strong>—turning therapy goals into calm, motivating daily adventures for children with ASD.
                </p>
              </div>
            </div>

            {/* Crisp 3-Word Rhythm Bar */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 text-sm font-black uppercase tracking-widest">
              <span className="text-[#58CC02]">playful.</span>
              <span className="text-slate-300">•</span>
              <span className="text-[#1CB0F6]">adaptive.</span>
              <span className="text-slate-300">•</span>
              <span className="text-[#FF9600]">evidence-driven.</span>
            </div>

            {/* Tactile 3D CTA Row */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <Link
                to="/login"
                onClick={() => playTapSound()}
                className="duo-btn duo-btn-green w-full sm:w-auto px-8 py-4 text-base uppercase tracking-wide"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Start Free Quest</span>
              </Link>
              <button
                onClick={() => {
                  playMascotChirp()
                  setIntroOpen(true)
                }}
                className="duo-btn duo-btn-blue w-full sm:w-auto px-7 py-4 text-base uppercase tracking-wide"
              >
                <Sparkles className="w-5 h-5" />
                <span>Launch Interactive Intro</span>
              </button>
              <a
                href="#games"
                onClick={() => playTapSound()}
                className="duo-btn duo-btn-white w-full sm:w-auto px-6 py-4 text-sm uppercase tracking-wide"
              >
                Explore 15 Games
              </a>
            </div>
          </motion.div>

          {/* Right Column: Interactive Mini-Quest Trial Sandbox */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="duo-card p-6 sm:p-7 bg-white shadow-xl relative overflow-hidden">
              {/* Sandbox Header */}
              <div className="flex items-center justify-between gap-2 pb-4 border-b-2 border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#EBF9FF] border border-[#BAE6FD] text-[#0284C7] text-[10px] font-black uppercase tracking-wider">
                    Interactive Trial
                  </span>
                  <span className="text-xs font-extrabold text-slate-400">No Sign-Up Needed</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7E6] border-2 border-[#FDE68A] text-[#B45309] text-xs font-black">
                  <span>⭐</span>
                  <span>{heroXp} XP</span>
                </div>
              </div>

              {/* Pill Progress Bar */}
              <div className="mt-4 mb-5 flex items-center gap-3">
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
                  <motion.div
                    className="h-full rounded-full bg-[#58CC02]"
                    animate={{
                      width: allTrialsDone ? '100%' : trialCompleted ? `${((trialIndex + 1) / HERO_TRIALS.length) * 100}%` : `${((trialIndex + 0.35) / HERO_TRIALS.length) * 100}%`,
                    }}
                    transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  />
                </div>
                <span className="text-[11px] font-black text-slate-400 font-mono">
                  {allTrialsDone ? 'DONE' : `${trialIndex + 1}/${HERO_TRIALS.length}`}
                </span>
              </div>

              <AnimatePresence mode="wait">
                {allTrialsDone ? (
                  <motion.div
                    key="trial-complete"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-6 text-center space-y-4"
                  >
                    <NutmegMascot mood="cheering" size="lg" className="mx-auto" />
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#D7FFB8] border-2 border-[#58CC02] text-[#3B8700] text-xs font-black">
                      <CheckCircle2 className="w-4 h-4" /> Trial Quest Mastered!
                    </div>
                    <h3 className="font-[var(--font-fun)] font-black text-2xl text-slate-900">
                      Ready for Webcam &amp; Voice Quests!
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                      Sign in with one click to test live MediaPipe hand tracking, Magic Mic speech quests, or the Educator 360° Console.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                      <Link
                        to="/login"
                        className="duo-btn duo-btn-green flex-1 py-3 px-4 text-xs uppercase tracking-wider"
                      >
                        🚀 Enter Platform
                      </Link>
                      <button
                        onClick={handleResetTrial}
                        className="duo-btn duo-btn-white py-3 px-4 text-xs uppercase tracking-wider"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Replay
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`trial-${currentTrial.id}`}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-[#A855F7] uppercase tracking-wider">
                        {currentTrial.tag}
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#F7F9FC] border-2 border-[#E5E7EB]">
                      <NutmegMascot mood={trialCompleted ? 'cheering' : currentTrial.mascotMood} size="md" />
                      <p className="font-[var(--font-fun)] font-extrabold text-sm sm:text-base text-slate-800 leading-snug">
                        {currentTrial.prompt}
                      </p>
                    </div>

                    {/* Choice Cards */}
                    <motion.div
                      animate={wrongNudge ? { x: [-6, 6, -5, 5, 0] } : {}}
                      transition={{ duration: 0.3 }}
                      className="space-y-2.5"
                    >
                      {currentTrial.options.map((opt) => {
                        const isPicked = pickedOption === opt.id
                        return (
                          <button
                            key={opt.id}
                            disabled={trialCompleted}
                            onClick={() => handleTrialAnswer(opt.id, opt.correct)}
                            className={`w-full p-3.5 rounded-2xl border-2 border-b-4 text-left text-sm font-extrabold flex items-center justify-between transition-all cursor-pointer active:translate-y-0.5 ${
                              isPicked && opt.correct
                                ? 'border-[#58CC02] bg-[#D7FFB8] text-[#3B8700]'
                                : isPicked && !opt.correct
                                ? 'border-rose-300 bg-rose-50 text-rose-700'
                                : 'border-[#E5E7EB] bg-white hover:border-[#1CB0F6] hover:bg-[#F0F9FF] text-slate-800'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isPicked && opt.correct && <CheckCircle2 className="w-5 h-5 text-[#58CC02]" />}
                          </button>
                        )
                      })}
                    </motion.div>

                    {/* Feedback Banner */}
                    {trialCompleted ? (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3.5 rounded-2xl bg-[#EAFCE0] border-2 border-[#58CC02] flex items-center justify-between gap-3"
                      >
                        <div className="text-xs font-extrabold text-[#3B8700]">
                          ✨ {currentTrial.successMsg}
                        </div>
                        <button
                          onClick={handleNextTrial}
                          className="duo-btn duo-btn-green px-4 py-2 text-xs uppercase shrink-0"
                        >
                          {trialIndex < HERO_TRIALS.length - 1 ? 'Next →' : 'Finish!'}
                        </button>
                      </motion.div>
                    ) : pickedOption ? (
                      <div className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-center">
                        Good try! Have another gentle look and pick the happiest match! 💪
                      </div>
                    ) : (
                      <div className="text-[11px] font-bold text-slate-400 text-center">
                        Tap a choice above to feel the tactile &amp; audio feedback loop
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Live Metrics & Telemetry Ribbon ─────────────────────────────── */}
      <section className="bg-[#F7F9FC] border-y-2 border-[#E5E7EB] py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              value: `${telemetry?.total_games ?? 15}`,
              label: 'Available Serious Games',
              sub: 'Levels 1–5 Active',
              color: 'text-[#58CC02]',
              icon: '🎮',
            },
            {
              value: '30+ FPS',
              label: 'MediaPipe Tracking',
              sub: '468 Face • 21 Hand • 33 Pose',
              color: 'text-[#1CB0F6]',
              icon: '📷',
            },
            {
              value: 'Q-Learning',
              label: 'Reinforcement Engine',
              sub: 'UCB Contextual Bandits + DDA',
              color: 'text-[#FF9600]',
              icon: '🧠',
            },
            {
              value: '6 Domains',
              label: '360° Clinical Radar',
              sub: 'Printable 1-Click IEP Reports',
              color: 'text-[#A855F7]',
              icon: '📊',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="duo-card p-5 bg-white flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#F7F9FC] border-2 border-[#E5E7EB] flex items-center justify-center text-2xl shrink-0">
                {stat.icon}
              </div>
              <div>
                <div className={`font-[var(--font-fun)] font-black text-2xl ${stat.color}`}>
                  {stat.value}
                </div>
                <div className="text-xs font-extrabold text-slate-800">{stat.label}</div>
                <div className="text-[11px] font-semibold text-slate-400">{stat.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Interactive Bento Grid Feature Architecture ─────────────────── */}
      <section id="features" className="py-18 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-block px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#EBF9FF] text-[#0284C7] border-2 border-[#BAE6FD]">
              Engineered Like a Lab • Feels Like Play
            </span>
            <h2 className="font-[var(--font-fun)] font-black text-3xl sm:text-4xl text-slate-900">
              Built Specifically for Neurodivergent Minds
            </h2>
            <p className="text-slate-600 text-sm sm:text-base font-medium">
              Every visual surface, audio frequency, and machine learning guardrail prioritizes comfort, predictability, and measurable skill growth.
            </p>
          </div>

          <div className="grid md:grid-cols-6 gap-5">
            {/* Bento 1: Computer Vision (Wide) */}
            <div className="md:col-span-3 duo-card p-7 bg-gradient-to-br from-[#F0F9FF] to-white flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#1CB0F6] text-white flex items-center justify-center shadow-[0_4px_0_#1899D6]">
                  <Camera className="w-6 h-6" />
                </div>
                <h3 className="font-[var(--font-fun)] font-black text-2xl text-slate-900">
                  Multimodal Webcam Perception
                </h3>
                <p className="text-sm text-slate-600 font-medium leading-relaxed">
                  Real-time OpenCV + MediaPipe pipelines turn any standard laptop webcam into a non-invasive clinical sensor tracking finger pinches, gaze vectors, facial action units, skeletal poses, and real-world YOLOv8 object scans.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {['468 Face Mesh', '21 Hand Landmarks', '33 Pose Joints', 'YOLOv8 Nano'].map((pill) => (
                  <span
                    key={pill}
                    className="px-3 py-1 rounded-xl bg-white border-2 border-[#BAE6FD] text-[#0369A1] text-xs font-black"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            {/* Bento 2: Interactive Q-Learning Adaptation Preview (Wide) */}
            <div className="md:col-span-3 duo-card p-7 bg-gradient-to-br from-[#FFF7E6] to-white flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-[#FF9600] text-white flex items-center justify-center shadow-[0_4px_0_#D97706]">
                    <Brain className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#B45309] bg-amber-100 px-3 py-1 rounded-full">
                    Interactive RL Preview
                  </span>
                </div>
                <h3 className="font-[var(--font-fun)] font-black text-2xl text-slate-900">
                  Safe Q-Learning Difficulty Tuning
                </h3>
                <p className="text-sm text-slate-600 font-medium leading-relaxed">
                  Test how our tabular Q-Learning &amp; Contextual Bandit policy adapts dynamically based on child skill bin—always bounded by educator safety vetoes:
                </p>
              </div>

              <div className="space-y-2.5 bg-white p-4 rounded-2xl border-2 border-[#FDE68A]">
                <div className="flex items-center gap-2">
                  {(['low', 'mid', 'high'] as const).map((tier) => (
                    <button
                      key={tier}
                      onClick={() => {
                        playTapSound()
                        setSimulatedSkill(tier)
                      }}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-black uppercase cursor-pointer border-2 transition-all ${
                        simulatedSkill === tier
                          ? 'bg-[#FF9600] text-white border-[#D97706]'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-50'
                      }`}
                    >
                      {tier} skill
                    </button>
                  ))}
                </div>
                <div className={`px-3 py-2 rounded-xl border-2 text-xs font-black ${qDecisionMap[simulatedSkill].badge}`}>
                  Action: {qDecisionMap[simulatedSkill].difficulty}
                </div>
                <p className="text-[11px] text-slate-600 font-semibold">
                  {qDecisionMap[simulatedSkill].note}
                </p>
              </div>
            </div>

            {/* Bento 3: Speech + Magic Mic */}
            <div className="md:col-span-2 duo-card p-6 bg-white flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-[#A855F7] text-white flex items-center justify-center shadow-[0_4px_0_#7E22CE]">
                  <Mic className="w-5 h-5" />
                </div>
                <h3 className="font-[var(--font-fun)] font-black text-xl text-slate-900">
                  Magic Mic + Candy AAC
                </h3>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  Dual voice recognition + tactile candy cards ensure both vocal and non-speaking children succeed comfortably.
                </p>
              </div>
              <div className="flex items-center justify-center gap-1.5 h-10 bg-[#F8F0FF] rounded-xl border border-[#E9D5FF] px-4">
                {[12, 22, 16, 28, 18, 24, 14, 20].map((h, idx) => (
                  <motion.span
                    key={idx}
                    animate={{ height: [8, h, 10] }}
                    transition={{ duration: 1.1, repeat: Infinity, delay: idx * 0.1 }}
                    className="w-1.5 rounded-full bg-[#A855F7]"
                  />
                ))}
              </div>
            </div>

            {/* Bento 4: Sensory First + Live Calm Preview */}
            <div className="md:col-span-2 duo-card p-6 bg-white flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-[#14B8A6] text-white flex items-center justify-center shadow-[0_4px_0_#0F766E]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-[var(--font-fun)] font-black text-xl text-slate-900">
                  Sensory Calm &amp; TEACCH Schedules
                </h3>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  Predictable visual schedules eliminate transition stress, and 1-tap Calm Mode softens colors &amp; audio immediately.
                </p>
              </div>
              <button
                onClick={() => {
                  playTapSound()
                  toggleCalmMode()
                }}
                className={`duo-btn w-full py-2.5 text-xs uppercase ${
                  calmMode ? 'duo-btn-green' : 'duo-btn-white'
                }`}
              >
                {calmMode ? '🌙 Calm Mode Active (Tap to Reset)' : '☀️ Preview Calm Mode Now'}
              </button>
            </div>

            {/* Bento 5: Closed-Loop Clinical IEP */}
            <div className="md:col-span-2 duo-card p-6 bg-white flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-[#58CC02] text-white flex items-center justify-center shadow-[0_4px_0_#58A700]">
                  <Activity className="w-5 h-5" />
                </div>
                <h3 className="font-[var(--font-fun)] font-black text-xl text-slate-900">
                  360° Radar &amp; 1-Click IEP PDF
                </h3>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  Synthesizes gameplay signals, educator notes, and parent observations into printable clinical progress summaries.
                </p>
              </div>
              <div className="space-y-1.5">
                {[
                  { label: 'Attention & Gaze', pct: 86, color: 'bg-[#1CB0F6]' },
                  { label: 'Speech & Turn-Taking', pct: 78, color: 'bg-[#58CC02]' },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between text-[10px] font-black text-slate-600">
                      <span>{bar.label}</span>
                      <span>{bar.pct}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${bar.color} rounded-full`} style={{ width: `${bar.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive 5-Level & All-15-Games Explorer ────────────────── */}
      <section id="games" className="py-18 px-4 sm:px-6 bg-[#F7F9FC] border-y-2 border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#D7FFB8] text-[#3B8700] border-2 border-[#58CC02]">
                Complete Curriculum Catalogue
              </span>
              <h2 className="font-[var(--font-fun)] font-black text-3xl sm:text-4xl text-slate-900">
                Explore All 15 Interactive Quests
              </h2>
              <p className="text-slate-600 text-sm font-medium max-w-xl">
                Five progressive developmental tiers moving from foundational motor attention to real-world independent life simulations.
              </p>
            </div>

            {/* Level Filter Tactile Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  playFilterSelectSound()
                  setSelectedLevel('all')
                }}
                className={`duo-btn px-4 py-2 text-xs uppercase ${
                  selectedLevel === 'all' ? 'duo-btn-green' : 'duo-btn-white'
                }`}
              >
                All (15)
              </button>
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => {
                    playFilterSelectSound()
                    setSelectedLevel(lvl)
                  }}
                  className={`duo-btn px-3.5 py-2 text-xs uppercase ${
                    selectedLevel === lvl ? 'duo-btn-blue' : 'duo-btn-white'
                  }`}
                >
                  Level {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Games Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGames.map((game) => {
              const lvl = LEVEL_INFO[game.level]
              const accent = LEVEL_ACCENTS[game.level] || LEVEL_ACCENTS[1]

              return (
                <motion.div
                  key={game.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  className="duo-card p-6 bg-white flex flex-col justify-between gap-4 cursor-pointer"
                  onClick={() => {
                    playTapSound()
                    setInspectedGame(game)
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${accent.badge}`}>
                        Level {game.level} • {lvl?.name}
                      </span>
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        ✓ Active
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className={`w-14 h-14 rounded-2xl border-2 ${accent.border} ${accent.bg} flex items-center justify-center text-3xl shrink-0`}>
                        {game.icon}
                      </div>
                      <h3 className="font-[var(--font-fun)] font-black text-xl text-slate-900 leading-tight">
                        {game.name}
                      </h3>
                    </div>

                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                      {game.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t-2 border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {game.needs.camera && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                          📷 Vision
                        </span>
                      )}
                      {game.needs.microphone && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-purple-50 text-purple-700 border border-purple-200">
                          🎙️ Speech
                        </span>
                      )}
                      {game.needs.webgl && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                          🖥️ 3D Sim
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          playTapSound()
                          setInspectedGame(game)
                        }}
                        className="text-xs font-black text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg cursor-pointer transition-colors"
                      >
                        Preview
                      </button>
                      <Link
                        to="/login"
                        onClick={() => playGameLaunchSound(game.level)}
                        className="text-xs font-black text-[#1CB0F6] hover:text-[#1899D6] no-underline flex items-center gap-1"
                      >
                        <span>Play</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── End-to-End AI System Architecture Pipeline ───────────────────── */}
      <section id="architecture" className="py-18 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#F8F0FF] text-[#7E22CE] border-2 border-[#E9D5FF]">
              Full-Stack Architecture
            </span>
            <h2 className="font-[var(--font-fun)] font-black text-3xl sm:text-4xl text-slate-900">
              How Every Frame Turns Into Personalized Learning
            </h2>
          </div>

          <div className="grid md:grid-cols-4 gap-4">
            {[
              {
                step: '01',
                title: 'Sensor Capture',
                desc: 'Standard webcam frames, microphone audio, and touch coordinates stream locally.',
                icon: <Camera className="w-5 h-5" />,
                color: 'bg-[#1CB0F6]',
              },
              {
                step: '02',
                title: 'CV & Speech AI',
                desc: 'MediaPipe extracts 3D hands, face & pose vectors while dual ASR decodes speech.',
                icon: <Cpu className="w-5 h-5" />,
                color: 'bg-[#A855F7]',
              },
              {
                step: '03',
                title: 'Q-Learning Policy',
                desc: 'FastAPI evaluates student mastery and adapts difficulty & prompts safely.',
                icon: <Brain className="w-5 h-5" />,
                color: 'bg-[#FF9600]',
              },
              {
                step: '04',
                title: '360° Insights',
                desc: 'Updates sequential quests, 6-domain radars, parent tips & printable IEP reports.',
                icon: <Layers className="w-5 h-5" />,
                color: 'bg-[#58CC02]',
              },
            ].map((node) => (
              <div key={node.step} className="duo-card p-6 bg-[#F7F9FC] space-y-3 relative">
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl ${node.color} text-white flex items-center justify-center`}>
                    {node.icon}
                  </div>
                  <span className="font-mono font-black text-xs text-slate-400">STEP {node.step}</span>
                </div>
                <h3 className="font-[var(--font-fun)] font-black text-lg text-slate-900">{node.title}</h3>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">{node.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Three Dedicated Role Portals ─────────────────────────────────── */}
      <section id="portals" className="py-18 px-4 sm:px-6 bg-[#F7F9FC] border-t-2 border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="font-[var(--font-fun)] font-black text-3xl sm:text-4xl text-slate-900">
              One Connected Ecosystem for Kids, Parents &amp; Teachers
            </h2>
            <p className="text-sm text-slate-600 font-medium">
              Select a role below to sign in with instant one-click evaluation access.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Kids Portal */}
            <div className="duo-card p-7 bg-white flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#EBF9FF] border-2 border-[#1CB0F6] flex items-center justify-center text-4xl">
                  👦
                </div>
                <div>
                  <h3 className="font-[var(--font-fun)] font-black text-2xl text-slate-900">
                    For Child Explorers
                  </h3>
                  <p className="text-xs text-slate-500 font-bold mt-1">PIN: 1234 • Username: alex</p>
                </div>
                <ul className="space-y-2 text-xs font-semibold text-slate-600 pl-0 list-none">
                  <li className="flex items-center gap-2"><span className="text-[#58CC02]">✓</span> Winding stepping-stone quest path</li>
                  <li className="flex items-center gap-2"><span className="text-[#58CC02]">✓</span> Nutmeg mascot &amp; collectible stickers</li>
                  <li className="flex items-center gap-2"><span className="text-[#58CC02]">✓</span> Calm Sensory Mode &amp; TEACCH timer bar</li>
                </ul>
              </div>
              <Link
                to="/login?role=kid"
                onClick={() => playTapSound()}
                className="duo-btn duo-btn-blue w-full py-3.5 text-sm uppercase"
              >
                Enter Kid Portal →
              </Link>
            </div>

            {/* Parent Portal */}
            <div className="duo-card p-7 bg-white flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#FFF7E6] border-2 border-[#FF9600] flex items-center justify-center text-4xl">
                  👨‍👩‍👧
                </div>
                <div>
                  <h3 className="font-[var(--font-fun)] font-black text-2xl text-slate-900">
                    For Parents &amp; Guardians
                  </h3>
                  <p className="text-xs text-slate-500 font-bold mt-1">Demo: parent / parent123</p>
                </div>
                <ul className="space-y-2 text-xs font-semibold text-slate-600 pl-0 list-none">
                  <li className="flex items-center gap-2"><HeartHandshake className="w-4 h-4 text-[#FF9600]" /> Daily home co-regulation transfer tips</li>
                  <li className="flex items-center gap-2"><HeartHandshake className="w-4 h-4 text-[#FF9600]" /> Log sensory triggers &amp; home notes</li>
                  <li className="flex items-center gap-2"><HeartHandshake className="w-4 h-4 text-[#FF9600]" /> Manage child PIN &amp; teacher messages</li>
                </ul>
              </div>
              <Link
                to="/login?role=parent"
                onClick={() => playTapSound()}
                className="duo-btn duo-btn-orange w-full py-3.5 text-sm uppercase"
              >
                Enter Parent Portal →
              </Link>
            </div>

            {/* Teacher Portal */}
            <div className="duo-card p-7 bg-white flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#EAFCE0] border-2 border-[#58CC02] flex items-center justify-center text-4xl">
                  👩‍🏫
                </div>
                <div>
                  <h3 className="font-[var(--font-fun)] font-black text-2xl text-slate-900">
                    For Teachers &amp; Therapists
                  </h3>
                  <p className="text-xs text-slate-500 font-bold mt-1">Demo: teacher / teacher123</p>
                </div>
                <ul className="space-y-2 text-xs font-semibold text-slate-600 pl-0 list-none">
                  <li className="flex items-center gap-2"><GraduationCap className="w-4 h-4 text-[#58CC02]" /> Student 360° multi-domain radar</li>
                  <li className="flex items-center gap-2"><GraduationCap className="w-4 h-4 text-[#58CC02]" /> Sequential quest editor &amp; RL approval</li>
                  <li className="flex items-center gap-2"><GraduationCap className="w-4 h-4 text-[#58CC02]" /> 1-Click printable IEP clinical PDFs</li>
                </ul>
              </div>
              <Link
                to="/login?role=teacher"
                onClick={() => playTapSound()}
                className="duo-btn duo-btn-green w-full py-3.5 text-sm uppercase"
              >
                Enter Educator Console →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Bold Closing CTA & Author Footer ─────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 bg-[#10B981]/10 border-t-2 border-[#E5E7EB]">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <NutmegMascot mood="cheering" size="lg" className="mx-auto" />
          <h2 className="font-[var(--font-fun)] font-black text-3xl sm:text-4xl text-slate-900">
            Ready to Experience Adaptive Play?
          </h2>
          <p className="text-slate-600 text-sm sm:text-base font-semibold">
            Launch our guided web onboarding or step right into any of the three role portals.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/login"
              onClick={() => playTapSound()}
              className="duo-btn duo-btn-green px-8 py-4 text-base uppercase tracking-wide"
            >
              🚀 Launch SkillSpark Now
            </Link>
            <button
              onClick={() => {
                playMascotChirp()
                setIntroOpen(true)
              }}
              className="duo-btn duo-btn-white px-7 py-4 text-sm uppercase tracking-wide"
            >
              ✨ Watch Web Intro Again
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-white border-t-2 border-[#E5E7EB] py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-2.5">
            <NutmegMascot size="sm" interactive={false} />
            <div>
              <div className="font-[var(--font-fun)] font-black text-sm text-slate-900">
                SkillSpark — Adaptive Serious-Game Platform for ASD
              </div>
              <div className="text-xs text-slate-500 font-medium">
                Engineered by <strong className="text-slate-700">Swaraj Krishna P P</strong> • CSE Graduate (APJ Abdul Kalam Technological University, 2026)
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 font-semibold max-w-md">
            Supplemental developmental &amp; educational support tool combining computer vision, speech processing, and Q-Learning. Not a clinical diagnostic substitute.
          </p>
        </div>
      </footer>
    </div>
  )
}
