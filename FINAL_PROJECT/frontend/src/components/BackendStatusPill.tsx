import { useQuery } from '@tanstack/react-query'
import { Activity, Cpu } from 'lucide-react'
import { apiSystemTelemetry } from '../api/client'

export default function BackendStatusPill() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['system-telemetry'],
    queryFn: apiSystemTelemetry,
    refetchInterval: 20_000,
    retry: 1,
  })

  if (isLoading) {
    return (
      <div className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border-2 border-slate-200 text-[11px] font-bold text-slate-500">
        <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" />
        <span>Syncing AI Engine...</span>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div
        className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border-2 border-amber-200 text-[11px] font-extrabold text-amber-800"
        title="Frontend preview active; start Python FastAPI backend for live CV game streaming."
      >
        <Cpu className="w-3.5 h-3.5 text-amber-600" />
        <span>15 Games Catalog Ready</span>
      </div>
    )
  }

  return (
    <div
      className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EAFCE0] border-2 border-[#BCEE9B] text-[11px] font-extrabold text-[#3B8700] shadow-2xs"
      title={`FastAPI v${data.version} • Vision: ${data.ai_engines?.vision} • Adaptation: ${data.ai_engines?.adaptation}`}
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#58CC02] opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#58CC02]" />
      </span>
      <Activity className="w-3.5 h-3.5" />
      <span>
        AI Engine Live • {data.available_games}/{data.total_games} Games
      </span>
    </div>
  )
}
