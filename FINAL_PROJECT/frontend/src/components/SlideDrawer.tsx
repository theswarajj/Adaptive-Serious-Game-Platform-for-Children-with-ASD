import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { playTapSound } from '../utils/soundFx'

export interface SlideDrawerProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  icon?: string
  side?: 'right' | 'left'
  widthClass?: string
  children: React.ReactNode
}

export default function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  icon,
  side = 'right',
  widthClass = 'max-w-lg',
  children,
}: SlideDrawerProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTapSound()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const initialX = side === 'right' ? '100%' : '-100%'

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => {
              playTapSound()
              onClose()
            }}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />

          {/* Sliding Window Panel */}
          <motion.aside
            initial={{ x: initialX, opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: initialX, opacity: 0.7 }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className={`relative z-10 flex flex-col w-full ${widthClass} bg-white h-full shadow-2xl border-slate-200 ${
              side === 'right' ? 'ml-auto border-l-2 rounded-l-3xl' : 'mr-auto border-r-2 rounded-r-3xl'
            }`}
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-gradient-to-r from-slate-50/90 to-white shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {icon && (
                  <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200/80 flex items-center justify-center text-2xl shrink-0">
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  {title && (
                    <h3 className="font-[var(--font-fun)] font-black text-lg text-slate-900 truncate">
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="text-xs font-semibold text-slate-500 truncate mt-0.5">{subtitle}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTapSound()
                  onClose()
                }}
                aria-label="Close panel"
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
