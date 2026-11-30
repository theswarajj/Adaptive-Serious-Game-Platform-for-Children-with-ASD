import { useState, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  Sparkles,
  Play,
  ArrowRight,
  Camera,
  Mic,
  Box,
  Volume2,
  VolumeX,
  Moon,
  Sun,
  CheckCircle2,
  Gamepad2,
  HeartHandshake,
  GraduationCap,
  ShieldCheck,
  Sliders,
  Users,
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
import SlideDrawer from '../components/SlideDrawer'
import {
  AmbientAuroraBg,
  AnimatedCounter,
  FloatingPageDock,
  GlassButton3D,
  GlassLink3D,
  ScrollReveal,
  SpotlightGlassCard,
  TiltCard3D,
} from '../components/PremiumMotion'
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
  playGameLaunchSound,
} from '../utils/soundFx'

const Nutmeg3D = lazy(() => import('../components/Nutmeg3D'))

const LEVEL_STYLES: Record<
  number,
  { hex: string; pill: string; tile: string; glow: string }
> = {
  1: {
    hex: '#1CB0F6',
    pill: 'bg-sky-500/12 text-sky-700 border-sky-300/60',
    tile: 'from-sky-50 to-cyan-50 border-sky-200/80',
    glow: 'rgba(28, 176, 246, 0.16)',
  },
  2: {
    hex: '#8B5CF6',
    pill: 'bg-violet-500/12 text-violet-700 border-violet-300/60',
    tile: 'from-violet-50 to-fuchsia-50 border-violet-200/80',
    glow: 'rgba(139, 92, 246, 0.16)',
  },
  3: {
    hex: '#FF9600',
    pill: 'bg-amber-500/12 text-amber-800 border-amber-300/60',
    tile: 'from-amber-50 to-orange-50 border-amber-200/80',
    glow: 'rgba(255, 150, 0, 0.16)',
  },
  4: {
    hex: '#58CC02',
    pill: 'bg-emerald-500/12 text-emerald-800 border-emerald-300/60',
    tile: 'from-emerald-50 to-lime-50 border-emerald-200/80',
    glow: 'rgba(88, 204, 2, 0.16)',
  },
  5: {
    hex: '#14B8A6',
    pill: 'bg-teal-500/12 text-teal-800 border-teal-300/60',
    tile: 'from-teal-50 to-sky-50 border-teal-200/80',
    glow: 'rgba(20, 184, 166, 0.16)',
  },
}

const MINI_TRIALS = [
  {
    id: 1,
    tag: 'Emotion Cue',
    prompt: 'How is Nutmeg feeling right now?',
    options: [
      { id: 'happy', label: '😊 Happy & Bright', correct: true },
      { id: 'sleepy', label: '😴 Super Sleepy', correct: false },
    ],
    successMsg: 'Nice catch! Mirroring joyful smiles builds confidence.',
  },
  {
    id: 2,
    tag: 'Turn-Taking',
    prompt: 'The signal just turned GREEN. What comes next?',
    options: [
      { id: 'look-go', label: '👀 Look calmly, then go', correct: true },
      { id: 'rush', label: '🏃 Rush right away', correct: false },
    ],
    successMsg: 'Awesome! Calm pauses make everyday transitions easier.',
  },
]

type LevelFilterId = 'all' | '1' | '2' | '3' | '4' | '5'

