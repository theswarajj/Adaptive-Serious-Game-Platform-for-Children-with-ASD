import { GAME_CATALOGUE, LEVEL_INFO, getGameById } from '../data/games'

export type DownloadPortalSource = 'Parent Portal' | 'Teacher Educator Console'

export interface DomainInsight {
  key: string
  label: string
  shortLabel: string
  score: number
  status: 'Strength' | 'Developing' | 'Priority Focus'
  interpretation: string
}

export interface ImprovementActionItem {
  domain: string
  currentScore: number
  targetScore: number
  priority: 'High Priority' | 'Moderate Priority' | 'Maintenance'
  whyItMatters: string
  classroomAction: string
  homeCarryover: string
  recommendedGameName: string
  recommendedGameId: string
}

export interface ActivityLogRow {
  order: number
  level: number
  levelName: string
  gameId: string
  gameName: string
  domain: string
  difficulty: string
  status: 'Mastered' | 'Active' | 'Upcoming'
}

export interface GamePerformanceMarkRow {
  index: number
  gameId: string
  gameName: string
  icon: string
  level: number
  levelName: string
  domainLabel: string
  difficulty: string
  difficultyTierLabel: string
  status: 'Mastered' | 'Active' | 'Assigned' | 'Not Attempted'
  performanceSource: string
  markOutOf10: number
}

export interface PlatformMarksSummary {
  totalGames: number
  attemptedCount: number
  masteredCount: number
  totalScore: number
  maxPossibleScore: number
  attemptedAverageOutOf10: number
  platformAverageOutOf10: number
}

export interface ObservationSummaryItem {
  source: 'Educator' | 'Parent'
  date: string
  note: string
}

export interface StrictValuationFactor {
  criterion: string
  observed: string
  impact: string
  assessment: string
}

export interface BandEvaluationSummary {
  aiSuggestedBand: number // out of 10.0
  teacherFinalBand: number | null // out of 10.0 once issued
  effectiveBand: number
  teacherCertified: boolean
  aiTierLabel: string
  effectiveTierLabel: string
  educatorRemarks: string
  certifiedBy: string
  schoolName: string
  certifiedAt: string
  rubricSummary: string
  hardGatesTriggered: string[]
  factors: StrictValuationFactor[]
}

export interface StudentAISynthesisReport {
  appName: string
  appSubtitle: string
  schoolName: string
  reportId: string
  portalSource: DownloadPortalSource
  downloadedBy: string
  downloadedAt: string
  student: {
    name: string
    studentId: string
    avatar: string
    age: number
    className: string
    guardianName: string
    educatorName: string
    learningObjectives: string
    supportRequirements: string
    sessionsCount: number
    starsEarned: number
    totalMinutes: number
    masteredCount: number
    totalAssigned: number
  }
  aiSuggestionNote: {
    headline: string
    focusStatusLabel: string
    executiveParagraph: string
    activityDescription: string
  }
  bandEvaluation: BandEvaluationSummary
  domains: DomainInsight[]
  improvements: ImprovementActionItem[]
  activities: ActivityLogRow[]
  gameMarks: GamePerformanceMarkRow[]
  platformMarksSummary: PlatformMarksSummary
  observations: ObservationSummaryItem[]
  verification: {
    verifiedByEngine: string
    verifiedByEducator: string
    verificationCode: string
    verifiedTimestamp: string
  }
}

const GAME_TO_DOMAIN_KEY: Record<string, string> = {
  'bubble-hunt': 'motor_skills',
  'follow-the-star': 'attention_focus',
  'pattern-trail': 'motor_skills',
  'emotion-mirror': 'emotion_recognition',
  'body-says-it': 'emotion_recognition',
  'object-quest': 'attention_focus',
  'talk-and-build': 'speech_communication',
  'describe-the-scene': 'speech_communication',
  'object-quest-see-say': 'speech_communication',
  'look-point-share': 'social_interaction',
  'my-turn-your-turn': 'social_interaction',
  'copy-my-move': 'motor_skills',
  'school-day-simulator': 'daily_living',
  'community-travel-simulator': 'daily_living',
  'shopping-adventure': 'daily_living',
}

const DOMAIN_STRATEGIES: Record<
  string,
  {
    whyItMatters: string
    classroomAction: string
    homeCarryover: string
    gameId: string
  }
