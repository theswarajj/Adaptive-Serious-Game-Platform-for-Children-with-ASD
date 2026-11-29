import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Nutmeg3D, { type Squirrel3DAction } from './Nutmeg3D'
import { useSensoryStore } from '../store/sensoryStore'
import {
  playSquirrelChirp,
  playSquirrelHidePeek,
  playSquirrelGuideDing,
  playSquirrelNibble,
  playSquirrelSpinYay,
  playTapSound,
} from '../utils/soundFx'

export interface SquirrelGuideTarget {
  id: string
  selector: string
  label: string
  message: string
  icon: string
}

interface SquirrelGuideCompanionProps {
  studentName?: string
  guideTargets: SquirrelGuideTarget[]
  passiveIdleMs?: number
  gentleNudgeMs?: number
}

const COZY_QUOTES = [
  'Move your mouse or tap me—I follow along! Tap an option below to jump straight there.',
  'Watch me nibble my golden acorn or do a sparkly 3D backflip trick!',
  'Take your time and breathe slowly. Every little step helps your skills grow!',
  'Collect shiny stars on your path—tap any guide chip whenever you want help!',
]

export default function SquirrelGuideCompanion({
  studentName = 'friend',
  guideTargets,
  passiveIdleMs = 7500,
  gentleNudgeMs = 16000,
}: SquirrelGuideCompanionProps) {
  const { calmMode } = useSensoryStore()

  // X position across bottom track in viewport percentage (10% .. 84%)
  const [xPct, setXPct] = useState<number>(78)
  const [facingLeft, setFacingLeft] = useState<boolean>(true)
  const [phase, setPhase] = useState<'roam' | 'pause' | 'idle-hide' | 'idle-nudge' | 'guiding'>('pause')
  const [trickAction, setTrickAction] = useState<Squirrel3DAction | null>(null)
  const [bubbleOpen, setBubbleOpen] = useState<boolean>(true)
  const [activeGuide, setActiveGuide] = useState<SquirrelGuideTarget | null>(null)
  const [guideRect, setGuideRect] = useState<DOMRect | null>(null)
  const [quoteIdx, setQuoteIdx] = useState<number>(0)
  const [parked, setParked] = useState<boolean>(false)

  const lastActivityRef = useRef<number>(Date.now())
  const hideSoundPlayedRef = useRef<boolean>(false)
  const nudgeSoundPlayedRef = useRef<boolean>(false)
  const patrolIdxRef = useRef<number>(0)
  const trickTimerRef = useRef<number | null>(null)

  const triggerTrick = useCallback(
    (action: Squirrel3DAction, durationMs: number) => {
      if (trickTimerRef.current) window.clearTimeout(trickTimerRef.current)
      lastActivityRef.current = Date.now()
      setTrickAction(action)
      if (action === 'nibble') playSquirrelNibble()
      else if (action === 'flip') playSquirrelSpinYay()
      else if (action === 'hide' || action === 'peek') playSquirrelHidePeek()
      else playSquirrelChirp()

      if (durationMs > 0) {
        trickTimerRef.current = window.setTimeout(() => {
          setTrickAction(null)
        }, durationMs)
      }
    },
    []
  )

  useEffect(() => {
    return () => {
      if (trickTimerRef.current) window.clearTimeout(trickTimerRef.current)
    }
  }, [])

  const syncGuideRect = useCallback((target: SquirrelGuideTarget | null) => {
    if (!target) {
      setGuideRect(null)
      return
    }
    const el = document.querySelector(target.selector) as HTMLElement | null
    if (!el) {
      setGuideRect(null)
      return
    }
    setGuideRect(el.getBoundingClientRect())
  }, [])

  // Guide the student smoothly toward a UI option
  const guideToTarget = useCallback(
    (target: SquirrelGuideTarget) => {
      lastActivityRef.current = Date.now()
      hideSoundPlayedRef.current = false
      nudgeSoundPlayedRef.current = false
      setTrickAction(null)

      const el = document.querySelector(target.selector) as HTMLElement | null
      setActiveGuide(target)
      setPhase('guiding')
      setBubbleOpen(true)
      playSquirrelGuideDing()

      if (el) {
        el.scrollIntoView({ behavior: calmMode ? 'auto' : 'smooth', block: 'center' })
        setTimeout(() => {
          const rect = el.getBoundingClientRect()
          setGuideRect(rect)
          const centerXPct = ((rect.left + rect.width / 2) / Math.max(window.innerWidth, 320)) * 100
          const clampedPct = Math.max(8, Math.min(82, centerXPct))
          setFacingLeft(clampedPct < xPct)
          setXPct(clampedPct)
        }, 300)
      }
    },
    [calmMode, xPct]
  )

  const clearGuide = useCallback(() => {
    setActiveGuide(null)
    setGuideRect(null)
    setPhase('pause')
  }, [])

  // Keep spotlight aligned during scroll / resize
  useEffect(() => {
    if (!activeGuide) return
    const update = () => syncGuideRect(activeGuide)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    const timer = window.setInterval(update, 450)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.clearInterval(timer)
    }
  }, [activeGuide, syncGuideRect])

  // User activity monitor: inactivity -> 3D bush crouch & peek -> pop-out cheer on wake
  useEffect(() => {
    const onUserActivity = () => {
      const prevPhase = phase
      lastActivityRef.current = Date.now()
      if (prevPhase === 'idle-hide' || prevPhase === 'idle-nudge') {
        hideSoundPlayedRef.current = false
        nudgeSoundPlayedRef.current = false
        setPhase('pause')
        triggerTrick('cheer', 1200)
        setQuoteIdx(i => (i + 1) % COZY_QUOTES.length)
      }
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach(ev => window.addEventListener(ev, onUserActivity, { passive: true }))

    const idleInterval = window.setInterval(() => {
      const idleFor = Date.now() - lastActivityRef.current
      if (activeGuide || parked || trickAction) return

      if (idleFor >= gentleNudgeMs) {
        if (!nudgeSoundPlayedRef.current) {
          nudgeSoundPlayedRef.current = true
          playSquirrelChirp()
        }
        setPhase('idle-nudge')
        setBubbleOpen(true)
      } else if (idleFor >= passiveIdleMs) {
        if (!hideSoundPlayedRef.current) {
          hideSoundPlayedRef.current = true
          playSquirrelHidePeek()
        }
        setPhase('idle-hide')
      }
    }, 1000)

    return () => {
      events.forEach(ev => window.removeEventListener(ev, onUserActivity))
      window.clearInterval(idleInterval)
    }
  }, [phase, activeGuide, parked, trickAction, passiveIdleMs, gentleNudgeMs, triggerTrick])

  // Natural bounding patrol + spontaneous acorn-nibbling stops when active
  useEffect(() => {
    if (calmMode || parked || activeGuide || trickAction || phase === 'idle-hide' || phase === 'idle-nudge') {
      return
    }
    const waypoints = [78, 52, 22, 44, 72]
    const walkTimer = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= passiveIdleMs - 600) return
      setPhase(prev => {
        if (prev === 'roam') {
          // Every second pause, Nutmeg casually nibbles an acorn for a moment!
          if (patrolIdxRef.current % 2 === 1) {
            setTrickAction('nibble')
            window.setTimeout(() => setTrickAction(t => (t === 'nibble' ? null : t)), 2600)
          }
          return 'pause'
        }
        patrolIdxRef.current = (patrolIdxRef.current + 1) % waypoints.length
        const nextX = waypoints[patrolIdxRef.current]
        setXPct(cur => {
          setFacingLeft(nextX < cur)
          return nextX
        })
        return 'roam'
      })
    }, 3400)

    return () => window.clearInterval(walkTimer)
  }, [calmMode, parked, activeGuide, trickAction, phase, passiveIdleMs])

  const active3DAction: Squirrel3DAction =
    trickAction
      ? trickAction
      : phase === 'idle-hide'
      ? 'hide'
      : phase === 'idle-nudge'
      ? 'peek'
      : phase === 'guiding'
      ? 'guide'
      : phase === 'roam'
      ? 'walk'
      : 'idle'

  const bubbleOnLeft = xPct > 52

  const activeMessage =
    active3DAction === 'hide'
      ? `Peek-a-boo! I'm hiding in the 3D oak leaves—move or tap me anytime, ${studentName}!`
      : active3DAction === 'peek'
      ? guideTargets[0]
        ? `Psst ${studentName}! Tap "${guideTargets[0].label}" below and I'll guide you straight there!`
        : `Hey ${studentName}! Tap any action or guide pill below!`
      : active3DAction === 'nibble'
      ? `Munch munch... delicious golden acorn! Ready for your next quest step, ${studentName}?`
      : active3DAction === 'flip'
      ? `Weee! 3D Spin Jump! Let's bring that joyful energy into the next game!`
      : activeGuide
      ? activeGuide.message
      : COZY_QUOTES[quoteIdx]

  return (
    <>
      {/* Interactive Glowing Spotlight Ring around Guided Option */}
      <AnimatePresence>
        {activeGuide && guideRect && (
          <motion.div
            key={`spotlight-${activeGuide.id}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="fixed z-40 pointer-events-none rounded-3xl border-4 border-amber-400 shadow-[0_0_0_6px_rgba(251,191,36,0.28),0_18px_40px_rgba(245,158,11,0.3)]"
            style={{
              top: Math.max(8, guideRect.top - 8),
              left: Math.max(8, guideRect.left - 8),
              width: guideRect.width + 16,
              height: guideRect.height + 16,
            }}
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 1.1, repeat: Infinity }}
              className="absolute -top-9 left-4 px-3 py-1 rounded-full bg-amber-400 text-amber-950 font-black text-xs shadow-md border-2 border-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>🐿️</span>
              <span>Here! {activeGuide.label}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom 3D Walking Track & Floating Companion */}
      <div className="fixed inset-x-0 bottom-0 h-0 z-[45] pointer-events-none select-none">
        {!calmMode && !parked && active3DAction === 'walk' && (
          <div className="fixed bottom-2 inset-x-10 h-1 border-b-2 border-dashed border-amber-400/50 pointer-events-none hidden sm:block" />
        )}

        <motion.div
          animate={{ left: `${parked ? 84 : xPct}%` }}
          transition={{
            duration: calmMode ? 0.3 : phase === 'guiding' ? 1.0 : 2.35,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="fixed bottom-1.5 pointer-events-auto"
        >
          <div className="-translate-x-1/2 flex items-end gap-2">
            {/* Floating Interactive Speech Bubble + Trick & Option Guide Pills */}
            <AnimatePresence>
              {bubbleOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.92 }}
                  className={`p-3.5 bg-white/95 backdrop-blur-md rounded-3xl border-2 border-amber-300 shadow-2xl w-72 sm:w-80 text-xs text-slate-800 space-y-2.5 relative mb-3 ${
                    bubbleOnLeft ? 'order-1' : 'order-2'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-[11px] uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                      <span>🐿️</span>
                      <span>
                        {active3DAction === 'hide' || active3DAction === 'peek'
                          ? 'Nutmeg (3D Peek)'
                          : phase === 'guiding'
                          ? 'Nutmeg 3D Guide'
                          : 'Nutmeg 3D Companion'}
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {activeGuide && (
                        <button
                          type="button"
                          onClick={() => {
                            playTapSound()
                            clearGuide()
                          }}
                          className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer"
                        >
                          Done
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playTapSound()
                          setBubbleOpen(false)
                        }}
                        title="Hide speech bubble"
                        className="w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-200 text-[10px] font-black text-slate-500 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <p className="font-bold text-slate-700 leading-snug">{activeMessage}</p>

                  {/* Cute Playful 3D Squirrel Action Tricks */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => triggerTrick('nibble', 3200)}
                      className={`px-2 py-1 rounded-xl text-[10px] font-black border cursor-pointer transition-all ${
                        active3DAction === 'nibble'
                          ? 'bg-amber-400 text-amber-950 border-amber-500'
                          : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                      }`}
                    >
                      🌰 Nibble
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerTrick('flip', 960)}
                      className={`px-2 py-1 rounded-xl text-[10px] font-black border cursor-pointer transition-all ${
                        active3DAction === 'flip'
                          ? 'bg-sky-400 text-white border-sky-500'
                          : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200'
                      }`}
                    >
                      🤸 Flip!
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerTrick('cheer', 1600)}
                      className="px-2 py-1 rounded-xl text-[10px] font-black border bg-pink-50 hover:bg-pink-100 text-pink-900 border-pink-200 cursor-pointer transition-all"
                    >
                      🎉 Cheer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (trickAction === 'hide') {
                          setTrickAction(null)
                          triggerTrick('cheer', 1000)
                        } else {
                          triggerTrick('hide', 0)
                        }
                      }}
                      className={`px-2 py-1 rounded-xl text-[10px] font-black border cursor-pointer transition-all ${
                        active3DAction === 'hide'
                          ? 'bg-emerald-500 text-white border-emerald-600'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
                      }`}
                    >
                      {active3DAction === 'hide' ? '👋 Pop!' : '🌿 Peek'}
                    </button>
                  </div>

                  {/* Student Option Guide Chips */}
                  {guideTargets.length > 0 && (
                    <div className="pt-1.5 border-t border-amber-100 space-y-1.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Guide Me To An Option:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {guideTargets.map(target => {
                          const isGuidingThis = activeGuide?.id === target.id
                          return (
                            <button
                              key={target.id}
                              type="button"
                              onClick={() => guideToTarget(target)}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1 border ${
                                isGuidingThis
                                  ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-xs'
                                  : 'bg-white hover:bg-amber-50 text-slate-800 border-slate-200 hover:border-amber-300'
                              }`}
                            >
                              <span>{target.icon}</span>
                              <span>{target.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Transparent Real-Time 3D WebGL Squirrel Character */}
            <div className={`relative flex flex-col items-center ${bubbleOnLeft ? 'order-2' : 'order-1'}`}>
              <Nutmeg3D
                action={active3DAction}
                facingLeft={facingLeft}
                calmMode={calmMode}
                sizePx={138}
                onClick={() => {
                  lastActivityRef.current = Date.now()
                  if (phase === 'idle-hide' || phase === 'idle-nudge' || trickAction === 'hide') {
                    clearGuide()
                    triggerTrick('cheer', 1400)
                  } else {
                    const nextTricks: Squirrel3DAction[] = ['cheer', 'nibble', 'flip']
                    const pick = nextTricks[quoteIdx % nextTricks.length]
                    triggerTrick(pick, pick === 'flip' ? 960 : 2200)
                  }
                  setBubbleOpen(true)
                  setQuoteIdx(q => (q + 1) % COZY_QUOTES.length)
                }}
              />

              {/* Compact Ground Pill Control */}
              <div className="-mt-3 flex items-center gap-1 relative z-10">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound()
                    setParked(p => !p)
                  }}
                  className="px-2.5 py-0.5 rounded-full bg-white/95 border border-slate-200 text-[9px] font-black text-slate-600 hover:text-slate-900 shadow-xs cursor-pointer"
                >
                  {parked ? '🐾 Walk' : '🏠 Rest'}
                </button>
                {!bubbleOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      playSquirrelChirp()
                      setBubbleOpen(true)
                    }}
                    className="px-2.5 py-0.5 rounded-full bg-amber-400 border border-amber-500 text-[9px] font-black text-amber-950 shadow-xs cursor-pointer"
                  >
                    💬 Guide
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  )
}
