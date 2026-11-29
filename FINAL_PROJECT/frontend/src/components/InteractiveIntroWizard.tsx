import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react'
import NutmegMascot, { MascotMood } from './NutmegMascot'
import ConfettiBurst from './ConfettiBurst'
import { useSensoryStore } from '../store/sensoryStore'
import { playTapSound, playSuccessChime, playFanfare, playGentleNudge, playMascotChirp } from '../utils/soundFx'

interface InteractiveIntroWizardProps {
  open: boolean
  onClose: () => void
}

const ROLE_OPTIONS = [
  {
    id: 'kid',
    emoji: '👦',
    title: "I'm a Student Explorer",
    sub: 'Play camera & voice quests, collect stickers, and build daily streaks!',
    color: 'border-[#1CB0F6] bg-[#EBF9FF]',
  },
  {
    id: 'parent',
    emoji: '👨‍👩‍👧',
    title: "I'm a Parent / Caregiver",
    sub: 'Track 6-domain progress, get daily home transfer tips, and chat with teachers.',
    color: 'border-[#FF9600] bg-[#FFF7E6]',
  },
  {
    id: 'teacher',
    emoji: '👩‍🏫',
    title: "I'm an Educator / Therapist",
    sub: 'Assign 15 adaptive games, review Q-Learning insights, and export 1-Click IEPs.',
    color: 'border-[#58CC02] bg-[#F0FDF4]',
  },
] as const

const FOCUS_GOALS = [
  { id: 'motor', emoji: '🫧', label: 'Attention & Motor Control', tag: 'Level 1' },
  { id: 'emotion', emoji: '🪞', label: 'Emotion & Visual Cues', tag: 'Level 2' },
  { id: 'speech', emoji: '🗣️', label: 'Speech & Communication', tag: 'Level 3' },
  { id: 'social', emoji: '🤝', label: 'Turn-Taking & Real Life', tag: 'Levels 4–5' },
]

