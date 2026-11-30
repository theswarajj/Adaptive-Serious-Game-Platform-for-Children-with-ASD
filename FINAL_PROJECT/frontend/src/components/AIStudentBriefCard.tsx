import { useEffect, useState } from 'react'
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Gamepad2,
  Printer,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import {
  buildStudentAISynthesis,
  formatCurrentTimestamp,
  getBandTierLabel,
  type DownloadPortalSource,
} from '../utils/aiStudentInsights'
import { generateStudentProgressPdf } from '../utils/pdfReportGenerator'
import {
  apiGetStudentBandCertificate,
  apiSaveStudentBandCertificate,
  type BandCertificatePayload,
} from '../api/client'
import { getAccountProfileKey, useAuthStore } from '../store/authStore'
import { playSuccessChime, playTapSound } from '../utils/soundFx'
import UserAvatar from './UserAvatar'
import { GlassButton3D } from './PremiumMotion'

export default function AIStudentBriefCard({
  student,
  assignments = [],
  observations = [],
  behavioralInsights,
  attentionStatus,
  portalSource,
  downloadedBy,
  educatorName,
  guardianName,
  studentAvatar,
  canEditBand = false,
  onPrintView,
}: {
  student: any
  assignments?: any[]
  observations?: any[]
  behavioralInsights?: { strengths?: string[]; growth_areas?: string[]; confidence_score?: number } | null
  attentionStatus?: string
  portalSource: DownloadPortalSource
  downloadedBy: string
  educatorName?: string
  guardianName?: string
  studentAvatar?: string
  canEditBand?: boolean
  onPrintView?: () => void
}) {
  const { bandCertificates, saveBandCertificate, profiles, gamesCompleted } = useAuthStore()
  const studentId = student?.student_id || student?.id || 'STU-1001'
  const cachedCert = bandCertificates[studentId]
  const storedKidProfile = profiles[getAccountProfileKey('kid', undefined, studentId)] || {}

  const resolvedStudentAvatar = studentAvatar || storedKidProfile.avatar || student?.avatar || 'preset:boy'
  const resolvedStudentName = storedKidProfile.displayName || student?.full_name || student?.name || 'Alex Miller'

  const [serverCert, setServerCert] = useState<BandCertificatePayload | null>(null)
  const [showRubricDetails, setShowRubricDetails] = useState(canEditBand)
  const [showAllGamesTable, setShowAllGamesTable] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [lastDownloadInfo, setLastDownloadInfo] = useState<string | null>(null)

  const [draftBand, setDraftBand] = useState<number>(6.5)
  const [draftRemarks, setDraftRemarks] = useState<string>('')
  const [savingBand, setSavingBand] = useState(false)
  const [bandSavedToast, setBandSavedToast] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    apiGetStudentBandCertificate(studentId)
      .then((res) => {
        if (cancelled) return
        if (res && res.certified && typeof res.teacher_final_band === 'number') {
          setServerCert(res)
          saveBandCertificate(studentId, {
            aiSuggestedBand: Number(res.ai_suggested_band ?? res.teacher_final_band),
            teacherFinalBand: Number(res.teacher_final_band),
            bandTierLabel: res.band_tier_label || getBandTierLabel(Number(res.teacher_final_band)),
            educatorRemarks: res.educator_remarks || '',
            verifiedByTeacher: res.verified_by_teacher || educatorName || 'Lead Educator',
            certifiedAt: res.certified_at || formatCurrentTimestamp(),
          })
        } else {
          setServerCert(null)
        }
      })
      .catch(() => {
        // Offline / demo mode relies cleanly on persisted store
      })
    return () => {
      cancelled = true
    }
  }, [studentId, educatorName, saveBandCertificate])

  const activeOverride = cachedCert
    ? {
        teacherFinalBand: cachedCert.teacherFinalBand,
        educatorRemarks: cachedCert.educatorRemarks,
        verifiedByTeacher: cachedCert.verifiedByTeacher,
        certifiedAt: cachedCert.certifiedAt,
      }
    : serverCert?.certified
    ? {
        teacherFinalBand: serverCert.teacher_final_band,
        educatorRemarks: serverCert.educator_remarks,
        verifiedByTeacher: serverCert.verified_by_teacher,
        certifiedAt: serverCert.certified_at,
      }
    : null

  const previewReport = buildStudentAISynthesis({
    student: { ...student, full_name: resolvedStudentName },
    assignments,
    sessionHistory: student?.session_history,
    clientGamesCompleted: gamesCompleted,
    observations,
    behavioralInsights,
    attentionStatus,
    portalSource,
    downloadedBy,
    educatorName,
    guardianName,
    studentAvatarOverride: resolvedStudentAvatar,
    bandOverride: activeOverride,
  })

  const band = previewReport.bandEvaluation
  const marksSum = previewReport.platformMarksSummary

  useEffect(() => {
    setDraftBand(band.teacherFinalBand ?? band.aiSuggestedBand)
    setDraftRemarks(band.educatorRemarks)
    setBandSavedToast(null)
  }, [studentId, band.aiSuggestedBand, band.teacherFinalBand])

  const handleCertifyBand = async () => {
    const cleanBand = Math.max(0, Math.min(10, Number(draftBand.toFixed(1))))
    const tierLabel = getBandTierLabel(cleanBand)
    const nowFormatted = formatCurrentTimestamp()
    const verifier = educatorName || downloadedBy || 'Lead Educator'

    setSavingBand(true)
    setBandSavedToast(null)
    playTapSound()

    saveBandCertificate(studentId, {
      aiSuggestedBand: band.aiSuggestedBand,
      teacherFinalBand: cleanBand,
      bandTierLabel: tierLabel,
      educatorRemarks: draftRemarks.trim() || band.educatorRemarks,
      verifiedByTeacher: verifier,
      certifiedAt: nowFormatted,
    })

    try {
      const saved = await apiSaveStudentBandCertificate(studentId, {
        ai_suggested_band: band.aiSuggestedBand,
        ai_breakdown_json: JSON.stringify(band.factors),
        teacher_final_band: cleanBand,
        band_tier_label: tierLabel,
        educator_remarks: draftRemarks.trim() || band.educatorRemarks,
        verified_by_teacher: verifier,
      })
      setServerCert(saved)
    } catch {
      // Offline mode safely persists via authStore
    }

    playSuccessChime()
    setBandSavedToast(
      `Official Certificate Band ${cleanBand.toFixed(1)}/10 certified and synced to Parent & Report PDF.`
    )
    setSavingBand(false)
    window.setTimeout(() => setBandSavedToast(null), 5000)
  }

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true)
      playTapSound()
      const freshNow = new Date()
      const finalReport = buildStudentAISynthesis({
        student: { ...student, full_name: resolvedStudentName },
        assignments,
        sessionHistory: student?.session_history,
        clientGamesCompleted: gamesCompleted,
        observations,
        behavioralInsights,
        attentionStatus,
        portalSource,
        downloadedBy,
        educatorName,
        guardianName,
        studentAvatarOverride: resolvedStudentAvatar,
        bandOverride: activeOverride,
        now: freshNow,
      })
      const result = await generateStudentProgressPdf(finalReport)
      playSuccessChime()
      setLastDownloadInfo(
        `Saved ${result.filename} (${result.pageCount} pages incl. Student Photo, 15-Game Marks & Band Certificate) • ${portalSource} • ${formatCurrentTimestamp(freshNow)}`
      )
    } finally {
      setDownloading(false)
    }
  }

  const previewTierLabel = getBandTierLabel(draftBand)

  return (
    <section className="glass-surface-elevated p-6 sm:p-7 space-y-6">
      {/* Header Row with Student Photo & PDF Export */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/70 pb-5">
        <div className="flex items-start gap-4">
          <UserAvatar avatar={resolvedStudentAvatar} name={resolvedStudentName} size="lg" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/12 text-sky-800 border border-sky-200/80">
                <Sparkles className="w-3.5 h-3.5 text-[#1CB0F6]" />
                <span>AI Dossier &amp; 15-Game Marks</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5 text-[#58CC02]" />
                <span>Photo &amp; Certificate PDF</span>
              </span>
            </div>
            <h2 className="font-[var(--font-display)] font-bold text-xl sm:text-2xl text-slate-900">
              {previewReport.aiSuggestionNote.headline}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Portal Stamp: <strong className="text-slate-700">{portalSource}</strong> • Platform Total:{' '}
              <strong className="text-emerald-700 tabular-nums">
                {marksSum.totalScore.toFixed(1)}/{marksSum.maxPossibleScore}
              </strong>{' '}
              ({marksSum.masteredCount}/15 Mastered)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
          {onPrintView && (
            <GlassButton3D variant="frosted" onClick={onPrintView} className="px-4 py-2.5 text-xs">
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sheet</span>
            </GlassButton3D>
          )}
          <GlassButton3D
            variant="blue"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="px-5 py-2.5 text-xs"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Building 4-Page PDF...' : 'Download Report & Certificate PDF'}</span>
          </GlassButton3D>
        </div>
      </div>

      {lastDownloadInfo && (
        <div className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#58CC02] shrink-0" />
          <span>{lastDownloadInfo}</span>
        </div>
      )}

      {/* ── Band Score Certificate Plaque & Strict AI Rubric Panel ─────────── */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shadow-xl border border-amber-400/30 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-lg shrink-0">
              <div className="w-full h-full rounded-[14px] bg-slate-950 flex flex-col items-center justify-center">
                <span className="font-[var(--font-display)] font-bold text-2xl text-white tabular-nums leading-none">
                  {band.effectiveBand.toFixed(1)}
                </span>
                <span className="text-[10px] font-mono font-bold text-amber-300 mt-1">/ 10.0</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    band.teacherCertified
                      ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/40'
                      : 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>
                    {band.teacherCertified ? 'Teacher-Certified Performance Band' : 'Awaiting Teacher Certification'}
                  </span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-white/10 text-sky-200">
                  Strict AI Valuation: {band.aiSuggestedBand.toFixed(1)} / 10
                </span>
              </div>

              <h3 className="font-[var(--font-display)] font-bold text-lg sm:text-xl text-white">
                {band.effectiveTierLabel}
              </h3>

              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                {band.educatorRemarks}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound()
              setShowRubricDetails((v) => !v)
            }}
            className="self-start md:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-sky-200 cursor-pointer shrink-0 transition-colors"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>{showRubricDetails ? 'Hide AI Rubric' : 'Inspect AI Rubric'}</span>
            {showRubricDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Strict 5-Factor AI Valuation Breakdown */}
        {showRubricDetails && (
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                Strict Non-Linear AI Valuation Factors
              </span>
              <span className="font-mono text-[11px] text-slate-300">
                AI Strict Output: <strong className="text-white">{band.aiSuggestedBand.toFixed(1)} / 10.0</strong>
              </span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {band.factors.map((f) => (
                <div key={f.criterion} className="p-3 rounded-2xl bg-white/6 border border-white/10 space-y-1 text-xs">
                  <div className="text-[11px] font-bold text-slate-300 leading-snug">{f.criterion}</div>
                  <div className="font-mono text-xs font-bold text-white">{f.observed}</div>
                  <div
                    className={`font-mono text-[11px] font-bold ${
                      f.impact.startsWith('-') ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {f.impact}
                  </div>
                </div>
              ))}
            </div>

            {band.hardGatesTriggered.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/35 text-[11px] text-amber-100 font-medium">
                <strong>Tough Valuation Caps Applied:</strong> {band.hardGatesTriggered.join(' • ')}
              </div>
            )}
          </div>
        )}

        {/* Teacher-Only Band Override & Certificate Issue Box */}
        {canEditBand && (
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-[var(--font-display)] font-bold text-sm text-amber-300">
                  Educator Final Band Authorization (Printed on Official Certificate)
                </h4>
                <p className="text-[11px] text-slate-300">
                  Review the strict AI benchmark ({band.aiSuggestedBand.toFixed(1)}/10), adjust the final score out of 10, and issue the official certificate.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTapSound()
                  setDraftBand(band.aiSuggestedBand)
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold text-sky-200 cursor-pointer"
              >
                Use AI Benchmark ({band.aiSuggestedBand.toFixed(1)})
              </button>
            </div>

            <div className="grid md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 p-3.5 rounded-2xl bg-white/8 border border-white/15 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">Teacher Final Band Score</span>
                  <span className="font-[var(--font-display)] font-bold text-xl text-amber-300 tabular-nums">
                    {draftBand.toFixed(1)} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.1}
                  value={draftBand}
                  onChange={(e) => setDraftBand(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-emerald-300 font-semibold truncate">{previewTierLabel}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDraftBand((v) => Math.max(0, Number((v - 0.5).toFixed(1))))}
                      className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 font-mono cursor-pointer"
                    >
                      -0.5
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftBand((v) => Math.min(10, Number((v + 0.5).toFixed(1))))}
                      className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 font-mono cursor-pointer"
                    >
                      +0.5
                    </button>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 space-y-2">
                <label className="block text-[11px] font-bold text-slate-300">
                  Educator Certificate Citation &amp; Verification Note
                </label>
                <textarea
                  rows={2}
                  value={draftRemarks}
                  onChange={(e) => setDraftRemarks(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                  placeholder="Write official commendation & next milestone printed on certificate..."
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-400">
                    Signed by: <strong className="text-white">{educatorName || downloadedBy}</strong>
                  </span>
                  <GlassButton3D
                    variant="green"
                    disabled={savingBand}
                    onClick={handleCertifyBand}
                    className="px-5 py-2 text-xs"
                  >
                    <Award className="w-4 h-4" />
                    <span>{savingBand ? 'Certifying...' : 'Issue Official Band Certificate'}</span>
                  </GlassButton3D>
                </div>
              </div>
            </div>

            {bandSavedToast && (
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-100 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>{bandSavedToast}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Executive AI Suggestion Narrative + Activity Description */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-sky-50/65 border border-sky-200/80 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800">
              AI Executive Assessment
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-sky-800 border border-sky-200">
              {previewReport.aiSuggestionNote.focusStatusLabel}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
            {previewReport.aiSuggestionNote.executiveParagraph}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-emerald-50/55 border border-emerald-200/80 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Detailed Activity Summary
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-white text-emerald-800 border border-emerald-200 tabular-nums">
              {marksSum.masteredCount}/{marksSum.totalGames} Mastered
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
            {previewReport.aiSuggestionNote.activityDescription}
          </p>
        </div>
      </div>

      {/* ── All 15 Platform Games Marks Scorecard (/ 10 per Game & Difficulty) ── */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/85 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-4 h-4 text-[#1CB0F6]" />
            <div>
              <h3 className="font-[var(--font-display)] font-bold text-base text-slate-900">
                All {marksSum.totalGames} Platform Games — Marks Out of 10
              </h3>
              <p className="text-[11px] text-slate-500">
                Weighted by difficulty tier &amp; student performance • Platform Total:{' '}
                <strong className="text-slate-800 tabular-nums">
                  {marksSum.totalScore.toFixed(1)} / {marksSum.maxPossibleScore}.0
                </strong>{' '}
                (Attempted Avg:{' '}
                <strong className="text-[#1CB0F6] tabular-nums">
                  {marksSum.attemptedAverageOutOf10.toFixed(1)}/10
                </strong>
                )
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound()
              setShowAllGamesTable((v) => !v)
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-pill text-xs font-bold text-slate-600 cursor-pointer"
          >
            <span>{showAllGamesTable ? 'Collapse' : 'Show All 15 Marks'}</span>
            {showAllGamesTable ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showAllGamesTable && (
          <div className="p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {previewReport.gameMarks.map((gm) => (
              <div
                key={gm.gameId}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 text-xs ${
                  gm.status === 'Mastered'
                    ? 'bg-emerald-50/70 border-emerald-200/80'
                    : gm.status === 'Active'
                    ? 'bg-sky-50/70 border-sky-200/80'
                    : gm.status === 'Assigned'
                    ? 'bg-amber-50/60 border-amber-200/80'
                    : 'bg-slate-50/80 border-slate-200/70 opacity-80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl shrink-0">{gm.icon}</span>
                  <div className="min-w-0">
                    <div className="font-[var(--font-display)] font-bold text-slate-900 truncate">
                      {gm.gameName}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500">
                      L{gm.level} • {gm.difficultyTierLabel} • {gm.status}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`font-[var(--font-display)] font-bold text-base tabular-nums ${
                      gm.markOutOf10 >= 7
                        ? 'text-emerald-700'
                        : gm.markOutOf10 >= 4
                        ? 'text-sky-700'
                        : gm.markOutOf10 > 0
                        ? 'text-amber-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {gm.markOutOf10.toFixed(1)}
                    <span className="text-[10px] font-mono text-slate-400">/10</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Structured Improvement Plan */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#FF9600]" />
          <h3 className="font-[var(--font-display)] font-bold text-base text-slate-900">
            Structured Improvements &amp; Daily Strategies
          </h3>
        </div>

        <div className="grid md:grid-cols-3 gap-3.5">
          {previewReport.improvements.map((imp) => (
            <div
              key={imp.domain}
              className="p-4 rounded-2xl glass-surface border border-slate-200/80 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      imp.priority === 'High Priority'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {imp.priority}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-700 tabular-nums">
                    {imp.currentScore}% → {imp.targetScore}%
                  </span>
                </div>

                <h4 className="font-[var(--font-display)] font-bold text-sm text-slate-900">
                  {imp.domain}
                </h4>

                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {imp.whyItMatters}
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200/70 text-[11px]">
                <div className="text-slate-800">
                  <strong>Educator:</strong> {imp.classroomAction}
                </div>
                <div className="text-teal-800">
                  <strong>Home:</strong> {imp.homeCarryover}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Verification Preview Bar */}
      <div className="p-3.5 rounded-2xl bg-slate-50/85 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-700 font-semibold">
          <ShieldCheck className="w-4 h-4 text-[#58CC02] shrink-0" />
          <span>
            Verified By: <strong className="text-slate-900">{band.certifiedBy}</strong> &amp;{' '}
            <strong className="text-slate-900">SkillSpark Valuation Engine</strong>
          </span>
        </div>
        <span className="font-mono text-[11px] font-bold text-emerald-700">
          {previewReport.verification.verificationCode}
        </span>
      </div>
    </section>
  )
}