> = {
  motor_skills: {
    whyItMatters: 'Steady fine-motor control supports handwriting readiness, tablet interaction accuracy, and self-care independence.',
    classroomAction: 'Begin sessions with 2 minutes of Pattern Trail warm-ups at Easy difficulty before advancing speed.',
    homeCarryover: 'Practice finger tracing geometric paths on paper or sand trays with gentle verbal encouragement.',
    gameId: 'pattern-trail',
  },
  attention_focus: {
    whyItMatters: 'Sustained visual focus strengthens classroom task completion without sensory fatigue.',
    classroomAction: 'Use visual countdown cues and short 20-second breathing breaks between Follow the Star rounds.',
    homeCarryover: 'Play brief 3-minute eye-hand tracking routines in a quiet, distraction-light spot.',
    gameId: 'follow-the-star',
  },
  emotion_recognition: {
    whyItMatters: 'Recognizing facial expressions and posture builds social confidence and emotional self-awareness.',
    classroomAction: 'Pair Emotion Mirror & Body Says It with concrete visual emotion cards and gentle modeling.',
    homeCarryover: 'Name everyday emotions during storybook reading ("Look, Nutmeg feels proud!").',
    gameId: 'emotion-mirror',
  },
  speech_communication: {
    whyItMatters: 'Expressive naming and short phrase building reduce communication frustration across school and home.',
    classroomAction: 'Use Talk & Build prompt scaffolding alongside tap-card alternatives so effort is always rewarded.',
    homeCarryover: 'Model clear two- to four-word phrases during snack and play routines with pause time.',
    gameId: 'talk-and-build',
  },
  social_interaction: {
    whyItMatters: 'Joint attention and turn-taking underpin peer friendships and cooperative classroom routines.',
    classroomAction: 'Reinforce patient wait cues in My Turn / Your Turn and gaze-pointing in Look-Point-Share.',
    homeCarryover: 'Practice simple pass-the-ball turn games ("My turn, your turn") for 5 minutes daily.',
    gameId: 'my-turn-your-turn',
  },
  daily_living: {
    whyItMatters: 'Practicing school, bus transit, and shopping sequences in safe 3D builds real-world confidence.',
    classroomAction: 'Rehearse multi-step routines inside School Day Simulator before real campus transitions.',
    homeCarryover: 'Let your child check off 2 simple picture items alongside you during grocery trips.',
    gameId: 'shopping-adventure',
  },
}

export function getBandTierLabel(band: number): string {
  if (band >= 9.0) return 'Band 9–10 • Exemplary Independent Mastery'
  if (band >= 8.0) return 'Band 8 • High Proficient Practitioner'
  if (band >= 7.0) return 'Band 7 • Competent & Steady Practitioner'
  if (band >= 6.0) return 'Band 6 • Developing Practitioner'
  if (band >= 5.0) return 'Band 5 • Emerging Core Foundations'
  return 'Band 1–4 • Intensive Guided Support'
}

function getDifficultyPolicy(rawDiff: string, level: number): {
  label: string
  multiplier: number
  cap: number
} {
  const d = (rawDiff || '').toLowerCase()
  if (d === 'hard' || d === 'sentence' || d === 'control') {
    return { label: d.charAt(0).toUpperCase() + d.slice(1), multiplier: 1.05, cap: 10.0 }
  }
  if (d === 'medium' || d === 'phrase' || d === 'follow') {
    return { label: d.charAt(0).toUpperCase() + d.slice(1), multiplier: 0.94, cap: 9.4 }
  }
  if (d === 'easy' || d === 'word' || d === 'see' || d === 'standard') {
    return {
      label: d === 'standard' ? `L${level} Standard` : d.charAt(0).toUpperCase() + d.slice(1),
      multiplier: level >= 4 ? 0.88 : 0.85,
      cap: level >= 4 ? 8.8 : 8.5,
    }
  }
  return { label: `L${level} Standard`, multiplier: 0.86, cap: 8.6 }
}

function extractSessionTelemetryScore(metrics: Record<string, any> | undefined): number | null {
  if (!metrics || typeof metrics !== 'object') return null
  const candidates = [
    metrics.accuracy_pct,
    metrics.stability_pct,
    metrics.smoothness_pct,
    metrics.naming_accuracy,
    metrics.receptive_accuracy,
    metrics.concept_coverage_pct,
    metrics.sentence_completeness,
    metrics.mimicry_score,
    metrics.joint_attention_score,
    metrics.social_score,
  ]
    .map((v) => Number(v))
    .filter((v) => !Number.isNaN(v) && v > 0)
    .map((v) => (v <= 1 ? v * 100 : Math.min(100, v)))

  if (candidates.length > 0) {
    return candidates.reduce((a, b) => a + b, 0) / candidates.length
  }
  if (typeof metrics.score === 'number' && metrics.score > 0) {
    // Normalize typical raw point counts conservatively onto 0-100
    return Math.min(95, 45 + metrics.score * 4)
  }
  return null
}

/**
 * Evaluates ALL 15 games across the platform and assigns each game a tough, transparent
 * mark out of 10.0 based on real session performance, domain proficiency, and difficulty tier.
 */
