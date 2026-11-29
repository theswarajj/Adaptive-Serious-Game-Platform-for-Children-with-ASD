import { useState, useEffect, lazy, Suspense } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, Zap, Lock, User, Eye, EyeOff } from 'lucide-react'
import { useAuthStore, type UserRole } from '../store/authStore'
import { apiLogin } from '../api/client'
import NutmegMascot from '../components/NutmegMascot'
import type { Squirrel3DAction } from '../components/Nutmeg3D'
import {
  playTapSound,
  playSuccessChime,
  playGentleNudge,
  playMascotChirp,
  playSquirrelChirp,
  playSquirrelNibble,
  playSquirrelSpinYay,
} from '../utils/soundFx'

const Nutmeg3D = lazy(() => import('../components/Nutmeg3D'))

const ROLES = [
  {
    role: 'kid' as UserRole,
    backendRole: 'student',
    emoji: '👦',
    label: "I'm a Student",
    desc: 'Play fun games, unlock new levels & earn stars!',
    accentBg: 'bg-[#EBF9FF]',
    accentBorder: 'border-[#1CB0F6]',
    btnClass: 'duo-btn-blue',
    route: '/kid',
    defaultUsername: 'alex',
    defaultSecret: '1234',
    hint: 'Student PIN: 1234',
  },
  {
    role: 'parent' as UserRole,
    backendRole: 'parent',
    emoji: '👨‍👩‍👧',
    label: "I'm a Parent",
    desc: 'Monitor home progress, submit observations & chat with teachers',
    accentBg: 'bg-[#FFF7E6]',
    accentBorder: 'border-[#FF9600]',
    btnClass: 'duo-btn-orange',
    route: '/parent',
    defaultUsername: 'parent',
    defaultSecret: 'parent123',
    hint: 'Demo: parent / parent123',
  },
  {
    role: 'teacher' as UserRole,
    backendRole: 'teacher',
    emoji: '👩‍🏫',
    label: "I'm a Teacher",
    desc: 'Manage classrooms, review AI recommendations & assess skills',
    accentBg: 'bg-[#EAFCE0]',
    accentBorder: 'border-[#58CC02]',
    btnClass: 'duo-btn-green',
    route: '/teacher',
    defaultUsername: 'teacher',
    defaultSecret: 'teacher123',
    hint: 'Demo: teacher / teacher123',
  },
]