export default function LandingPage() {
  const {
    calmMode,
    soundEnabled,
    heroXp,
    toggleCalmMode,
    toggleSound,
    addHeroXp,
  } = useSensoryStore()
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)

  const [introOpen, setIntroOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [inspectedGame, setInspectedGame] = useState<GameDefinition | null>(null)
  const [levelFilter, setLevelFilter] = useState<LevelFilterId>('all')
  const [trialIndex, setTrialIndex] = useState(0)
  const [pickedOption, setPickedOption] = useState<string | null>(null)
  const [trialDone, setTrialDone] = useState(false)
  const [allDone, setAllDone] = useState(false)
  const [wrongNudge, setWrongNudge] = useState(false)
  const [confettiActive, setConfettiActive] = useState(false)
  const [hero3dTrick, setHero3dTrick] = useState<Squirrel3DAction | null>(null)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })

  const { data: telemetry } = useQuery({
    queryKey: ['system-telemetry'],
    queryFn: apiSystemTelemetry,
    staleTime: 30_000,
    retry: 1,
  })

  const currentTrial = MINI_TRIALS[trialIndex]
  const filteredGames =
    levelFilter === 'all'
      ? GAME_CATALOGUE
      : GAME_CATALOGUE.filter((g) => g.level === Number(levelFilter))

  const handleTrialAnswer = (optId: string, isCorrect: boolean) => {
    setPickedOption(optId)
    if (isCorrect) {
      playSuccessChime()
      setWrongNudge(false)
      setTrialDone(true)
      setHero3dTrick('cheer')
      setConfettiActive(true)
      addHeroXp(15)
      window.setTimeout(() => {
        setConfettiActive(false)
        setHero3dTrick(null)
      }, 1200)
    } else {
      playGentleNudge()
      setWrongNudge(true)
      window.setTimeout(() => setWrongNudge(false), 450)
    }
  }

  const handleNextTrial = () => {
    playTapSound()
    if (trialIndex < MINI_TRIALS.length - 1) {
      setTrialIndex((i) => i + 1)
      setPickedOption(null)
      setTrialDone(false)
    } else {
      playFanfare()
      setAllDone(true)
      setConfettiActive(true)
      window.setTimeout(() => setConfettiActive(false), 1200)
    }
  }

  const handleResetTrial = () => {
    playTapSound()
    setTrialIndex(0)
    setPickedOption(null)
    setTrialDone(false)
    setAllDone(false)
  }

  const triggerTrick = (action: Squirrel3DAction, ms: number) => {
    setHero3dTrick(action)
    if (action === 'nibble') playSquirrelNibble()
    else if (action === 'flip') playSquirrelSpinYay()
    else playSquirrelChirp()
    window.setTimeout(() => setHero3dTrick(null), ms)
  }

  return (
    <div
      className={`min-h-screen relative overflow-x-clip transition-colors duration-300 ${calmMode ? 'calm-theme bg-[#F4F7F3] text-slate-800' : 'hero-mesh-bg text-slate-900'
        }`}
    >
      <AmbientAuroraBg />
      <ConfettiBurst active={confettiActive} count={32} />
      <InteractiveIntroWizard open={introOpen} onClose={() => setIntroOpen(false)} />

      {/* Mobile Navigation Drawer */}
      <SlideDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        title="SkillSpark"
        subtitle="Quick navigation"
        icon="✨"
        widthClass="max-w-xs"
      >
        <div className="space-y-2.5">
          {[
            { href: '#games', label: 'All 15 Quests', icon: <Gamepad2 className="w-4 h-4 text-[#1CB0F6]" /> },
            { href: '#how', label: 'How It Works', icon: <Sliders className="w-4 h-4 text-[#FF9600]" /> },
            { href: '#portals', label: 'Portals', icon: <Users className="w-4 h-4 text-[#58CC02]" /> },
          ].map((nav) => (
            <a
              key={nav.href}
              href={nav.href}
              onClick={() => {
                playTapSound()
                setMobileMenuOpen(false)
              }}
              className="flex items-center gap-3 p-3.5 rounded-2xl glass-pill hover:bg-white text-slate-800 font-bold text-sm no-underline transition-all"
            >
              {nav.icon}
              <span>{nav.label}</span>
            </a>
          ))}
          <div className="pt-4 border-t border-slate-200/70 space-y-2.5">
            <GlassButton3D
              variant="frosted"
              onClick={() => {
                setMobileMenuOpen(false)
                setIntroOpen(true)
              }}
              className="w-full py-3 text-xs uppercase tracking-wider"
            >
              <Sparkles className="w-4 h-4 text-[#1CB0F6]" />
              <span>30s Tour</span>
            </GlassButton3D>
            <GlassLink3D
              to="/login"
              variant="green"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-3 text-xs uppercase tracking-wider"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Sign In</span>
            </GlassLink3D>
          </div>
        </div>
      </SlideDrawer>

      {/* Quest Quick Preview Drawer */}
      <SlideDrawer
        open={Boolean(inspectedGame)}
        onClose={() => setInspectedGame(null)}
        side="right"
        title={inspectedGame?.name}
        subtitle={inspectedGame ? `Level ${inspectedGame.level} • ${LEVEL_INFO[inspectedGame.level]?.name}` : ''}
        icon={inspectedGame?.icon}
      >
        {inspectedGame && (
          <div className="space-y-5">
            <div className="p-5 rounded-3xl glass-surface flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-4xl shadow-xs shrink-0">
                {inspectedGame.icon}
              </div>
              <p className="text-sm font-medium text-slate-700 leading-relaxed">
                {inspectedGame.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200/80 font-bold text-sky-900 flex items-center gap-2">
                {inspectedGame.needs.camera ? <Camera className="w-4 h-4 text-sky-600" /> : <Gamepad2 className="w-4 h-4 text-sky-600" />}
                <span>{inspectedGame.needs.camera ? 'Camera + Touch' : 'Touch & Keyboard'}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-violet-50/80 border border-violet-200/80 font-bold text-violet-900 flex items-center gap-2">
                {inspectedGame.needs.microphone ? <Mic className="w-4 h-4 text-violet-600" /> : <ShieldCheck className="w-4 h-4 text-violet-600" />}
                <span>{inspectedGame.needs.microphone ? 'Voice + Choice Cards' : 'Calm Mode Ready'}</span>
              </div>
            </div>

            <GlassLink3D
              to={isLoggedIn ? `/kid/games/${inspectedGame.id}` : '/login?role=kid'}
              variant="green"
              onClick={() => playGameLaunchSound(inspectedGame.level)}
              className="w-full py-3.5 text-sm uppercase tracking-wider"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isLoggedIn ? `Launch ${inspectedGame.name}` : `Sign In to Play`}</span>
            </GlassLink3D>
          </div>
        )}
      </SlideDrawer>

      {/* ── Floating Liquid-Glass Header ──────────────────────────────────── */}
      <div className="sticky top-0 z-50 px-3 sm:px-6 pt-3 pointer-events-none">
        <header className="max-w-7xl mx-auto rounded-2xl glass-surface px-4 sm:px-5 h-16 flex items-center justify-between gap-3 pointer-events-auto relative overflow-hidden">
          <motion.div
            style={{ scaleX, transformOrigin: '0%' }}
            className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#58CC02] via-[#1CB0F6] to-[#FF9600]"
          />

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTapSound()
                setMobileMenuOpen(true)
              }}
              aria-label="Open menu"
              className="md:hidden w-9 h-9 rounded-xl glass-pill text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link to="/" className="flex items-center gap-2.5 no-underline shrink-0">
              <NutmegMascot size="sm" mood="happy" interactive={false} />
              <div className="leading-none">
                <span className="font-[var(--font-display)] font-bold text-xl sm:text-2xl tracking-tight text-slate-900">
                  Skill<span className="text-[#58CC02]">Spark</span>
                </span>
                <span className="hidden sm:block text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
                  Adaptive Learning
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-bold uppercase tracking-wider text-slate-500">
            <a href="#games" className="hover:text-[#1CB0F6] transition-colors no-underline text-inherit">
              Quests
            </a>
            <a href="#how" className="hover:text-[#FF9600] transition-colors no-underline text-inherit">
              How It Works
            </a>
            <a href="#portals" className="hover:text-[#58CC02] transition-colors no-underline text-inherit">
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <BackendStatusPill />

            <button
              type="button"
              onClick={() => toggleSound()}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              title={soundEnabled ? 'Sounds ON' : 'Sounds OFF'}
              className="w-9 h-9 rounded-xl glass-pill hover:bg-white text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#58CC02]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound()
                toggleCalmMode()
              }}
              aria-label="Toggle sensory calm mode"
              title={calmMode ? 'Calm Mode ON' : 'Calm Mode'}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all border ${calmMode
                ? 'bg-teal-500/15 border-teal-400/60 text-teal-800'
                : 'glass-pill text-slate-600 hover:bg-white'
                }`}
            >
              {calmMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-[#FF9600]" />}
              <span className="hidden xl:inline">{calmMode ? 'Calm ON' : 'Calm'}</span>
            </button>

            <GlassLink3D
              to="/login"
              variant="frosted"
              className="hidden sm:inline-flex px-4 py-2 text-xs uppercase tracking-wider"
            >
              Sign In
            </GlassLink3D>

            <GlassLink3D
              to="/login"
              variant="green"
              className="px-4 sm:px-5 py-2 text-xs uppercase tracking-wider"
            >
              <span>Start</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </GlassLink3D>
          </div>
        </header>
      </div>

      {/* ── Hero Section: Crisp Editorial Left + 3D Spatial Mascot Stage ── */}
      <section className="relative pt-10 pb-14 sm:pt-16 sm:pb-20 px-4 sm:px-6 z-10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Narrative (Essential Content Only) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-pill text-xs font-bold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-[#58CC02] animate-pulse" />
              <span>Sensory-Safe Learning for Autism</span>
            </div>

            <h1 className="font-[var(--font-display)] font-bold text-4xl sm:text-5xl xl:text-[3.6rem] text-slate-900 leading-[1.06]">
              Build social &amp; life skills through{' '}
              <span className="text-[#58CC02]">calm, joyful play.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 font-medium max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Camera, voice, and 3D quests that adapt gently to each child—keeping kids motivated while uniting parents and teachers.
            </p>

            {/* Glass 3D CTA Row */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
              <GlassLink3D
                to="/login"
                variant="green"
                className="w-full sm:w-auto px-8 py-4 text-base"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Start Free Quest</span>
              </GlassLink3D>

              <GlassButton3D
                variant="frosted"
                onClick={() => {
                  playMascotChirp()
                  setIntroOpen(true)
                }}
                className="w-full sm:w-auto px-7 py-4 text-base"
              >
                <Sparkles className="w-5 h-5 text-[#1CB0F6]" />
                <span>30s Guided Tour</span>
              </GlassButton3D>
            </div>

            {/* Quiet 3-Point Trust Strip */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-2 text-xs font-bold text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#58CC02]" /> No harsh buzzers
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1CB0F6]" /> Camera, voice or touch
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#FF9600]" /> Printable progress reports
              </span>
            </div>
          </motion.div>

          {/* Right: 3D Spatial Glass Stage + Instant Mini-Trial */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.52, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <TiltCard3D intensity={6} glowColor="rgba(88, 204, 2, 0.16)" className="p-6 sm:p-7">
              {/* Top Bar of 3D Stage */}
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200/70">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-sky-500/12 border border-sky-300/60 text-sky-700 text-[11px] font-bold">
                    Live Interactive Preview
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-300/60 text-amber-800 text-xs font-bold tabular-nums">
                  <span>⭐</span>
                  <AnimatedCounter value={heroXp} suffix=" XP" />
                </div>
              </div>

              {/* Split inside Card: 3D WebGL Nutmeg + Quick Interactive Prompt */}
              <div className="grid sm:grid-cols-12 gap-5 items-center pt-5">
                <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-sky-50/80 via-white/70 to-emerald-50/70 border border-white p-3 shadow-inner">
                  <Suspense
                    fallback={
                      <NutmegMascot
                        size="xl"
                        mood={trialDone || allDone ? 'cheering' : 'happy'}
                        onClick={() => playMascotChirp()}
                      />
                    }
                  >
                    <Nutmeg3D
                      sizePx={164}
                      calmMode={calmMode}
                      action={hero3dTrick || (trialDone || allDone ? 'cheer' : 'idle')}
                      onClick={() => triggerTrick('flip', 960)}
                    />
                  </Suspense>
                  <div className="flex items-center gap-1.5 mt-1">
                    <button
                      type="button"
                      onClick={() => triggerTrick('nibble', 2600)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold glass-pill hover:bg-white text-amber-800 cursor-pointer"
                    >
                      🌰 Nibble
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerTrick('flip', 960)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold glass-pill hover:bg-white text-sky-700 cursor-pointer"
                    >
                      🤸 Flip
                    </button>
                  </div>
                </div>

                {/* Mini-Trial Controls */}
                <div className="sm:col-span-7 space-y-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-[#58CC02]"
                        animate={{
                          width: allDone
                            ? '100%'
                            : trialDone
                              ? `${((trialIndex + 1) / MINI_TRIALS.length) * 100}%`
                              : `${((trialIndex + 0.4) / MINI_TRIALS.length) * 100}%`,
                        }}
                        transition={{ type: 'spring', stiffness: 240, damping: 24 }}
                      />
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-400 tabular-nums">
                      {allDone ? '2/2' : `${trialIndex + 1}/${MINI_TRIALS.length}`}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    {allDone ? (
                      <motion.div
                        key="done"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="space-y-3 py-2"
                      >
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-800 text-xs font-bold">
                          <CheckCircle2 className="w-4 h-4 text-[#58CC02]" /> Warm-Up Complete!
                        </div>
                        <p className="text-sm font-medium text-slate-600">
                          Ready to explore camera quests, Magic Mic games, or the educator console.
                        </p>
                        <div className="flex items-center gap-2.5">
                          <GlassLink3D to="/login" variant="green" className="flex-1 py-2.5 text-xs">
                            Enter Portal →
                          </GlassLink3D>
                          <GlassButton3D variant="frosted" onClick={handleResetTrial} className="px-3.5 py-2.5 text-xs">
                            <RotateCcw className="w-3.5 h-3.5" />
                          </GlassButton3D>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key={currentTrial.id}
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -12 }}
                        className="space-y-3"
                      >
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B5CF6] block">
                          {currentTrial.tag}
                        </span>
                        <h3 className="font-[var(--font-display)] font-bold text-lg text-slate-900">
                          {currentTrial.prompt}
                        </h3>

                        <motion.div
                          animate={wrongNudge ? { x: [-5, 5, -4, 4, 0] } : {}}
                          transition={{ duration: 0.28 }}
                          className="space-y-2"
                        >
                          {currentTrial.options.map((opt) => {
                            const isPicked = pickedOption === opt.id
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={trialDone}
                                onClick={() => handleTrialAnswer(opt.id, opt.correct)}
                                className={`w-full p-3 rounded-2xl border-2 border-b-4 text-left text-xs sm:text-sm font-bold flex items-center justify-between transition-all cursor-pointer active:translate-y-0.5 ${isPicked && opt.correct
                                  ? 'border-[#58CC02] bg-emerald-50 text-emerald-800'
                                  : isPicked && !opt.correct
                                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                                    : 'border-slate-200/90 bg-white/90 hover:border-[#1CB0F6] text-slate-800'
                                  }`}
                              >
                                <span>{opt.label}</span>
                                {isPicked && opt.correct && <CheckCircle2 className="w-4 h-4 text-[#58CC02]" />}
                              </button>
                            )
                          })}
                        </motion.div>

                        {trialDone && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-bold text-emerald-800">{currentTrial.successMsg}</span>
                            <GlassButton3D variant="green" onClick={handleNextTrial} className="px-3.5 py-1.5 text-xs shrink-0">
                              {trialIndex < MINI_TRIALS.length - 1 ? 'Next →' : 'Finish'}
                            </GlassButton3D>
                          </motion.div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </TiltCard3D>
          </motion.div>
        </div>

        {/* Clean Essential Metrics Strip */}
        <ScrollReveal className="max-w-5xl mx-auto mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {[
            { num: telemetry?.total_games ?? 15, suffix: '', label: 'Interactive Quests', color: 'text-[#58CC02]', glow: 'rgba(88, 204, 2, 0.16)' },
            { num: 5, suffix: '', label: 'Skill Levels', color: 'text-[#1CB0F6]', glow: 'rgba(28, 176, 246, 0.16)' },
            { num: 6, suffix: '', label: 'Skill Domains', color: 'text-[#8B5CF6]', glow: 'rgba(139, 92, 246, 0.16)' },
            { num: 60, suffix: ' FPS', label: 'Smooth Tracking', color: 'text-[#FF9600]', glow: 'rgba(255, 150, 0, 0.16)' },
          ].map((item) => (
            <SpotlightGlassCard
              key={item.label}
              glowColor={item.glow}
              className="rounded-2xl px-5 py-4"
            >
              <div className="text-center sm:text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <AnimatedCounter
                  value={item.num}
                  suffix={item.suffix}
                  className={`font-[var(--font-display)] font-bold text-2xl sm:text-3xl ${item.color}`}
                />
                <span className="text-xs font-bold text-slate-500">{item.label}</span>
              </div>
            </SpotlightGlassCard>
          ))}
        </ScrollReveal>
      </section>

      {/* ── Curriculum Showcase with Floating Glass Level Selector ──────── */}
      <section id="games" className="py-16 px-4 sm:px-6 relative z-10">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-xs font-bold text-sky-700">
                5 Developmental Tiers
              </span>
              <h2 className="font-[var(--font-display)] font-bold text-3xl sm:text-4xl text-slate-900">
                Explore All 15 Quests
              </h2>
            </div>

            <FloatingPageDock<LevelFilterId>
              layoutId="landing-level-dock"
              activeId={levelFilter}
              onChange={setLevelFilter}
              items={[
                { id: 'all', label: 'All (15)' },
                { id: '1', label: 'L1 Focus' },
                { id: '2', label: 'L2 Emotion' },
                { id: '3', label: 'L3 Speech' },
                { id: '4', label: 'L4 Social' },
                { id: '5', label: 'L5 Life Sims' },
              ]}
            />
          </div>

          <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGames.map((game) => {
              const lvl = LEVEL_INFO[game.level]
              const st = LEVEL_STYLES[game.level] || LEVEL_STYLES[1]

              return (
                <TiltCard3D
                  key={game.id}
                  intensity={5}
                  glowColor={st.glow}
                  onClick={() => {
                    playTapSound()
                    setInspectedGame(game)
                  }}
                  className="p-6 cursor-pointer flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.pill}`}>
                        Level {game.level} • {lvl?.name}
                      </span>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        {game.needs.camera && <Camera className="w-3.5 h-3.5 text-sky-500" />}
                        {game.needs.microphone && <Mic className="w-3.5 h-3.5 text-violet-500" />}
                        {game.needs.webgl && <Box className="w-3.5 h-3.5 text-teal-500" />}
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className={`w-13 h-13 rounded-2xl border bg-gradient-to-br ${st.tile} flex items-center justify-center text-3xl shrink-0`}>
                        {game.icon}
                      </div>
                      <h3 className="font-[var(--font-display)] font-bold text-xl text-slate-900 leading-tight">
                        {game.name}
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 font-medium line-clamp-2 leading-relaxed">
                      {game.description}
                    </p>
                  </div>

                  <div
                    className="pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound()
                        setInspectedGame(game)
                      }}
                      className="px-3 py-1.5 rounded-xl glass-pill hover:bg-white text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      Quick View
                    </button>
                    <Link
                      to={isLoggedIn ? `/kid/games/${game.id}` : '/login?role=kid'}
                      onClick={() => playGameLaunchSound(game.level)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1CB0F6] hover:text-[#168AC4] no-underline"
                    >
                      <span>Play</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </TiltCard3D>
              )
            })}
          </motion.div>
        </div>
      </section>

      {/* ── Concise 3-Step Flow ───────────────────────────────────────────── */}
      <section id="how" className="py-14 px-4 sm:px-6 relative z-10">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="font-[var(--font-display)] font-bold text-3xl sm:text-4xl text-slate-900">
              How Every Session Works
            </h2>
            <p className="text-sm text-slate-600 font-medium">
              Designed to feel effortless for kids and insightful for families.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                num: '01',
                title: 'Play Naturally',
                desc: 'Use hand gestures, voice, keyboard, or simple screen taps—every child can participate comfortably.',
                icon: <Camera className="w-5 h-5 text-white" />,
                bg: 'bg-[#1CB0F6]',
                glow: 'rgba(28, 176, 246, 0.16)',
              },
              {
                num: '02',
                title: 'Adapts in Real Time',
                desc: 'Smart pacing adjusts challenge speed and visual hints automatically so frustration stays low.',
                icon: <Sliders className="w-5 h-5 text-white" />,
                bg: 'bg-[#FF9600]',
                glow: 'rgba(255, 150, 0, 0.16)',
              },
              {
                num: '03',
                title: 'Syncs Home & School',
                desc: 'Parents receive calm daily carryover tips while teachers track progress and print IEP reports.',
                icon: <HeartHandshake className="w-5 h-5 text-white" />,
                bg: 'bg-[#58CC02]',
                glow: 'rgba(88, 204, 2, 0.16)',
              },
            ].map((step, idx) => (
              <ScrollReveal key={step.num} delay={idx * 0.08}>
                <SpotlightGlassCard glowColor={step.glow} className="p-6 h-full">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`w-10 h-10 rounded-xl ${step.bg} flex items-center justify-center shadow-xs`}>
                        {step.icon}
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-400">{step.num}</span>
                    </div>
                    <h3 className="font-[var(--font-display)] font-bold text-xl text-slate-900">
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                </SpotlightGlassCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Three Dedicated Role Portals ──────────────────────────────────── */}
      <section id="portals" className="py-16 px-4 sm:px-6 relative z-10">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="font-[var(--font-display)] font-bold text-3xl sm:text-4xl text-slate-900">
              Choose Your Portal
            </h2>
            <p className="text-sm text-slate-600 font-medium">
              Dedicated spaces built for students, parents, and special educators.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                role: 'kid',
                title: 'Student Explorer',
                sub: 'Guided quest path & stickers',
                icon: <Gamepad2 className="w-7 h-7 text-[#1CB0F6]" />,
                tile: 'bg-sky-500/12 border-sky-300/60',
                variant: 'blue' as const,
                points: ['Winding stepping-stone map', 'Calm Mode & break button', 'Collectible rewards'],
                cta: 'Open Student Portal',
                glow: 'rgba(28, 176, 246, 0.16)',
              },
              {
                role: 'parent',
                title: 'Parent & Caregiver',
                sub: 'Daily home carryover & chat',
                icon: <HeartHandshake className="w-7 h-7 text-[#FF9600]" />,
                tile: 'bg-amber-500/12 border-amber-300/60',
                variant: 'amber' as const,
                points: ['6-domain progress tracker', 'Short daily home activities', 'Direct educator messaging'],
                cta: 'Open Parent Portal',
                glow: 'rgba(255, 150, 0, 0.16)',
              },
              {
                role: 'teacher',
                title: 'Teacher & Therapist',
                sub: 'Curriculum & 360° insights',
                icon: <GraduationCap className="w-7 h-7 text-[#58CC02]" />,
                tile: 'bg-emerald-500/12 border-emerald-300/60',
                variant: 'green' as const,
                points: ['Drag-free quest sequencing', 'Review AI recommendations', '1-click printable IEP reports'],
                cta: 'Open Educator Console',
                glow: 'rgba(88, 204, 2, 0.16)',
              },
            ].map((p) => (
              <TiltCard3D key={p.role} glowColor={p.glow} className="p-7 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className={`w-14 h-14 rounded-2xl border ${p.tile} flex items-center justify-center`}>
                    {p.icon}
                  </div>
                  <div>
                    <h3 className="font-[var(--font-display)] font-bold text-2xl text-slate-900">
                      {p.title}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">{p.sub}</p>
                  </div>
                  <ul className="space-y-2 text-xs sm:text-sm font-medium text-slate-600 pl-0 list-none">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#58CC02] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <GlassLink3D to={`/login?role=${p.role}`} variant={p.variant} className="w-full py-3.5 text-sm">
                  <span>{p.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </GlassLink3D>
              </TiltCard3D>
            ))}
          </div>
        </div>
      </section>

      {/* ── Clean Footer ──────────────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-slate-200/80 glass-surface py-10 px-4 sm:px-6 mt-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-3">
            <NutmegMascot size="sm" interactive={false} />
            <div>
              <div className="font-[var(--font-display)] font-bold text-base text-slate-900">
                SkillSpark
              </div>
              <div className="text-xs text-slate-500 font-medium">
                Sensory-Safe Adaptive Learning Platform
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 font-medium max-w-md">
            Supplemental developmental &amp; educational support tool for children with ASD. Not a medical or clinical diagnostic substitute.
          </p>
        </div>
      </footer>
    </div>
  )
}