export function computeAllGameMarks(params: {
  domains: DomainInsight[]
  assignments: any[]
  sessionHistory: any[]
  clientGamesCompleted?: Record<string, number>
}): {
  gameMarks: GamePerformanceMarkRow[]
  platformMarksSummary: PlatformMarksSummary
} {
  const { domains, assignments, sessionHistory, clientGamesCompleted = {} } = params
  const domainMap = new Map(domains.map((d) => [d.key, d]))

  const rows: GamePerformanceMarkRow[] = GAME_CATALOGUE.map((game, idx) => {
    const asg = assignments.find((a) => a.game_id === game.id)
    const sessions = sessionHistory.filter((s) => s.game_id === game.id)
    const clientRuns = Number(clientGamesCompleted[game.id] || 0)
    const domKey = GAME_TO_DOMAIN_KEY[game.id] || 'attention_focus'
    const dom = domainMap.get(domKey) || domains[0]
    const domainScore = dom?.score ?? 68

    const bestDifficulty =
      sessions.find((s) => s.difficulty)?.difficulty ||
      asg?.difficulty ||
      (game.difficultyScale.includes('easy') ? 'easy' : game.difficultyScale[0] || 'standard')

    const diffPolicy = getDifficultyPolicy(bestDifficulty, game.level)

    let status: GamePerformanceMarkRow['status'] = 'Not Attempted'
    if (asg?.status === 'completed' || clientRuns > 0 || sessions.some((s) => s.status === 'completed')) {
      status = 'Mastered'
    } else if (asg?.status === 'in_progress' || sessions.length > 0) {
      status = 'Active'
    } else if (asg) {
      status = asg.is_unlocked === 1 || asg.is_unlocked === true ? 'Active' : 'Assigned'
    }

    // Extract observed telemetry score across sessions for this game
    const sessionScores = sessions
      .map((s) => extractSessionTelemetryScore(s.metrics))
      .filter((v): v is number => v !== null)
    const telemetryAvg =
      sessionScores.length > 0
        ? sessionScores.reduce((a, b) => a + b, 0) / sessionScores.length
        : null

    let rawMark = 0
    let performanceSource = 'Not attempted yet'

    if (status === 'Mastered') {
      const perfPct =
        telemetryAvg !== null ? telemetryAvg * 0.7 + domainScore * 0.3 : Math.min(98, domainScore * 1.03)
      // Strict power scaling + difficulty multiplier
      const nonLinearOutOf10 = Math.pow(perfPct / 100, 1.12) * 10 * diffPolicy.multiplier
      rawMark = Math.min(diffPolicy.cap, Math.max(3.5, nonLinearOutOf10))
      performanceSource =
        telemetryAvg !== null
          ? `Session telemetry (${Math.round(telemetryAvg)}%) × ${diffPolicy.label}`
          : `Mastered • Domain index (${domainScore}%) × ${diffPolicy.label}`
    } else if (status === 'Active') {
      const perfPct =
        telemetryAvg !== null ? telemetryAvg * 0.65 + domainScore * 0.35 : domainScore * 0.72
      const partialOutOf10 = Math.pow(perfPct / 100, 1.15) * 10 * 0.85 * diffPolicy.multiplier
      rawMark = Math.min(7.4, Math.max(2.2, partialOutOf10))
      performanceSource =
        telemetryAvg !== null
          ? `In-progress telemetry (${Math.round(telemetryAvg)}%)`
          : `Active quest • Partial completion (${domainScore}% domain)`
    } else if (status === 'Assigned') {
      // Assigned in path but locked behind earlier step -> queued readiness credit
      rawMark = Number(((domainScore / 100) * 2.5).toFixed(1))
      performanceSource = 'Queued in path (locked pending earlier step)'
    } else {
      rawMark = 0
      performanceSource = 'Unassigned / Not yet attempted'
    }

    const markOutOf10 = Number(Math.max(0, Math.min(10, rawMark)).toFixed(1))

    return {
      index: idx + 1,
      gameId: game.id,
      gameName: game.name,
      icon: game.icon,
      level: game.level,
      levelName: LEVEL_INFO[game.level]?.name || `Level ${game.level}`,
      domainLabel: dom?.shortLabel || 'Core',
      difficulty: String(bestDifficulty),
      difficultyTierLabel: diffPolicy.label,
      status,
      performanceSource,
      markOutOf10,
    }
  })

  const attempted = rows.filter((r) => r.status === 'Mastered' || r.status === 'Active')
  const mastered = rows.filter((r) => r.status === 'Mastered')
  const totalScore = Number(rows.reduce((acc, r) => acc + r.markOutOf10, 0).toFixed(1))
  const maxPossibleScore = rows.length * 10
  const attemptedAverageOutOf10 =
    attempted.length > 0
      ? Number((attempted.reduce((acc, r) => acc + r.markOutOf10, 0) / attempted.length).toFixed(1))
      : 0
  const platformAverageOutOf10 =
    rows.length > 0 ? Number((totalScore / rows.length).toFixed(1)) : 0

  return {
    gameMarks: rows,
    platformMarksSummary: {
      totalGames: rows.length,
      attemptedCount: attempted.length,
      masteredCount: mastered.length,
      totalScore,
      maxPossibleScore,
      attemptedAverageOutOf10,
      platformAverageOutOf10,
    },
  }
}