export default function InteractiveIntroWizard({ open, onClose }: InteractiveIntroWizardProps) {
  const navigate = useNavigate()
  const { markIntroSeen, addHeroXp } = useSensoryStore()

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [selectedRole, setSelectedRole] = useState<'kid' | 'parent' | 'teacher'>('kid')
  const [selectedGoal, setSelectedGoal] = useState<string>('emotion')
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null)
  const [quizCorrect, setQuizCorrect] = useState(false)
  const [wrongShake, setWrongShake] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTapSound()
        markIntroSeen()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, markIntroSeen, onClose])

  const goToStep = (next: 1 | 2 | 3 | 4) => {
    setDirection(next >= step ? 1 : -1)
    setStep(next)
  }

  const slideVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 44 : -44 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -44 : 44 }),
  }

  if (!open) return null

  const progressPct = step === 1 ? 25 : step === 2 ? 50 : step === 3 ? 75 : 100

  const mascotMood: MascotMood =
    step === 4 || quizCorrect ? 'cheering' : step === 3 ? 'excited' : 'happy'

  const handleClose = () => {
    playTapSound()
    markIntroSeen()
    onClose()
  }

  const handlePickRole = (role: 'kid' | 'parent' | 'teacher') => {
    playTapSound()
    setSelectedRole(role)
    goToStep(3)
  }

  const handleQuizPick = (id: string, isRight: boolean) => {
    setQuizAnswer(id)
    if (isRight) {
      playSuccessChime()
      setQuizCorrect(true)
      setWrongShake(false)
      setShowConfetti(true)
      addHeroXp(20)
      setTimeout(() => {
        setShowConfetti(false)
        playFanfare()
        goToStep(4)
      }, 900)
    } else {
      playGentleNudge()
      setWrongShake(true)
      setTimeout(() => setWrongShake(false), 500)
    }
  }

  const handleEnterPortal = () => {
    playFanfare()
    markIntroSeen()
    onClose()
    navigate(`/login?role=${selectedRole}`)
  }

  return (
    <div className="fixed inset-0 z-[90] bg-slate-900/55 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <ConfettiBurst active={showConfetti} count={30} />

      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 18 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="w-full max-w-2xl bg-white rounded-3xl border-3 border-slate-200 shadow-2xl overflow-hidden my-auto"
      >
        {/* Top Progress Header (pill progress bar) */}
        <div className="px-6 py-4 border-b-2 border-slate-100 flex items-center gap-4 bg-white">
          <button
            onClick={handleClose}
            aria-label="Close intro"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <motion.div
              className="h-full rounded-full bg-[#58CC02] relative"
              initial={{ width: '25%' }}
              animate={{ width: `${progressPct}%` }}
              transition={{ type: 'spring', stiffness: 200, damping: 22 }}
            >
              <div className="absolute top-0.5 left-2 right-2 h-1 rounded-full bg-white/40" />
            </motion.div>
          </div>

          <span className="text-xs font-black text-slate-400 font-mono">
            {step}/4
          </span>
        </div>

        {/* Dynamic Body Content */}
        <div className="p-6 sm:p-9 min-h-[410px] flex flex-col justify-between bg-[#FFFFFF] overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            {step === 1 && (
              <motion.div
                key="intro-step-1"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center text-center space-y-5 my-auto"
              >
                <div className="relative">
                  <NutmegMascot
                    mood="happy"
                    size="xl"
                    onClick={() => playMascotChirp()}
                  />
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 text-xs font-black"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Tap Nutmeg to say hi!
                  </motion.div>
                </div>

                <div className="space-y-2.5 max-w-lg">
                  <h2 className="font-[var(--font-fun)] font-black text-3xl sm:text-4xl text-slate-900 leading-tight">
                    Welcome to <span className="text-[#58CC02]">SkillSpark!</span>
                  </h2>
                  <p className="text-slate-600 text-sm sm:text-base font-semibold leading-relaxed">
                    An adaptive serious-game platform for children with ASD — blending{' '}
                    <span className="text-[#1CB0F6] font-extrabold">Computer Vision</span>,{' '}
                    <span className="text-[#FF9600] font-extrabold">Speech Processing</span>, and{' '}
                    <span className="text-[#A855F7] font-extrabold">Q-Learning</span> across 15 playful quests.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 w-full pt-2">
                  {[
                    { icon: '📷', label: 'MediaPipe CV' },
                    { icon: '🧠', label: 'Q-Learning AI' },
                    { icon: '🎙️', label: 'Magic Mic ASR' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 rounded-2xl border-2 border-slate-200 bg-slate-50/70 text-center"
                    >
                      <div className="text-2xl mb-1">{item.icon}</div>
                      <div className="text-xs font-black text-slate-700">{item.label}</div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="intro-step-2"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5 my-auto"
              >
                <div className="flex items-center gap-4">
                  <NutmegMascot mood="happy" size="md" />
                  <div className="flex-1 p-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50 font-bold text-slate-800 text-sm">
                    Who will be using SkillSpark first? Pick a portal below!
                  </div>
                </div>

                <div className="grid gap-3">
                  {ROLE_OPTIONS.map((opt) => {
                    const active = selectedRole === opt.id
                    return (
                      <button
                        key={opt.id}
                        onClick={() => handlePickRole(opt.id)}
                        className={`p-4 rounded-2xl border-2 border-b-4 text-left flex items-center gap-4 transition-all cursor-pointer active:translate-y-0.5 ${
                          active
                            ? `${opt.color} shadow-sm`
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="w-14 h-14 rounded-2xl bg-white border-2 border-slate-200 flex items-center justify-center text-3xl shrink-0">
                          {opt.emoji}
                        </div>
                        <div className="flex-1">
                          <div className="font-[var(--font-fun)] font-black text-base text-slate-900">
                            {opt.title}
                          </div>
                          <div className="text-xs text-slate-600 font-medium mt-0.5">
                            {opt.sub}
                          </div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="intro-step-3"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5 my-auto"
              >
                <div className="flex items-center gap-4">
                  <NutmegMascot mood={mascotMood} size="md" />
                  <div className="flex-1 p-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50 font-bold text-slate-800 text-sm">
                    Try a quick 1-tap <span className="text-[#1CB0F6] font-black">Emotion Mirror</span> warm-up! How is Nutmeg feeling right now?
                  </div>
                </div>

                {/* Goal Focus Pill Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {FOCUS_GOALS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        playTapSound()
                        setSelectedGoal(g.id)
                      }}
                      className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        selectedGoal === g.id
                          ? 'border-[#1CB0F6] bg-[#EBF9FF] text-slate-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-base">
                        <span>{g.emoji}</span>
                        <span className="text-[10px] font-black text-slate-400">{g.tag}</span>
                      </div>
                      <div className="text-[11px] font-extrabold mt-1 leading-tight">{g.label}</div>
                    </button>
                  ))}
                </div>

                {/* Interactive Mini-Challenge */}
                <motion.div
                  animate={wrongShake ? { x: [-8, 8, -6, 6, 0] } : {}}
                  transition={{ duration: 0.35 }}
                  className="p-5 rounded-2xl border-2 border-slate-200 bg-[#F7F9FC] space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                      Sample Mini-Quest (+20 XP)
                    </span>
                    <NutmegMascot mood="cheering" size="sm" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: 'happy', label: '😊 Happy & Proud!', right: true },
                      { id: 'sleepy', label: '😴 Super Sleepy', right: false },
                      { id: 'angry', label: '😠 Grumpy', right: false },
                      { id: 'shy', label: '🙈 Hiding', right: false },
                    ].map((choice) => {
                      const picked = quizAnswer === choice.id
                      return (
                        <button
                          key={choice.id}
                          onClick={() => handleQuizPick(choice.id, choice.right)}
                          className={`p-3.5 rounded-2xl border-2 border-b-4 font-black text-sm text-left transition-all cursor-pointer active:translate-y-0.5 ${
                            picked && choice.right
                              ? 'border-[#58CC02] bg-[#D7FFB8] text-[#3B8700]'
                              : picked && !choice.right
                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                              : 'border-slate-200 bg-white hover:border-[#1CB0F6] text-slate-800'
                          }`}
                        >
                          {choice.label}
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="intro-step-4"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center text-center space-y-5 my-auto"
              >
                <NutmegMascot mood="cheering" size="xl" />
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D7FFB8] border-2 border-[#58CC02] text-[#3B8700] text-xs font-black">
                  <CheckCircle2 className="w-4 h-4" /> Awesome! +20 Hero XP Earned
                </div>
                <div className="space-y-2 max-w-md">
                  <h3 className="font-[var(--font-fun)] font-black text-3xl text-slate-900">
                    You&apos;re All Set to Explore!
                  </h3>
                  <p className="text-sm text-slate-600 font-semibold leading-relaxed">
                    Your 15 adaptive quests across attention, emotions, speech, turn-taking, and real-world simulations are unlocked and ready.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Controls */}
          <div className="pt-6 mt-6 border-t-2 border-slate-100 flex items-center justify-between gap-3">
            {step > 1 && step < 4 ? (
              <button
                onClick={() => {
                  playTapSound()
                  goToStep(step > 1 ? ((step - 1) as 1 | 2 | 3) : 1)
                }}
                className="duo-btn duo-btn-white px-5 py-3 text-xs uppercase tracking-wider"
              >
                ← Back
              </button>
            ) : (
              <button
                onClick={handleClose}
                className="text-xs font-black uppercase tracking-wider text-slate-400 hover:text-slate-700 cursor-pointer px-2 py-2"
              >
                Explore Homepage →
              </button>
            )}

            {step === 1 && (
              <button
                onClick={() => {
                  playTapSound()
                  goToStep(2)
                }}
                className="duo-btn duo-btn-green px-7 py-3.5 text-sm uppercase tracking-wider"
              >
                <span>Let&apos;s Begin</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 2 && (
              <button
                onClick={() => {
                  playTapSound()
                  goToStep(3)
                }}
                className="duo-btn duo-btn-green px-7 py-3.5 text-sm uppercase tracking-wider"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 3 && (
              <button
                onClick={() => {
                  playTapSound()
                  goToStep(4)
                }}
                className="duo-btn duo-btn-blue px-6 py-3 text-xs uppercase tracking-wider"
              >
                {quizCorrect ? 'Next Step →' : 'Skip Warm-Up →'}
              </button>
            )}

            {step === 4 && (
              <button
                onClick={handleEnterPortal}
                className="duo-btn duo-btn-green px-8 py-4 text-sm uppercase tracking-wider flex-1 sm:flex-none"
              >
                <span>🚀 Enter {selectedRole === 'kid' ? 'Student' : selectedRole === 'parent' ? 'Parent' : 'Educator'} Portal</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
