export interface AvatarPreset {
  id: string
  label: string
  emoji: string
  bg: string
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'preset:fox', label: 'Nutmeg Pal', emoji: '🐿️', bg: 'from-amber-400 to-orange-500' },
  { id: 'preset:boy', label: 'Explorer', emoji: '👦', bg: 'from-sky-400 to-blue-500' },
  { id: 'preset:girl', label: 'Stargazer', emoji: '👧', bg: 'from-violet-400 to-purple-500' },
  { id: 'preset:owl', label: 'Wise Owl', emoji: '🦉', bg: 'from-emerald-400 to-teal-500' },
  { id: 'preset:panda', label: 'Calm Panda', emoji: '🐼', bg: 'from-slate-500 to-slate-700' },
  { id: 'preset:bunny', label: 'Kind Bunny', emoji: '🐰', bg: 'from-pink-400 to-rose-500' },
  { id: 'preset:guardian', label: 'Family Heart', emoji: '💛', bg: 'from-amber-400 to-yellow-500' },
  { id: 'preset:educator', label: 'Educator', emoji: '👩‍🏫', bg: 'from-teal-400 to-emerald-600' },
]

function resolvePreset(avatar?: string): AvatarPreset {
  if (!avatar || avatar === 'default' || avatar === 'boy-1') return AVATAR_PRESETS[1]
  if (avatar === 'girl-1') return AVATAR_PRESETS[2]
  return AVATAR_PRESETS.find((p) => p.id === avatar) || AVATAR_PRESETS[0]
}

const SIZE_CLASSES = {
  xs: 'w-8 h-8 text-base rounded-xl',
  sm: 'w-10 h-10 text-xl rounded-xl',
  md: 'w-12 h-12 text-2xl rounded-2xl',
  lg: 'w-16 h-16 text-4xl rounded-2xl',
  xl: 'w-20 h-20 text-5xl rounded-3xl',
}

export default function UserAvatar({
  avatar,
  name = 'User',
  size = 'sm',
  className = '',
}: {
  avatar?: string
  name?: string
  size?: keyof typeof SIZE_CLASSES
  className?: string
}) {
  const isImage = Boolean(avatar && (avatar.startsWith('data:image') || avatar.startsWith('http')))
  const preset = resolvePreset(avatar)
  const sizeCls = SIZE_CLASSES[size]

  if (isImage && avatar) {
    return (
      <div className={`${sizeCls} overflow-hidden border-2 border-white shadow-sm shrink-0 bg-slate-100 ${className}`}>
        <img src={avatar} alt={name} className="w-full h-full object-cover" />
      </div>
    )
  }

  return (
    <div
      className={`${sizeCls} bg-gradient-to-br ${preset.bg} border-2 border-white/90 shadow-sm flex items-center justify-center shrink-0 select-none ${className}`}
      title={name}
    >
      <span>{preset.emoji}</span>
    </div>
  )
}

/**
 * Center-crops and compresses any uploaded photo to a crisp 220x220 JPEG DataURL
 * so display pictures stay sharp while lightweight in localStorage & SQLite.
 */
export function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read selected image file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Unsupported image format'))
      img.onload = () => {
        const size = 220
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas unavailable'))
          return
        }
        const side = Math.min(img.width, img.height)
        const sx = (img.width - side) / 2
        const sy = (img.height - side) / 2
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}