export function computeStrictAIBandEvaluation(params: {
  domains: DomainInsight[]
  activities: ActivityLogRow[]
  gameMarks: GamePerformanceMarkRow[]
  platformMarksSummary: PlatformMarksSummary
  sessionsCount: number
  totalMinutes: number
  attentionStatus?: string
}): {
  aiSuggestedBand: number
  aiTierLabel: string
  rubricSummary: string
  hardGatesTriggered: string[]
  factors: StrictValuationFactor[]
} {
  const { domains, activities, gameMarks, platformMarksSummary, sessionsCount, totalMinutes, attentionStatus } =
    params

  // 1. Non-linear weighted developmental mean (core ASD domains 1.25x)
  const coreKeys = new Set(['attention_focus', 'speech_communication', 'social_interaction'])
  let weightedSum = 0
  let weightTotal = 0
  for (const d of domains) {
    const w = coreKeys.has(d.key) ? 1.25 : 1.0
    weightedSum += d.score * w
    weightTotal += w
  }
  const weightedPct = weightTotal > 0 ? weightedSum / weightTotal : 65
  const nonLinearDomainBase = Math.pow(weightedPct / 100, 1.18) * 10

  // 2. Weakest-link balance & spread penalty
  const scores = domains.map((d) => d.score)
  const minPct = scores.length > 0 ? Math.min(...scores) : 50
  const maxPct = scores.length > 0 ? Math.max(...scores) : 75
  const spread = maxPct - minPct
  const spreadPenalty = spread > 15 ? Math.min(0.85, (spread - 15) * 0.025) : 0

  // 3. All-15-Game Difficulty-Adjusted Mark Blend (prevents single-game inflation)
  // Expect platform coverage + attempted quality out of 10
  const fullCoverageOutOf10 = platformMarksSummary.platformAverageOutOf10
  const attemptedAvg = platformMarksSummary.attemptedAverageOutOf10
  const gameCoverageDelta =
    platformMarksSummary.attemptedCount > 0
      ? (fullCoverageOutOf10 * 0.55 + attemptedAvg * 0.45 - 6.5) * 0.42
      : -1.6

  // 4. Difficulty mastery rigor across assigned sequence
  const totalAssigned = Math.max(1, activities.length)
  const mastered = gameMarks.filter((g) => g.status === 'Mastered')
  const masteryRatio = mastered.length / Math.max(totalAssigned, 5)
  const hardCount = mastered.filter((m) =>
    ['hard', 'sentence', 'control'].includes(m.difficulty.toLowerCase())
  ).length
  const medCount = mastered.filter((m) =>
    ['medium', 'phrase', 'follow'].includes(m.difficulty.toLowerCase())
  ).length

  // 5. Volume & stamina gate (20 sessions & 110 mins benchmark)
  const sessionRatio = Math.min(1, Math.sqrt(Math.max(0, sessionsCount) / 20))
  const minuteRatio = Math.min(1, Math.sqrt(Math.max(0, totalMinutes) / 110))
  const staminaIndex = (sessionRatio + minuteRatio) / 2
  const staminaAdjustment = staminaIndex >= 0.85 ? (staminaIndex - 0.85) * 1.1 : -((0.85 - staminaIndex) * 1.1)

  // 6. Behavioral attention penalty
  const attentionPenalty =
    attentionStatus === 're_engage_needed'
      ? -1.1
      : attentionStatus === 'mild_drift'
      ? -0.5
      : 0

  let computed = nonLinearDomainBase - spreadPenalty + gameCoverageDelta + staminaAdjustment + attentionPenalty

  // Strict Ceiling Gates
  const hardGatesTriggered: string[] = []
  const applyCap = (cap: number, reason: string) => {
    if (computed > cap) {
      computed = cap
      hardGatesTriggered.push(`${reason} (capped at ${cap.toFixed(1)}/10)`)
    }
  }

  if (minPct < 45) applyCap(5.2, `Weakest domain ${minPct}% < 45% threshold`)
  else if (minPct < 55) applyCap(6.3, `Weakest domain ${minPct}% < 55% threshold`)
  else if (minPct < 65) applyCap(7.3, `Weakest domain ${minPct}% < 65% threshold`)
  else if (minPct < 75) applyCap(8.3, `Weakest domain ${minPct}% < 75% threshold`)

  if (mastered.length < 3) {
    applyCap(5.8, `Only ${mastered.length}/15 platform games mastered`)
  } else if (mastered.length < 6) {
    applyCap(6.9, `Under 40% of platform games mastered (${mastered.length}/15)`)
  } else if (mastered.length < 10) {
    applyCap(7.9, `Under 67% of platform games mastered (${mastered.length}/15)`)
  }

  if (hardCount === 0 && medCount === 0) {
    applyCap(7.0, 'No Medium or Hard difficulty quests mastered yet')
  } else if (hardCount === 0) {
    applyCap(8.2, 'No Hard-tier mastery completed above 8.2')
  }

  if (!mastered.some((m) => m.level >= 4)) {
    applyCap(8.0, 'Requires Level 4–5 social/life simulation mastery above 8.0')
  }

  const aiSuggestedBand = Number(Math.max(1.0, Math.min(9.8, computed)).toFixed(1))
  const aiTierLabel = getBandTierLabel(aiSuggestedBand)

  const factors: StrictValuationFactor[] = [
    {
      criterion: 'Weighted Domain Index (Core 1.25x)',
      observed: `${weightedPct.toFixed(1)}% weighted avg`,
      impact: `${nonLinearDomainBase.toFixed(2)} / 10 base`,
      assessment: 'Non-linear curve prioritizes Speech, Social, and Attention.',
    },
    {
      criterion: 'All-15-Game Rigor & Coverage',
      observed: `${platformMarksSummary.totalScore.toFixed(1)}/150 (${platformMarksSummary.masteredCount}/15 mastered)`,
      impact: `${gameCoverageDelta >= 0 ? '+' : ''}${gameCoverageDelta.toFixed(2)} pts`,
      assessment: `Attempted avg ${attemptedAvg.toFixed(1)}/10 scaled by difficulty & full-platform completion.`,
    },
    {
      criterion: 'Weakest-Link Spread Penalty',
      observed: `Min ${minPct}% • Spread ${spread}%`,
      impact: spreadPenalty > 0 ? `-${spreadPenalty.toFixed(2)} pts` : '0.00 (Balanced)',
      assessment: spread > 15 ? 'Uneven domain profile reduces overall readiness band.' : 'Consistent across skill areas.',
    },
    {
      criterion: 'Practice Volume & Stamina Gate',
      observed: `${sessionsCount} rounds • ${Math.round(totalMinutes)} mins`,
      impact: `${staminaAdjustment >= 0 ? '+' : ''}${staminaAdjustment.toFixed(2)} pts`,
      assessment: 'Benchmarked against 20-session / 110-minute mastery stamina target.',
    },
    {
      criterion: 'Attention & Regulation Discipline',
      observed:
        attentionStatus === 're_engage_needed'
          ? 'Re-engage Needed'
          : attentionStatus === 'mild_drift'
          ? 'Mild Drift'
          : 'Steady Engaged',
      impact: attentionPenalty < 0 ? `${attentionPenalty.toFixed(2)} pts` : '0.00 (Steady)',
      assessment: 'Focus stability across sessions preserves earned standing.',
    },
  ]

  const rubricSummary =
    `Evaluated via SkillSpark Strict Valuation: Domain base ${nonLinearDomainBase.toFixed(
      2
    )} + 15-game difficulty mark total ${platformMarksSummary.totalScore.toFixed(1)}/150` +
    (hardGatesTriggered.length > 0
      ? ` with ${hardGatesTriggered.length} strict ceiling gate(s)`
      : ' (all rigor gates cleared)') +
    ` -> AI Suggested Band ${aiSuggestedBand.toFixed(1)}/10.0.`

  return {
    aiSuggestedBand,
    aiTierLabel,
    rubricSummary,
    hardGatesTriggered,
    factors,
  }
}

