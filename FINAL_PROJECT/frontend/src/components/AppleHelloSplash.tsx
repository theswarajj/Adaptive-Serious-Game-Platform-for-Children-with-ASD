import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import { getAccountProfileKey, useAuthStore } from '../store/authStore'
import { useSensoryStore } from '../store/sensoryStore'
import { playSuccessChime, playTapSound } from '../utils/soundFx'
import UserAvatar from './UserAvatar'
import { GlassButton3D } from './PremiumMotion'

const HELLO_STROKES = [
  { d: 'M 28 24 C 24 44, 24 68, 24 84', delay: 0.05, dur: 0.28 },
  { d: 'M 24 60 C 28 42, 48 40, 52 56 L 52 80 C 52 86, 62 85, 72 74', delay: 0.24, dur: 0.34 },
  { d: 'M 72 74 C 86 68, 106 60, 102 48 C 98 38, 76 42, 74 60 C 72 78, 92 86, 116 74', delay: 0.5, dur: 0.36 },
  { d: 'M 116 74 C 134 54, 150 28, 144 16 C 138 10, 128 28, 130 62 C 132 82, 144 86, 162 72', delay: 0.78, dur: 0.34 },
  { d: 'M 162 72 C 180 54, 196 28, 190 16 C 184 10, 174 28, 176 62 C 178 82, 190 86, 208 72', delay: 1.04, dur: 0.34 },
  { d: 'M 232 48 C 210 48, 208 82, 232 82 C 254 82, 256 48, 232 48 C 228 56, 242 66, 272 60', delay: 1.32, dur: 0.38 },
]

const ROLE_LABELS: Record<string, string> = {
  kid: 'Student Explorer Space',
  student: 'Student Explorer Space',
  parent: 'Parent & Caregiver Portal',
  teacher: 'Educator Console',
}

export default function AppleHelloSplash() {
  const { isLoggedIn, pendingGreeting, dismissGreeting, role, name, userId, childId, username, profiles } =
    useAuthStore()
  const calmMode = useSensoryStore((s) => s.calmMode)

  const accountKey = getAccountProfileKey(role, userId, childId, username)
  const profile = profiles[accountKey] || {}
  const displayName = profile.displayName || name || 'Friend'
  const firstName = displayName.split(' ')[0]

  useEffect(() => {
    if (!isLoggedIn || !pendingGreeting) return
    playSuccessChime()
    const timer = window.setTimeout(() => {
      dismissGreeting()
    }, calmMode ? 1400 : 2900)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismissGreeting()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [isLoggedIn, pendingGreeting, dismissGreeting, calmMode])

  const showSplash = Boolean(isLoggedIn && pendingGreeting)

  return (
    <AnimatePresence>
      {showSplash && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: calmMode ? 0.18 : 0.38, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => {
            playTapSound()
            dismissGreeting()
          }}
          className="fixed inset-0 z-[100] hero-mesh-bg flex flex-col items-center justify-center p-6 cursor-pointer select-none overflow-hidden"
        >
          {/* Ambient Daylight Halos */}
          {!calmMode && (
            <div aria-hidden className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1.15, opacity: 0.5 }}
                transition={{ duration: 1.8, ease: 'easeOut' }}
                className="w-[460px] h-[460px] rounded-full blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(28,176,246,0.22) 0%, rgba(88,204,2,0.16) 50%, rgba(255,150,0,0.14) 85%, transparent 100%)',
                }}
              />
            </div>
          )}

          <motion.div
            initial={calmMode ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={calmMode ? { opacity: 0 } : { opacity: 0, y: -12, scale: 1.02 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 glass-surface-elevated px-8 py-10 sm:px-14 sm:py-12 max-w-lg w-full text-center space-y-6"
          >
            {/* Signature Apple-Inspired Cursive "hello" Stroke Draw Animation */}
            <div className="relative mx-auto w-full max-w-[300px] pt-1">
              <svg
                viewBox="0 0 300 104"
                className="w-full h-24 overflow-visible drop-shadow-[0_6px_18px_rgba(28,176,246,0.16)]"
                aria-label="Hello"
              >
                <defs>
                  <linearGradient id="helloStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#1CB0F6" />
                    <stop offset="38%" stopColor="#58CC02" />
                    <stop offset="72%" stopColor="#FF9600" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                {HELLO_STROKES.map((s, idx) => (
                  <motion.path
                    key={idx}
                    d={s.d}
                    fill="none"
                    stroke="url(#helloStrokeGrad)"
                    strokeWidth={5.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={calmMode ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.25 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={
                      calmMode
                        ? { duration: 0 }
                        : {
                            pathLength: { duration: s.dur, delay: s.delay, ease: [0.22, 1, 0.36, 1] },
                            opacity: { duration: 0.12, delay: s.delay },
                          }
                    }
                  />
                ))}
              </svg>
            </div>

            {/* Personalized Name & User DP Reveal */}
            <motion.div
              initial={calmMode ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: calmMode ? 0 : 0.72, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-3"
            >
              <div className="flex items-center justify-center">
                <UserAvatar avatar={profile.avatar} name={displayName} size="xl" />
              </div>

              <div className="space-y-1">
                <h2 className="font-[var(--font-display)] font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight">
                  Welcome back, <span className="text-[#1CB0F6]">{firstName}</span>
                </h2>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-xs font-bold text-slate-600">
                  <Sparkles className="w-3.5 h-3.5 text-[#58CC02]" />
                  <span>{ROLE_LABELS[role || 'kid'] || 'Learning Workspace'}</span>
                </div>
              </div>
            </motion.div>

            {/* Quick Progress Sweep + Continue */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: calmMode ? 0 : 1.05 }}
              className="space-y-3 pt-1"
            >
              {!calmMode && (
                <div className="w-44 h-1.5 rounded-full bg-slate-200/80 overflow-hidden mx-auto">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-[#1CB0F6] via-[#58CC02] to-[#FF9600]"
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 2.5, ease: 'easeInOut' }}
                  />
                </div>
              )}

              <GlassButton3D
                variant="frosted"
                onClick={() => dismissGreeting()}
                className="px-5 py-2.5 text-xs"
              >
                <span>Enter Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </GlassButton3D>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
