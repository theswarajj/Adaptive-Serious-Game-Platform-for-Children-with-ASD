import { Link } from 'react-router-dom'
import NutmegMascot from '../components/NutmegMascot'
import { playTapSound } from '../utils/soundFx'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="duo-card p-10 sm:p-12 text-center max-w-md w-full bg-white animate-bounceIn relative z-10 space-y-5">
        <NutmegMascot mood="thinking" size="xl" className="mx-auto" />
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#EBF9FF] text-[#0284C7] border border-[#BAE6FD]">
            404 • Off the Path
          </span>
          <h1 className="text-4xl font-black font-[var(--font-fun)] text-slate-900">
            Oops! Lost on the Trail
          </h1>
          <p className="text-slate-600 text-sm font-semibold leading-relaxed">
            This page doesn&apos;t exist—let&apos;s hop right back onto your quest map!
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            onClick={() => playTapSound()}
            className="duo-btn duo-btn-green w-full sm:flex-1 py-3 px-5 text-xs uppercase tracking-wider"
          >
            🏠 Go Home
          </Link>
          <Link
            to="/login"
            onClick={() => playTapSound()}
            className="duo-btn duo-btn-white w-full sm:flex-1 py-3 px-5 text-xs uppercase tracking-wider"
          >
            🎮 Play Quests
          </Link>
        </div>
      </div>
    </div>
  )
}