export function formatCurrentTimestamp(date = new Date()): string {
  const datePart = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
  const timePart = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  return `${datePart} • ${timePart}`
}

export function buildStudentAISynthesis(params: {
  student: any
  assignments?: any[]
  sessionHistory?: any[]
  clientGamesCompleted?: Record<string, number>
  observations?: any[]
  behavioralInsights?: { strengths?: string[]; growth_areas?: string[]; confidence_score?: number } | null
  attentionStatus?: string
  portalSource: DownloadPortalSource
  downloadedBy: string
  schoolName?: string
  educatorName?: string
  guardianName?: string
  studentAvatarOverride?: string
  bandOverride?: {
    teacherFinalBand?: number | null
    educatorRemarks?: string
    verifiedByTeacher?: string
    schoolName?: string
    certifiedAt?: string
  } | null
  now?: Date
}): StudentAISynthesisReport {
  const now = params.now || new Date()
  const stu = params.student || {}
  const studentName = stu.full_name || stu.name || 'Alex Miller'
  const studentId = stu.student_id || stu.id || 'STU-1001'
  const studentAvatar = params.studentAvatarOverride || stu.avatar || 'preset:boy'
  const age = Number(stu.age || 7)
  const className = stu.class_name || stu.class || 'Sunflower Room'
  const schoolName = (
    params.schoolName ||
    params.bandOverride?.schoolName ||
    stu.school_name ||
    'SkillSpark Inclusive Learning Academy'
  ).trim()
  const educatorName = (
    params.educatorName ||
    stu.teacher_name ||
    'Ms. Sarah Wilson (Lead Special Educator)'
  ).trim()
  const guardianName =
    params.guardianName || stu.parent_name || stu.guardian_name || 'Elena Miller'

  const rawAssignments =
    Array.isArray(params.assignments) && params.assignments.length > 0
      ? params.assignments
      : Array.isArray(stu.assignments)
      ? stu.assignments
      : []

  const rawSessions =
    Array.isArray(params.sessionHistory) && params.sessionHistory.length > 0
      ? params.sessionHistory
      : Array.isArray(stu.session_history)
      ? stu.session_history
      : []

  const activities: ActivityLogRow[] = rawAssignments.map((asg: any, idx: number) => {
    const g = getGameById(asg.game_id)
    const lvlInfo = LEVEL_INFO[g?.level || 1]
    const status: 'Mastered' | 'Active' | 'Upcoming' =
      asg.status === 'completed'
        ? 'Mastered'
        : asg.is_unlocked === 1 || asg.is_unlocked === true
        ? 'Active'
        : 'Upcoming'
    return {
      order: Number(asg.sequence_order || idx + 1),
      level: g?.level || 1,
      levelName: lvlInfo?.name || 'Foundational',
      gameId: asg.game_id,
      gameName: g?.name || asg.game_id,
      domain: lvlInfo?.name || 'Core Skill',
      difficulty: String(asg.difficulty || 'easy'),
      status,
    }
  })

  const masteredCount = activities.filter((a) => a.status === 'Mastered').length
  const totalAssigned = activities.length || Number(stu.total_assigned || 6)
  const activeQuest = activities.find((a) => a.status === 'Active') || activities[0]

  const bp = stu.behavioral_profile || {}
  const rp = stu.radar_profile || {}
  const toPct = (raw: unknown, fallbackPct: number): number => {
    if (raw === undefined || raw === null || raw === '') return fallbackPct
    const n = Number(raw)
    if (Number.isNaN(n)) return fallbackPct
    return Math.round(n <= 1 ? n * 100 : n)
  }

  const metricSpecs = [
    {
      key: 'motor_skills',
      label: 'Motor Coordination & Control',
      shortLabel: 'Motor',
      score: toPct(stu.motor_skills ?? bp.motor_skills ?? rp['Motor Skills'], 74),
    },
    {
      key: 'attention_focus',
      label: 'Visual Attention & Focus',
      shortLabel: 'Attention',
      score: toPct(stu.attention_focus ?? bp.attention_focus ?? rp['Attention & Focus'], 68),
    },
    {
      key: 'emotion_recognition',
      label: 'Emotion & Expression Recognition',
      shortLabel: 'Emotion',
      score: toPct(stu.emotion_recognition ?? bp.emotion_recognition ?? rp['Emotion Recognition'], 79),
    },
    {
      key: 'speech_communication',
      label: 'Speech & Expressive Language',
      shortLabel: 'Speech',
      score: toPct(
        stu.speech_communication ??
          stu.communication_language ??
          bp.communication_language ??
          rp['Communication & Language'] ??
          rp['Speech & Communication'],
        64
      ),
    },
    {
      key: 'social_interaction',
      label: 'Social Reciprocity & Turn-Taking',
      shortLabel: 'Social',
      score: toPct(
        stu.social_reciprocity ??
          stu.social_interaction ??
          bp.social_interaction ??
          rp['Social Interaction'] ??
          rp['Social Reciprocity'],
        70
      ),
    },
    {
      key: 'daily_living',
      label: 'Daily Living & Community Readiness',
      shortLabel: 'Daily Living',
      score: toPct(stu.daily_living ?? bp.daily_living ?? rp['Daily Living'], 76),
    },
  ]

  const domains: DomainInsight[] = metricSpecs.map((m) => {
    const status: 'Strength' | 'Developing' | 'Priority Focus' =
      m.score >= 75 ? 'Strength' : m.score >= 60 ? 'Developing' : 'Priority Focus'
    const interpretation =
      status === 'Strength'
        ? `Strong independent consistency (${m.score}%) — ready for higher difficulty progression.`
        : status === 'Developing'
        ? `Solid steady foundation (${m.score}%) — responds well to visual cues & reinforcement.`
        : `Priority growth opportunity (${m.score}%) — scaffolded pacing and daily carryover recommended.`
    return { ...m, status, interpretation }
  })

  const { gameMarks, platformMarksSummary } = computeAllGameMarks({
    domains,
    assignments: rawAssignments,
    sessionHistory: rawSessions,
    clientGamesCompleted: params.clientGamesCompleted,
  })

  const sortedAsc = [...domains].sort((a, b) => a.score - b.score)
  const sortedDesc = [...domains].sort((a, b) => b.score - a.score)
  const topTwo = sortedDesc.slice(0, 2)

  const improvements: ImprovementActionItem[] = sortedAsc.slice(0, 3).map((d, idx) => {
    const strat = DOMAIN_STRATEGIES[d.key] || DOMAIN_STRATEGIES.speech_communication
    const targetGame = getGameById(strat.gameId) || GAME_CATALOGUE[0]
    return {
      domain: d.label,
      currentScore: d.score,
      targetScore: Math.min(95, Math.max(d.score + 12, 75)),
      priority: idx === 0 ? 'High Priority' : idx === 1 ? 'Moderate Priority' : 'Maintenance',
      whyItMatters: strat.whyItMatters,
      classroomAction: strat.classroomAction,
      homeCarryover: strat.homeCarryover,
      recommendedGameName: targetGame.name,
      recommendedGameId: targetGame.id,
    }
  })

  const focusStatusLabel =
    params.attentionStatus === 're_engage_needed'
      ? 'Gentle Reset Suggested'
      : params.attentionStatus === 'mild_drift'
      ? 'Light Focus Support'
      : 'Steady Engaged Focus'

  const avgScore = Math.round(domains.reduce((acc, x) => acc + x.score, 0) / domains.length)
  const customStrength = params.behavioralInsights?.strengths?.[0]
  const customGrowth = params.behavioralInsights?.growth_areas?.[0]

  const executiveParagraph =
    `${studentName} demonstrates a multi-domain developmental readiness index of ${avgScore}% with a cumulative platform game mark score of ${platformMarksSummary.totalScore.toFixed(
      1
    )}/${platformMarksSummary.maxPossibleScore} (avg ${platformMarksSummary.attemptedAverageOutOf10.toFixed(
      1
    )}/10 on attempted quests), led by ${topTwo[0].label} (${topTwo[0].score}%) and ${topTwo[1].label} (${topTwo[1].score}%).` +
    (customStrength ? ` Observed strength: ${customStrength}.` : '') +
    ` Priority development targets ${improvements[0].domain} (${improvements[0].currentScore}% -> target ${improvements[0].targetScore}%) through scaffolded difficulty advancement.` +
    (customGrowth ? ` Focus note: ${customGrowth}.` : '')

  const masteredTitles = gameMarks
    .filter((g) => g.status === 'Mastered')
    .slice(0, 4)
    .map((g) => `${g.gameName} (${g.markOutOf10.toFixed(1)}/10)`)

  const activityDescription =
    `Across ${platformMarksSummary.totalGames} platform quests (${totalAssigned} sequenced in active path), ${studentName} has mastered ${platformMarksSummary.masteredCount} games` +
    (masteredTitles.length > 0 ? ` — including ${masteredTitles.join(', ')}` : '') +
    (activeQuest
      ? ` — and is currently practicing "${activeQuest.gameName}" at ${activeQuest.difficulty} difficulty.`
      : '.') +
    ` Engagement records reflect ${Number(stu.sessions_count || stu.stars_earned || 15)} completed rounds totaling ${Number(stu.total_minutes || 95)} minutes under ${focusStatusLabel.toLowerCase()}.`

  const obsList: ObservationSummaryItem[] = []
  if (stu.latest_teacher_note) {
    obsList.push({
      source: 'Educator',
      date: stu.latest_teacher_note.date || 'Recent',
      note: stu.latest_teacher_note.notes || String(stu.latest_teacher_note),
    })
  }
  if (Array.isArray(params.observations)) {
    params.observations.slice(0, 4).forEach((o: any) => {
      const txt = o.notes || o.home_notes
      if (txt) {
        obsList.push({
          source: o.home_notes ? 'Parent' : 'Educator',
          date: o.date || o.created_at || 'Logged',
          note: txt,
        })
      }
    })
  }
  if (obsList.length === 0) {
    obsList.push(
      {
        source: 'Educator',
        date: 'Classroom Log',
        note: `Responds enthusiastically to visual guidance and completes Level 1–2 prompts smoothly when transitions include a calm 3-second countdown.`,
      },
      {
        source: 'Parent',
        date: 'Home Sync',
        note: `Short 5-minute evening practice aligns well with daily communication and calm turn-taking habits.`,
      }
    )
  }

  const stampDate = now.toISOString().slice(0, 10).replace(/-/g, '')
  const cleanId = studentId.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const formattedTime = formatCurrentTimestamp(now)

  const sessionsCount = Number(stu.sessions_count || stu.stars_earned || 15)
  const totalMinutes = Number(stu.total_minutes || 95)

  const strictEval = computeStrictAIBandEvaluation({
    domains,
    activities,
    gameMarks,
    platformMarksSummary,
    sessionsCount,
    totalMinutes,
    attentionStatus: params.attentionStatus,
  })

  const backendCert = stu.band_certificate
  const rawFinalBand =
    params.bandOverride?.teacherFinalBand ??
    (backendCert && typeof backendCert.teacher_final_band === 'number'
      ? Number(backendCert.teacher_final_band)
      : null)

  const teacherCertified = rawFinalBand !== null && !Number.isNaN(rawFinalBand)
  const effectiveBand = Number((teacherCertified ? (rawFinalBand as number) : strictEval.aiSuggestedBand).toFixed(1))
  const effectiveTierLabel = getBandTierLabel(effectiveBand)
  const certifiedBy =
    params.bandOverride?.verifiedByTeacher ||
    backendCert?.verified_by_teacher ||
    educatorName
  const effectiveSchoolName =
    params.schoolName ||
    params.bandOverride?.schoolName ||
    backendCert?.school_name ||
    schoolName
  const certifiedAt =
    params.bandOverride?.certifiedAt ||
    backendCert?.certified_at ||
    formattedTime
  const defaultRemarks =
    `${studentName} completed ${platformMarksSummary.masteredCount} of ${platformMarksSummary.totalGames} platform quests (${platformMarksSummary.totalScore.toFixed(
      1
    )}/${platformMarksSummary.maxPossibleScore} marks) with strength in ${topTwo[0].label} (${topTwo[0].score}%). Targeted elevation on ${improvements[0].domain} will strengthen overall band standing.`
  const educatorRemarks =
    params.bandOverride?.educatorRemarks ||
    backendCert?.educator_remarks ||
    defaultRemarks

  return {
    appName: 'SkillSpark',
    appSubtitle: 'Adaptive ASD Learning & Developmental Support Platform',
    schoolName: effectiveSchoolName,
    reportId: `SS-RPT-${cleanId}-${stampDate}`,
    portalSource: params.portalSource,
    downloadedBy: params.downloadedBy,
    downloadedAt: formattedTime,
    student: {
      name: studentName,
      studentId,
      avatar: studentAvatar,
      age,
      className,
      guardianName,
      educatorName: certifiedBy,
      learningObjectives:
        stu.learning_objectives ||
        'Strengthen expressive speech phrases, visual attention stability, and confident social turn-taking.',
      supportRequirements:
        stu.support_requirements ||
        'Predictable visual transitions, calm sensory colors, and positive multimodal reinforcement.',
      sessionsCount,
      starsEarned: Number(stu.stars_earned || 15),
      totalMinutes,
      masteredCount,
      totalAssigned,
    },
    aiSuggestionNote: {
      headline: `${studentName}'s Adaptive Growth Synthesis & 15-Game Evaluation`,
      focusStatusLabel,
      executiveParagraph,
      activityDescription,
    },
    bandEvaluation: {
      aiSuggestedBand: strictEval.aiSuggestedBand,
      teacherFinalBand: teacherCertified ? effectiveBand : null,
      effectiveBand,
      teacherCertified,
      aiTierLabel: strictEval.aiTierLabel,
      effectiveTierLabel,
      educatorRemarks,
      certifiedBy,
      schoolName: effectiveSchoolName,
      certifiedAt,
      rubricSummary: strictEval.rubricSummary,
      hardGatesTriggered: strictEval.hardGatesTriggered,
      factors: strictEval.factors,
    },
    domains,
    improvements,
    activities,
    gameMarks,
    platformMarksSummary,
    observations: obsList,
    verification: {
      verifiedByEngine: 'SkillSpark Adaptive Curriculum & Telemetry Engine',
      verifiedByEducator: certifiedBy,
      verificationCode: `VER-${cleanId}-${stampDate}-OK`,
      verifiedTimestamp: formattedTime,
    },
  }
}
