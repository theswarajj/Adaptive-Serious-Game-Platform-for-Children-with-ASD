import { useState, useEffect, lazy, Suspense } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Zap,
  Lock,
  User,
  Eye,
  EyeOff,
  Gamepad2,
  HeartHandshake,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useAuthStore, type UserRole } from '../store/authStore'
import { apiLogin } from '../api/client'
import NutmegMascot from '../components/NutmegMascot'
import type { Squirrel3DAction } from '../components/Nutmeg3D'
import {
  AmbientAuroraBg,
  FloatingPageDock,
  GlassButton3D,
  TiltCard3D,
  type GlassVariant,
} from '../components/PremiumMotion'
import {
  playTapSound,
  playSuccessChime,
  playGentleNudge,
  playSquirrelChirp,
  playSquirrelNibble,
  playSquirrelSpinYay,
} from '../utils/soundFx'

const Nutmeg3D = lazy(() => import('../components/Nutmeg3D'))

interface RoleConfig {
  role: 'kid' | 'parent' | 'teacher'
  backendRole: string
  shortLabel: string
  label: string
  tagline: string
  desc: string
  icon: typeof Gamepad2
  tileBg: string
  glassVariant: GlassVariant
  glowColor: string
  route: string
  defaultUsername: string
  defaultSecret: string
  mascotAction: Squirrel3DAction
}

const ROLES: RoleConfig[] = [
  {
    role: 'kid',
    backendRole: 'student',
    shortLabel: 'Student',
    label: 'Student Explorer',
    tagline: 'Play calm, interactive quests & collect rewards.',
    desc: 'Camera & voice adventures paced just for you',
    icon: Gamepad2,
    tileBg: 'from-sky-500/15 to-cyan-500/10 border-sky-300/60 text-[#1CB0F6]',
    glassVariant: 'blue',
    glowColor: 'rgba(28, 176, 246, 0.18)',
    route: '/kid',
    defaultUsername: 'alex',
    defaultSecret: '1234',
    mascotAction: 'cheer',
  },
  {
    role: 'parent',
    backendRole: 'parent',
    shortLabel: 'Parent',
    label: 'Parent & Guardian',
    tagline: 'Follow growth across home and classroom effortlessly.',
    desc: '6-domain insights, daily tips & teacher chat',
    icon: HeartHandshake,
    tileBg: 'from-amber-500/15 to-orange-500/10 border-amber-300/60 text-[#FF9600]',
    glassVariant: 'amber',
    glowColor: 'rgba(255, 150, 0, 0.18)',
    route: '/parent',
    defaultUsername: 'parent',
    defaultSecret: 'parent123',
    mascotAction: 'nibble',
  },
  {
    role: 'teacher',
    backendRole: 'teacher',
    shortLabel: 'Teacher',
    label: 'Educator Console',
    tagline: 'Orchestrate individualized questlines & IEP milestones.',
    desc: 'Assign quests, inspect telemetry & export PDFs',
    icon: GraduationCap,
    tileBg: 'from-emerald-500/15 to-teal-500/10 border-emerald-300/60 text-[#58CC02]',
    glassVariant: 'green',
    glowColor: 'rgba(88, 204, 2, 0.18)',
    route: '/teacher',
    defaultUsername: 'teacher',
    defaultSecret: 'teacher123',
    mascotAction: 'wave',
  },
]