export default function LoginPage() {
  const [searchParams] = useSearchParams()
  const [step, setStep] = useState<'pick' | 'credentials'>('pick')
  const [selectedRole, setSelectedRole] = useState<(typeof ROLES)[0] | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [hero3dAction, setHero3dAction] = useState<Squirrel3DAction>('idle')

  const setAuthSession = useAuthStore((s) => s.setAuthSession)
  const navigate = useNavigate()

  // Deep-link preselection from /login?role=kid|parent|teacher
  useEffect(() => {
    const roleParam = searchParams.get('role')
    if (roleParam) {
      const matched = ROLES.find((r) => r.role === roleParam)
      if (matched) {
        setSelectedRole(matched)
        setUsername(matched.defaultUsername)
        setPassword(matched.defaultSecret)
        setStep('credentials')
      }
    }
  }, [searchParams])

  const handleRolePick = (roleObj: (typeof ROLES)[0]) => {
    playTapSound()
    setSelectedRole(roleObj)
    setUsername(roleObj.defaultUsername)
    setPassword(roleObj.defaultSecret)
    setError(null)
    setStep('credentials')
  }

  const handlePerformLogin = async (userToSubmit?: string, passToSubmit?: string) => {
    if (!selectedRole) return
    const uname = (userToSubmit || username).trim()
    const pass = passToSubmit || password
    if (!uname) {
      playGentleNudge()
      setError('Please enter your username')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await apiLogin({
        username: uname,
        password: pass,
        pin: pass,
        role: selectedRole.backendRole,
      })

      if (res && res.success) {
        playSuccessChime()
        setAuthSession(res.user, res.token)
        navigate(selectedRole.route)
      } else {
        playGentleNudge()
        setError('Login failed. Please check your username and credentials.')
      }
    } catch (err: any) {
      playGentleNudge()
      setError(
        err?.message?.replace('API 401: ', '') ||
          'Invalid login credentials. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col justify-between p-6 relative overflow-hidden">
      {/* Subtle Top Navbar */}
      <div className="max-w-xl w-full mx-auto flex items-center justify-between pt-2">
        <Link
          to="/"
          onClick={() => playTapSound()}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors no-underline font-black text-xs uppercase tracking-wider px-3 py-2 rounded-xl bg-white border-2 border-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </Link>

        <div className="flex items-center gap-2">
          <NutmegMascot size="sm" onClick={() => playMascotChirp()} />
          <span className="font-[var(--font-fun)] font-black text-lg text-slate-900">
            Skill<span className="text-[#58CC02]">Spark</span>
          </span>
        </div>
      </div>

      {/* Main Auth Box */}
      <div className="w-full max-w-xl mx-auto my-auto py-8 relative z-10 overflow-hidden">
        <AnimatePresence mode="wait">
          {step === 'pick' ? (
            <motion.div
              key="login-pick"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
            <div className="text-center space-y-2">
              <div className="flex flex-col items-center">
                <Suspense fallback={<NutmegMascot mood="happy" size="lg" className="mx-auto" onClick={() => playMascotChirp()} />}>
                  <Nutmeg3D
                    sizePx={136}
                    action={hero3dAction}
                    onClick={() => {
                      const next: Squirrel3DAction =
                        hero3dAction === 'idle' ? 'nibble' : hero3dAction === 'nibble' ? 'flip' : 'cheer'
                      setHero3dAction(next)
                      if (next === 'nibble') playSquirrelNibble()
                      else if (next === 'flip') playSquirrelSpinYay()
                      else playSquirrelChirp()
                      window.setTimeout(() => setHero3dAction('idle'), next === 'flip' ? 960 : 2300)
                    }}
                  />
                </Suspense>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black font-[var(--font-fun)] text-slate-900">
                Select Your Portal
              </h1>
              <p className="text-slate-600 text-sm sm:text-base font-semibold">
                Pick a role to launch quests, observations, or classroom tools
              </p>
            </div>

            <div className="grid gap-4">
              {ROLES.map((r, i) => (
                <motion.button
                  key={r.role}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => handleRolePick(r)}
                  className="duo-card p-5 flex items-center gap-5 text-left cursor-pointer group bg-white active:translate-y-0.5"
                >
                  <div
                    className={`w-18 h-18 ${r.accentBg} border-2 ${r.accentBorder} rounded-2xl flex items-center justify-center text-4xl shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    {r.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-[var(--font-fun)] font-black text-xl text-slate-900 mb-0.5">
                      {r.label}
                    </h3>
                    <p className="text-slate-600 text-xs sm:text-sm font-medium leading-snug">
                      {r.desc}
                    </p>
                    <span className="text-[11px] font-black text-[#3B8700] bg-[#EAFCE0] border border-[#BCEE9B] px-2.5 py-0.5 rounded-full mt-2 inline-block">
                      🔑 {r.hint}
                    </span>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-slate-700 group-hover:translate-x-1 transition-all shrink-0" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="login-credentials"
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 32 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            <button
              onClick={() => {
                playTapSound()
                setStep('pick')
                setError(null)
              }}
              className="text-slate-500 hover:text-slate-900 transition-colors font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer px-2 py-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Choose a different role</span>
            </button>

            <div className="duo-card p-7 sm:p-9 bg-white">
              <div className="flex flex-col items-center text-center mb-6">
                <div
                  className={`w-18 h-18 ${selectedRole!.accentBg} border-2 ${selectedRole!.accentBorder} rounded-2xl flex items-center justify-center text-4xl mb-3 shadow-xs`}
                >
                  {selectedRole!.emoji}
                </div>
                <h2 className="text-2xl font-black font-[var(--font-fun)] text-slate-900">
                  {selectedRole!.label} Login
                </h2>
                <p className="text-slate-500 text-xs sm:text-sm font-semibold mt-1">
                  {selectedRole!.role === 'kid'
                    ? 'Tap your profile card or enter your Secret PIN!'
                    : 'Sign in to access student records and 360° telemetry.'}
                </p>
              </div>

              {error && (
                <div className="mb-5 p-3 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-700 text-xs font-extrabold text-center">
                  ⚠️ {error}
                </div>
              )}

              {selectedRole!.role === 'kid' && (
                <div className="space-y-3 mb-6">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-wider text-center">
                    Quick 1-Tap Explorer Sign In:
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound()
                        setUsername('alex')
                        setPassword('1234')
                        handlePerformLogin('alex', '1234')
                      }}
                      className="duo-btn duo-btn-white p-3.5 rounded-2xl bg-[#EBF9FF] border-[#1CB0F6] flex flex-col items-center text-center gap-1"
                    >
                      <span className="text-3xl">👦</span>
                      <span className="font-black text-slate-900 text-sm">Alex Miller</span>
                      <span className="text-[10px] text-[#0284C7] font-mono font-black">STU-1001</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound()
                        setUsername('maya')
                        setPassword('1234')
                        handlePerformLogin('maya', '1234')
                      }}
                      className="duo-btn duo-btn-white p-3.5 rounded-2xl bg-[#F8F0FF] border-[#CE82FF] flex flex-col items-center text-center gap-1"
                    >
                      <span className="text-3xl">👧</span>
                      <span className="font-black text-slate-900 text-sm">Maya Lin</span>
                      <span className="text-[10px] text-[#7E22CE] font-mono font-black">STU-1002</span>
                    </button>
                  </div>
                  <div className="text-center text-[11px] text-slate-400 font-bold">
                    Or enter username manually below
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter username"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-[#1CB0F6] focus:outline-none font-bold text-slate-900 text-sm bg-slate-50 focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    {selectedRole!.role === 'kid' ? 'Secret PIN' : 'Password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handlePerformLogin()}
                      placeholder={
                        selectedRole!.role === 'kid' ? 'Enter 4-digit PIN' : 'Enter password'
                      }
                      className="w-full pl-10 pr-11 py-3 rounded-2xl border-2 border-slate-200 focus:border-[#1CB0F6] focus:outline-none font-bold text-slate-900 text-sm bg-slate-50 focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound()
                        setShowPassword((v) => !v)
                      }}
                      aria-label={showPassword ? 'Hide credential' : 'Show credential'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => handlePerformLogin()}
                  disabled={loading}
                  className={`duo-btn ${selectedRole!.btnClass} w-full py-3.5 px-6 text-sm uppercase tracking-wider mt-2 disabled:opacity-50`}
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <span>
                      Sign In to {selectedRole!.label.replace("I'm a ", '')} Portal →
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playTapSound()
                    setUsername(selectedRole!.defaultUsername)
                    setPassword(selectedRole!.defaultSecret)
                    handlePerformLogin(
                      selectedRole!.defaultUsername,
                      selectedRole!.defaultSecret
                    )
                  }}
                  className="duo-btn duo-btn-white w-full py-3 px-4 text-xs uppercase tracking-wider"
                >
                  <Zap className="w-4 h-4 text-[#FF9600]" />
                  <span>One-Click Demo Login ({selectedRole!.defaultUsername})</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      <div className="text-center text-[11px] font-bold text-slate-400">
        SkillSpark Adaptive ASD Platform • Secure Role Access
      </div>
    </div>
  )
}