export default function LoginPage() {
  const [searchParams] = useSearchParams()
  const [step, setStep] = useState<'pick' | 'credentials'>('pick')
  const [selectedRole, setSelectedRole] = useState<RoleConfig>(ROLES[0])
  const [hoveredRole, setHoveredRole] = useState<RoleConfig | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [hero3dAction, setHero3dAction] = useState<Squirrel3DAction>('idle')

  const setAuthSession = useAuthStore((s) => s.setAuthSession)
  const navigate = useNavigate()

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

  const selectRole = (roleObj: RoleConfig, moveNext = true) => {
    playTapSound()
    setSelectedRole(roleObj)
    setUsername(roleObj.defaultUsername)
    setPassword(roleObj.defaultSecret)
    setError(null)
    setHero3dAction(roleObj.mascotAction)
    window.setTimeout(() => setHero3dAction('idle'), 1400)
    if (moveNext) setStep('credentials')
  }

  const handlePerformLogin = async (userToSubmit?: string, passToSubmit?: string) => {
    const uname = (userToSubmit ?? username).trim()
    const pass = passToSubmit ?? password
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
        role: selectedRole.backendRole as UserRole,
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
      const msg = String(err?.message || '')
      const isNetworkDown =
        msg.includes('Failed to fetch') ||
        msg.includes('NetworkError') ||
        msg.includes('API 5')
      const demoPresetMap: Record<string, { id: string; username: string; display_name: string; role: string; student_id?: string }> = {
        alex: { id: 'usr-student-01', username: 'alex', display_name: 'Alex Miller', role: 'student', student_id: 'STU-1001' },
        maya: { id: 'usr-student-02', username: 'maya', display_name: 'Maya Lin', role: 'student', student_id: 'STU-1002' },
        parent: { id: 'usr-parent-01', username: 'parent', display_name: 'Elena Miller', role: 'parent', student_id: 'STU-1001' },
        teacher: { id: 'usr-teacher-01', username: 'teacher', display_name: 'Ms. Sarah Wilson', role: 'teacher' },
      }
      const lowerU = uname.toLowerCase()
      if (isNetworkDown && demoPresetMap[lowerU]) {
        playSuccessChime()
        setAuthSession(demoPresetMap[lowerU], 'demo-offline-token')
        navigate(selectedRole.route)
        return
      }
      playGentleNudge()
      setError(
        msg.replace('API 401: ', '') ||
          'Invalid login credentials. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const stageRole = hoveredRole || selectedRole

  return (
    <div className="min-h-screen hero-mesh-bg flex flex-col justify-between p-4 sm:p-6 relative overflow-x-clip">
      <AmbientAuroraBg />

      {/* Top Glass Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between pt-1 relative z-10">
        <Link
          to="/"
          onClick={() => playTapSound()}
          className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors no-underline font-bold text-xs px-3.5 py-2 rounded-xl glass-pill"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </Link>

        <Link to="/" className="flex items-center gap-2 no-underline">
          <NutmegMascot size="sm" interactive={false} />
          <span className="font-[var(--font-display)] font-bold text-xl text-slate-900">
            Skill<span className="text-[#58CC02]">Spark</span>
          </span>
        </Link>
      </header>

      {/* Main Split Portal Gateway */}
      <main className="w-full max-w-5xl mx-auto my-auto py-8 relative z-10 grid lg:grid-cols-12 gap-7 items-center">
        {/* Left Spatial 3D Mascot Panel */}
        <div className="lg:col-span-5 hidden lg:block">
          <TiltCard3D intensity={5} glowColor={stageRole.glowColor} className="p-8 space-y-6 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-xs font-bold text-slate-600">
              <Sparkles className="w-3.5 h-3.5 text-[#58CC02]" />
              <span>{stageRole.label}</span>
            </div>

            <div className="mx-auto w-52 h-52 rounded-3xl bg-gradient-to-b from-sky-50/90 via-white to-emerald-50/80 border border-white flex items-center justify-center shadow-inner">
              <Suspense fallback={<NutmegMascot mood="happy" size="xl" />}>
                <Nutmeg3D
                  sizePx={188}
                  action={hero3dAction !== 'idle' ? hero3dAction : stageRole.mascotAction === 'nibble' ? 'idle' : 'idle'}
                  onClick={() => {
                    const next: Squirrel3DAction =
                      hero3dAction === 'idle' ? 'nibble' : hero3dAction === 'nibble' ? 'flip' : 'cheer'
                    setHero3dAction(next)
                    if (next === 'nibble') playSquirrelNibble()
                    else if (next === 'flip') playSquirrelSpinYay()
                    else playSquirrelChirp()
                    window.setTimeout(() => setHero3dAction('idle'), next === 'flip' ? 960 : 2000)
                  }}
                />
              </Suspense>
            </div>

            <div className="space-y-2">
              <h2 className="font-[var(--font-display)] font-bold text-2xl text-slate-900">
                {stageRole.tagline}
              </h2>
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 pt-1">
                <ShieldCheck className="w-4 h-4 text-[#58CC02]" />
                <span>Private session • Instant demo ready</span>
              </div>
            </div>
          </TiltCard3D>
        </div>

        {/* Right Portal Selector & Credentials Glass Card */}
        <div className="lg:col-span-7 w-full max-w-xl mx-auto">
          <AnimatePresence mode="wait">
            {step === 'pick' ? (
              <motion.div
                key="portal-pick"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="text-center lg:text-left space-y-1.5">
                  <div className="lg:hidden flex justify-center pb-1">
                    <NutmegMascot mood="happy" size="lg" />
                  </div>
                  <h1 className="font-[var(--font-display)] font-bold text-3xl sm:text-4xl text-slate-900">
                    Choose Your Portal
                  </h1>
                  <p className="text-slate-500 text-sm font-medium">
                    Select how you want to sign in today.
                  </p>
                </div>

                <div className="grid gap-3.5">
                  {ROLES.map((r, idx) => {
                    const Icon = r.icon
                    return (
                      <motion.div
                        key={r.role}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.06 }}
                        onMouseEnter={() => setHoveredRole(r)}
                        onMouseLeave={() => setHoveredRole(null)}
                      >
                        <TiltCard3D
                          intensity={4}
                          glowColor={r.glowColor}
                          onClick={() => selectRole(r, true)}
                          className="p-5 cursor-pointer group"
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-14 h-14 rounded-2xl border bg-gradient-to-br ${r.tileBg} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                            >
                              <Icon className="w-7 h-7" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-[var(--font-display)] font-bold text-xl text-slate-900">
                                {r.label}
                              </h3>
                              <p className="text-slate-500 text-xs sm:text-sm font-medium">
                                {r.desc}
                              </p>
                            </div>
                            <div className="w-9 h-9 rounded-xl glass-pill flex items-center justify-center text-slate-400 group-hover:text-slate-800 group-hover:translate-x-0.5 transition-all shrink-0">
                              <ArrowRight className="w-4 h-4" />
                            </div>
                          </div>
                        </TiltCard3D>
                      </motion.div>
                    )
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="portal-credentials"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                {/* Floating Page Selection Dock for 1-Tap Role Switching */}
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound()
                      setStep('pick')
                      setError(null)
                    }}
                    className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900 text-xs font-bold cursor-pointer px-2 py-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>All Portals</span>
                  </button>

                  <FloatingPageDock<'kid' | 'parent' | 'teacher'>
                    layoutId="login-role-dock"
                    activeId={selectedRole.role}
                    onChange={(r) => {
                      const found = ROLES.find((x) => x.role === r)
                      if (found) selectRole(found, false)
                    }}
                    items={ROLES.map((r) => {
                      const Icon = r.icon
                      return {
                        id: r.role,
                        label: r.shortLabel,
                        icon: <Icon className="w-3.5 h-3.5" />,
                      }
                    })}
                  />
                </div>

                <div className="glass-surface-elevated p-6 sm:p-8 space-y-5">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-14 h-14 rounded-2xl border bg-gradient-to-br ${selectedRole.tileBg} flex items-center justify-center shrink-0`}
                    >
                      <selectedRole.icon className="w-7 h-7" />
                    </div>
                    <div>
                      <h2 className="font-[var(--font-display)] font-bold text-2xl text-slate-900">
                        {selectedRole.label}
                      </h2>
                      <p className="text-slate-500 text-xs sm:text-sm font-medium">
                        {selectedRole.role === 'kid'
                          ? 'Tap a quick explorer card or enter your PIN'
                          : 'Sign in with your account or launch instant demo'}
                      </p>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold"
                    >
                      {error}
                    </div>
                  )}

                  {/* Quick 1-Tap Student Avatars */}
                  {selectedRole.role === 'kid' && (
                    <div className="space-y-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        One-Tap Student Sign In
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { user: 'alex', name: 'Alex Miller', code: 'STU-1001', avatar: '👦', bg: 'hover:border-[#1CB0F6] hover:bg-sky-50/70' },
                          { user: 'maya', name: 'Maya Lin', code: 'STU-1002', avatar: '👧', bg: 'hover:border-[#8B5CF6] hover:bg-violet-50/70' },
                        ].map((stu) => (
                          <button
                            key={stu.user}
                            type="button"
                            onClick={() => {
                              playTapSound()
                              setUsername(stu.user)
                              setPassword('1234')
                              handlePerformLogin(stu.user, '1234')
                            }}
                            className={`p-3.5 rounded-2xl border-2 border-b-4 border-slate-200/90 bg-white/80 ${stu.bg} flex items-center gap-3 text-left cursor-pointer transition-all active:translate-y-0.5`}
                          >
                            <span className="text-3xl">{stu.avatar}</span>
                            <div>
                              <div className="font-[var(--font-display)] font-bold text-sm text-slate-900">
                                {stu.name}
                              </div>
                              <div className="font-mono text-[10px] font-bold text-slate-400">
                                {stu.code}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handlePerformLogin()
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label htmlFor="login-username" className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                        Username
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-username"
                          type="text"
                          autoComplete="username"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Enter username"
                          className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-slate-200/80 focus:border-[#1CB0F6] focus:outline-none font-bold text-slate-900 text-sm bg-white/85 focus:bg-white transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="login-secret" className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                        {selectedRole.role === 'kid' ? 'Secret PIN' : 'Password'}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-secret"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={selectedRole.role === 'kid' ? '4-digit PIN' : 'Enter password'}
                          className="w-full pl-10 pr-11 py-3 rounded-2xl border-2 border-slate-200/80 focus:border-[#1CB0F6] focus:outline-none font-bold text-slate-900 text-sm bg-white/85 focus:bg-white transition-colors"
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

                    <div className="space-y-2.5 pt-1">
                      <GlassButton3D
                        type="submit"
                        disabled={loading}
                        variant={selectedRole.glassVariant}
                        className="w-full py-3.5 text-sm uppercase tracking-wider"
                      >
                        {loading ? (
                          <span>Signing in...</span>
                        ) : (
                          <>
                            <span>Sign In as {selectedRole.shortLabel}</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </GlassButton3D>

                      <GlassButton3D
                        type="button"
                        variant="frosted"
                        onClick={() => {
                          setUsername(selectedRole.defaultUsername)
                          setPassword(selectedRole.defaultSecret)
                          handlePerformLogin(selectedRole.defaultUsername, selectedRole.defaultSecret)
                        }}
                        className="w-full py-2.5 text-xs"
                      >
                        <Zap className="w-3.5 h-3.5 text-[#FF9600]" />
                        <span>Quick Demo Access ({selectedRole.defaultUsername})</span>
                      </GlassButton3D>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="text-center text-[11px] font-semibold text-slate-400 relative z-10">
        SkillSpark Adaptive ASD Platform • Secure Role Access
      </footer>
    </div>
  )
}
