import type { StudentAISynthesisReport } from './aiStudentInsights'
import { AVATAR_PRESETS } from '../components/UserAvatar'

const PAGE_W = 1240
const PAGE_H = 1754 // 150 DPI A4 Portrait
const PDF_W = 595.28
const PDF_H = 841.89

const MARGIN_X = 72
const CONTENT_W = PAGE_W - MARGIN_X * 2

const FONT_DISPLAY = '"Fredoka", "Plus Jakarta Sans", system-ui, sans-serif'
const FONT_BODY = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif'
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace'

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  startY: number,
  lineHeight: number
): number {
  let y = startY
  for (const line of lines) {
    ctx.fillText(line, x, y)
    y += lineHeight
  }
  return y
}

function loadAvatarImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src || (!src.startsWith('data:image') && !src.startsWith('http'))) {
    return Promise.resolve(null)
  }
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const timer = window.setTimeout(() => resolve(null), 1500)
    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(null)
    }
    img.src = src
  })
}

function resolveAvatarVisual(avatar: string, studentName: string): { emoji: string; c1: string; c2: string } {
  if (avatar === 'girl-1') return { emoji: '👧', c1: '#A78BFA', c2: '#7C3AED' }
  if (avatar === 'boy-1' || avatar === 'default') return { emoji: '👦', c1: '#38BDF8', c2: '#0284C7' }
  const preset = AVATAR_PRESETS.find((p) => p.id === avatar)
  if (preset) {
    return { emoji: preset.emoji, c1: '#38BDF8', c2: '#58CC02' }
  }
  const initial = (studentName || 'S').trim().charAt(0).toUpperCase()
  return { emoji: initial, c1: '#0284C7', c2: '#059669' }
}

/**
 * Draws the student's actual uploaded DP photo (with square cover-crop) or styled avatar card.
 */
function drawStudentPhotoPlaque(
  ctx: CanvasRenderingContext2D,
  avatarImg: HTMLImageElement | null,
  avatarStr: string,
  studentName: string,
  x: number,
  y: number,
  size: number,
  radius: number,
  borderColor = '#FFFFFF'
) {
  ctx.save()
  // Soft drop frame
  drawRoundedRect(ctx, x - 3, y - 3, size + 6, size + 6, radius + 3)
  ctx.fillStyle = borderColor
  ctx.fill()

  drawRoundedRect(ctx, x, y, size, size, radius)
  ctx.clip()

  if (avatarImg && avatarImg.width > 0 && avatarImg.height > 0) {
    const side = Math.min(avatarImg.width, avatarImg.height)
    const sx = (avatarImg.width - side) / 2
    const sy = (avatarImg.height - side) / 2
    ctx.drawImage(avatarImg, sx, sy, side, side, x, y, size, size)
  } else {
    const vis = resolveAvatarVisual(avatarStr, studentName)
    const g = ctx.createLinearGradient(x, y, x + size, y + size)
    g.addColorStop(0, vis.c1)
    g.addColorStop(1, vis.c2)
    ctx.fillStyle = g
    ctx.fillRect(x, y, size, size)

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 ${Math.round(size * 0.48)}px ${FONT_DISPLAY}`
    ctx.fillText(vis.emoji, x + size / 2, y + size / 2 + 2)
  }
  ctx.restore()

  ctx.save()
  drawRoundedRect(ctx, x, y, size, size, radius)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

/**
 * Full-page diagonal translucent security watermark across every page edge-to-edge.
 */
function drawFullPageWatermark(ctx: CanvasRenderingContext2D, report: StudentAISynthesisReport) {
  ctx.save()
  ctx.translate(PAGE_W / 2, PAGE_H / 2)
  ctx.rotate(-Math.PI / 5.4)

  ctx.font = `700 21px ${FONT_DISPLAY}`
  ctx.fillStyle = 'rgba(28, 176, 246, 0.05)'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (let row = -1120; row <= 1120; row += 230) {
    for (let col = -1120; col <= 1120; col += 430) {
      ctx.fillText(`SKILLSPARK  •  VERIFIED DOSSIER  •  ${report.student.studentId}`, col, row)
    }
  }

  ctx.font = `700 106px ${FONT_DISPLAY}`
  ctx.fillStyle = 'rgba(15, 23, 42, 0.04)'
  ctx.fillText('SKILLSPARK', 0, -40)
  ctx.font = `700 24px ${FONT_BODY}`
  ctx.fillStyle = 'rgba(5, 150, 105, 0.05)'
  ctx.fillText(
    `BAND ${report.bandEvaluation.effectiveBand.toFixed(1)}/10  •  ${report.verification.verificationCode}`,
    0,
    46
  )

  ctx.restore()
}

function drawPageChrome(
  ctx: CanvasRenderingContext2D,
  report: StudentAISynthesisReport,
  pageNum: number,
  totalPages: number
) {
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, PAGE_W, PAGE_H)

  const topGrad = ctx.createLinearGradient(0, 0, PAGE_W, 0)
  topGrad.addColorStop(0, '#0F172A')
  topGrad.addColorStop(0.35, '#1CB0F6')
  topGrad.addColorStop(0.7, '#58CC02')
  topGrad.addColorStop(1, '#F59E0B')
  ctx.fillStyle = topGrad
  ctx.fillRect(0, 0, PAGE_W, 10)

  drawFullPageWatermark(ctx, report)

  ctx.save()
  drawRoundedRect(ctx, MARGIN_X, 32, CONTENT_W, 84, 18)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.85)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  drawRoundedRect(ctx, MARGIN_X + 18, 48, 52, 52, 14)
  const emblemGrad = ctx.createLinearGradient(MARGIN_X + 18, 48, MARGIN_X + 70, 100)
  emblemGrad.addColorStop(0, '#58CC02')
  emblemGrad.addColorStop(1, '#1CB0F6')
  ctx.fillStyle = emblemGrad
  ctx.fill()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 27px ${FONT_DISPLAY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('S', MARGIN_X + 44, 75)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#0F172A'
  ctx.font = `700 26px ${FONT_DISPLAY}`
  ctx.fillText(report.appName, MARGIN_X + 86, 65)

  ctx.fillStyle = '#64748B'
  ctx.font = `600 14px ${FONT_BODY}`
  ctx.fillText(report.appSubtitle, MARGIN_X + 86, 90)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#0369A1'
  ctx.font = `700 14px ${FONT_MONO}`
  ctx.fillText(`${report.reportId}  •  BAND ${report.bandEvaluation.effectiveBand.toFixed(1)}/10`, PAGE_W - MARGIN_X - 20, 64)

  ctx.fillStyle = '#475569'
  ctx.font = `600 14px ${FONT_BODY}`
  ctx.fillText(`Page ${pageNum} of ${totalPages}  •  Executive Developmental Report`, PAGE_W - MARGIN_X - 20, 90)
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.85)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(MARGIN_X, PAGE_H - 88)
  ctx.lineTo(PAGE_W - MARGIN_X, PAGE_H - 88)
  ctx.stroke()

  ctx.fillStyle = '#334155'
  ctx.font = `600 14px ${FONT_BODY}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText(
    `Downloaded From: ${report.portalSource}   •   Generated By: ${report.downloadedBy}   •   ${report.downloadedAt}`,
    MARGIN_X,
    PAGE_H - 72
  )

  ctx.fillStyle = '#94A3B8'
  ctx.font = `500 12px ${FONT_BODY}`
  ctx.fillText(
    'Verified supplemental ASD developmental & educational brief. Not a clinical psychological diagnosis.',
    MARGIN_X,
    PAGE_H - 46
  )

  ctx.textAlign = 'right'
  ctx.fillStyle = '#059669'
  ctx.font = `700 13px ${FONT_MONO}`
  ctx.fillText(`✓ ${report.verification.verificationCode}`, PAGE_W - MARGIN_X, PAGE_H - 72)
  ctx.restore()
}

function drawVerificationSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  gold = false
) {
  ctx.save()
  ctx.translate(cx, cy)

  const primary = gold ? '#B45309' : '#059669'
  const fillBg = gold ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.08)'

  ctx.beginPath()
  ctx.arc(0, 0, 74, 0, Math.PI * 2)
  ctx.fillStyle = fillBg
  ctx.fill()

  ctx.beginPath()
  ctx.arc(0, 0, 72, 0, Math.PI * 2)
  ctx.strokeStyle = primary
  ctx.lineWidth = 3.5
  ctx.setLineDash([8, 5])
  ctx.stroke()

  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(0, 0, 58, 0, Math.PI * 2)
  ctx.strokeStyle = primary
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = primary
  ctx.font = `700 24px ${FONT_DISPLAY}`
  ctx.fillText('✓', 0, -18)

  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('VERIFIED BY', 0, 4)
  ctx.font = `700 14px ${FONT_DISPLAY}`
  ctx.fillStyle = '#0F172A'
  ctx.fillText('SKILLSPARK', 0, 24)
  ctx.restore()
}

function renderPageOne(
  report: StudentAISynthesisReport,
  totalPages: number,
  avatarImg: HTMLImageElement | null
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_W
  canvas.height = PAGE_H
  const ctx = canvas.getContext('2d')!
  drawPageChrome(ctx, report, 1, totalPages)

  let y = 136
  const band = report.bandEvaluation

  // Top Split Banner: Left Student Photo + Name + Audit Info | Right Executive Band Score Box
  const leftBannerW = CONTENT_W - 308
  const rightBandW = 290

  drawRoundedRect(ctx, MARGIN_X, y, leftBannerW, 134, 20)
  ctx.fillStyle = 'rgba(240, 249, 255, 0.88)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Student Portrait Photo Plaque on Left
  drawStudentPhotoPlaque(
    ctx,
    avatarImg,
    report.student.avatar,
    report.student.name,
    MARGIN_X + 18,
    y + 18,
    98,
    22,
    '#FFFFFF'
  )

  const infoX = MARGIN_X + 132
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#0369A1'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('EXECUTIVE DEVELOPMENTAL EVALUATION REPORT', infoX, y + 18)

  ctx.fillStyle = '#0F172A'
  ctx.font = `700 30px ${FONT_DISPLAY}`
  const dispName = report.student.name.length > 22 ? `${report.student.name.slice(0, 20)}…` : report.student.name
  ctx.fillText(dispName, infoX, y + 40)

  ctx.fillStyle = '#334155'
  ctx.font = `600 13px ${FONT_BODY}`
  ctx.fillText(`Source: ${report.portalSource} • By: ${report.downloadedBy}`, infoX, y + 82)
  ctx.fillStyle = '#475569'
  ctx.font = `600 12px ${FONT_MONO}`
  ctx.fillText(`Exported: ${report.downloadedAt}`, infoX, y + 104)

  // Right: Band Score Plaque (out of 10)
  const rx = MARGIN_X + leftBannerW + 18
  drawRoundedRect(ctx, rx, y, rightBandW, 134, 20)
  ctx.fillStyle = band.teacherCertified ? 'rgba(15, 23, 42, 0.96)' : 'rgba(30, 41, 59, 0.94)'
  ctx.fill()
  ctx.strokeStyle = band.teacherCertified ? '#F59E0B' : '#38BDF8'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = band.teacherCertified ? '#FCD34D' : '#7DD3FC'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText(
    band.teacherCertified ? '★ TEACHER CERTIFIED BAND' : 'AI STRICT RUBRIC BENCHMARK',
    rx + rightBandW / 2,
    y + 16
  )

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 42px ${FONT_DISPLAY}`
  ctx.fillText(`${band.effectiveBand.toFixed(1)} / 10`, rx + rightBandW / 2, y + 38)

  ctx.fillStyle = '#CBD5E1'
  ctx.font = `600 12px ${FONT_BODY}`
  const tierLine = band.effectiveTierLabel.split('•')[1]?.trim() || band.effectiveTierLabel
  ctx.fillText(tierLine, rx + rightBandW / 2, y + 88)
  ctx.fillStyle = '#94A3B8'
  ctx.font = `600 12px ${FONT_MONO}`
  ctx.fillText(`Strict AI Valuation: ${band.aiSuggestedBand.toFixed(1)}/10`, rx + rightBandW / 2, y + 108)

  ctx.textAlign = 'left'
  y += 154

  // 8-Field Learner Metadata Table
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 126, 18)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.94)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  const pSum = report.platformMarksSummary
  const metaItems = [
    { k: 'STUDENT ID', v: report.student.studentId },
    { k: 'AGE / CLASSROOM', v: `Age ${report.student.age} • ${report.student.className}` },
    { k: 'PRIMARY GUARDIAN', v: report.student.guardianName },
    { k: 'ASSESSOR / EDUCATOR', v: band.certifiedBy },
    { k: '15-GAME MARKS TOTAL', v: `${pSum.totalScore.toFixed(1)} / ${pSum.maxPossibleScore}` },
    { k: 'ATTEMPTED GAME AVG', v: `${pSum.attemptedAverageOutOf10.toFixed(1)} / 10 (${pSum.masteredCount}/15 Mastered)` },
    { k: 'PRACTICE VOLUME', v: `${report.student.sessionsCount} Rounds • ${report.student.totalMinutes} mins` },
    { k: 'CERTIFICATION STATUS', v: band.teacherCertified ? 'Teacher Certified ✓' : 'Awaiting Sign-Off' },
  ]
  const colW = (CONTENT_W - 44) / 4
  metaItems.forEach((m, idx) => {
    const col = idx % 4
    const row = Math.floor(idx / 4)
    const mx = MARGIN_X + 22 + col * colW
    const my = y + 18 + row * 52
    ctx.fillStyle = '#64748B'
    ctx.font = `700 11px ${FONT_BODY}`
    ctx.fillText(m.k, mx, my)
    ctx.fillStyle = '#0F172A'
    ctx.font = `700 15px ${FONT_BODY}`
    const clipped = m.v.length > 26 ? `${m.v.slice(0, 24)}…` : m.v
    ctx.fillText(clipped, mx, my + 17)
  })

  y += 146

  // Structured AI Suggestion Note & Activity Narrative Card
  ctx.font = `500 16px ${FONT_BODY}`
  const execLines = wrapText(ctx, report.aiSuggestionNote.executiveParagraph, CONTENT_W - 56)
  const actLines = wrapText(ctx, report.aiSuggestionNote.activityDescription, CONTENT_W - 56)
  const noteCardH = 118 + execLines.length * 24 + actLines.length * 24

  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, noteCardH, 20)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  drawRoundedRect(ctx, MARGIN_X, y, 9, noteCardH, 4)
  ctx.fillStyle = '#1CB0F6'
  ctx.fill()

  ctx.fillStyle = '#0369A1'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('SECTION 1  •  AI CLINICAL-EDUCATIONAL SUGGESTION NOTE & ACTIVITY BRIEF', MARGIN_X + 26, y + 18)

  ctx.fillStyle = '#0F172A'
  ctx.font = `700 20px ${FONT_DISPLAY}`
  ctx.fillText(report.aiSuggestionNote.headline, MARGIN_X + 26, y + 40)

  ctx.fillStyle = '#334155'
  ctx.font = `500 16px ${FONT_BODY}`
  const ty = drawLines(ctx, execLines, MARGIN_X + 26, y + 74, 24)

  ctx.fillStyle = '#0F172A'
  ctx.font = `700 14px ${FONT_BODY}`
  ctx.fillText('Curriculum Engagement Narrative:', MARGIN_X + 26, ty + 6)
  ctx.fillStyle = '#334155'
  ctx.font = `500 16px ${FONT_BODY}`
  drawLines(ctx, actLines, MARGIN_X + 26, ty + 28, 24)

  y += noteCardH + 22

  // 6-Domain Developmental Performance Grid
  ctx.fillStyle = '#0F172A'
  ctx.font = `700 21px ${FONT_DISPLAY}`
  ctx.fillText('Section 2  •  6-Domain Developmental Mastery Profile', MARGIN_X, y)
  y += 32

  const domColors: Record<string, string> = {
    Strength: '#58CC02',
    Developing: '#1CB0F6',
    'Priority Focus': '#FF9600',
  }

  const cardW = (CONTENT_W - 20) / 2
  report.domains.forEach((d, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const dx = MARGIN_X + col * (cardW + 20)
    const dy = y + row * 120

    drawRoundedRect(ctx, dx, dy, cardW, 106, 16)
    ctx.fillStyle = 'rgba(248, 250, 252, 0.94)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = '#0F172A'
    ctx.font = `700 15px ${FONT_BODY}`
    ctx.fillText(d.label, dx + 18, dy + 15)

    const barColor = domColors[d.status] || '#1CB0F6'
    ctx.textAlign = 'right'
    ctx.fillStyle = barColor
    ctx.font = `700 19px ${FONT_DISPLAY}`
    ctx.fillText(`${d.score}%`, dx + cardW - 18, dy + 13)
    ctx.textAlign = 'left'

    drawRoundedRect(ctx, dx + 18, dy + 42, cardW - 36, 11, 5)
    ctx.fillStyle = '#E2E8F0'
    ctx.fill()
    drawRoundedRect(ctx, dx + 18, dy + 42, Math.max(18, ((cardW - 36) * d.score) / 100), 11, 5)
    ctx.fillStyle = barColor
    ctx.fill()

    ctx.fillStyle = '#475569'
    ctx.font = `500 13px ${FONT_BODY}`
    const descLines = wrapText(ctx, `${d.status}: ${d.interpretation}`, cardW - 36).slice(0, 2)
    drawLines(ctx, descLines, dx + 18, dy + 63, 17)
  })

  return canvas
}

/**
 * Page 2: Structured Improvements (compact cards) + Complete All-15-Game Mark Sheet (/10 per difficulty)
 */
function renderPageTwo(report: StudentAISynthesisReport, totalPages: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_W
  canvas.height = PAGE_H
  const ctx = canvas.getContext('2d')!
  drawPageChrome(ctx, report, 2, totalPages)

  let y = 136
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#0F172A'
  ctx.font = `700 22px ${FONT_DISPLAY}`
  ctx.fillText('Section 3  •  Structured Improvement Roadmap (Top Priority Areas)', MARGIN_X, y)
  ctx.fillStyle = '#64748B'
  ctx.font = `500 14px ${FONT_BODY}`
  ctx.fillText(
    'Targeted classroom and home interventions prioritized to raise cross-domain mastery.',
    MARGIN_X,
    y + 26
  )
  y += 56

  report.improvements.forEach((imp, idx) => {
    ctx.font = `500 14px ${FONT_BODY}`
    const classLines = wrapText(ctx, `Educator: ${imp.classroomAction}`, CONTENT_W - 44).slice(0, 2)
    const homeLines = wrapText(ctx, `Home Carryover: ${imp.homeCarryover}`, CONTENT_W - 44).slice(0, 2)
    const blockH = 68 + (classLines.length + homeLines.length) * 19

    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, blockH, 14)
    ctx.fillStyle = idx === 0 ? 'rgba(255, 251, 235, 0.92)' : 'rgba(248, 250, 252, 0.94)'
    ctx.fill()
    ctx.strokeStyle = idx === 0 ? 'rgba(245, 158, 11, 0.65)' : 'rgba(203, 213, 225, 0.85)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = idx === 0 ? '#B45309' : '#0369A1'
    ctx.font = `700 11px ${FONT_BODY}`
    ctx.fillText(
      `${imp.priority.toUpperCase()}  •  ${imp.currentScore}% → TARGET ${imp.targetScore}%`,
      MARGIN_X + 18,
      y + 12
    )

    ctx.textAlign = 'right'
    ctx.fillStyle = '#059669'
    ctx.font = `700 12px ${FONT_BODY}`
    ctx.fillText(`Recommended Quest: ${imp.recommendedGameName}`, PAGE_W - MARGIN_X - 18, y + 12)
    ctx.textAlign = 'left'

    ctx.fillStyle = '#0F172A'
    ctx.font = `700 18px ${FONT_DISPLAY}`
    ctx.fillText(`${idx + 1}. ${imp.domain}`, MARGIN_X + 18, y + 30)

    let py = y + 56
    ctx.fillStyle = '#1E293B'
    ctx.font = `600 14px ${FONT_BODY}`
    py = drawLines(ctx, classLines, MARGIN_X + 18, py, 19) + 2
    ctx.fillStyle = '#0F766E'
    drawLines(ctx, homeLines, MARGIN_X + 18, py, 19)

    y += blockH + 12
  })

  // Section 4: Complete All-15-Platform-Games Marks Sheet (/10 based on Performance & Difficulty)
  y += 10
  ctx.fillStyle = '#0F172A'
  ctx.font = `700 22px ${FONT_DISPLAY}`
  ctx.fillText('Section 4  •  All 15 Platform Games — Difficulty & Marks Evaluation (/ 10)', MARGIN_X, y)
  ctx.fillStyle = '#64748B'
  ctx.font = `500 13px ${FONT_BODY}`
  ctx.fillText(
    'Every game across Levels 1–5 scored out of 10 using session performance telemetry, domain alignment, and difficulty multiplier.',
    MARGIN_X,
    y + 26
  )
  y += 50

  // Table Header
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 38, 10)
  ctx.fillStyle = '#0F172A'
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('#', MARGIN_X + 14, y + 13)
  ctx.fillText('GAME ACTIVITY (ALL 15)', MARGIN_X + 52, y + 13)
  ctx.fillText('LEVEL / DOMAIN', MARGIN_X + 350, y + 13)
  ctx.fillText('DIFFICULTY', MARGIN_X + 575, y + 13)
  ctx.fillText('STATUS', MARGIN_X + 705, y + 13)
  ctx.fillText('BASIS', MARGIN_X + 820, y + 13)
  ctx.textAlign = 'right'
  ctx.fillText('MARK / 10', PAGE_W - MARGIN_X - 16, y + 13)
  ctx.textAlign = 'left'
  y += 42

  report.gameMarks.forEach((gm, idx) => {
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 38, 8)
    ctx.fillStyle =
      gm.status === 'Mastered'
        ? idx % 2 === 0
          ? 'rgba(240, 253, 244, 0.92)'
          : 'rgba(236, 253, 245, 0.92)'
        : gm.status === 'Active'
        ? 'rgba(240, 249, 255, 0.94)'
        : idx % 2 === 0
        ? 'rgba(248, 250, 252, 0.9)'
        : 'rgba(255, 255, 255, 0.9)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = '#64748B'
    ctx.font = `700 12px ${FONT_MONO}`
    ctx.fillText(`${gm.index}`, MARGIN_X + 14, y + 13)

    ctx.fillStyle = '#0F172A'
    ctx.font = `700 14px ${FONT_BODY}`
    const gTitle = gm.gameName.length > 24 ? `${gm.gameName.slice(0, 22)}…` : gm.gameName
    ctx.fillText(gTitle, MARGIN_X + 52, y + 12)

    ctx.fillStyle = '#475569'
    ctx.font = `500 13px ${FONT_BODY}`
    ctx.fillText(`L${gm.level} • ${gm.domainLabel}`, MARGIN_X + 350, y + 13)

    ctx.fillStyle = '#0369A1'
    ctx.font = `700 12px ${FONT_MONO}`
    ctx.fillText(gm.difficultyTierLabel, MARGIN_X + 575, y + 13)

    ctx.fillStyle =
      gm.status === 'Mastered'
        ? '#059669'
        : gm.status === 'Active'
        ? '#0284C7'
        : gm.status === 'Assigned'
        ? '#D97706'
        : '#94A3B8'
    ctx.font = `700 12px ${FONT_BODY}`
    ctx.fillText(gm.status, MARGIN_X + 705, y + 13)

    ctx.fillStyle = '#64748B'
    ctx.font = `500 11px ${FONT_BODY}`
    const basisClip =
      gm.performanceSource.length > 28 ? `${gm.performanceSource.slice(0, 26)}…` : gm.performanceSource
    ctx.fillText(basisClip, MARGIN_X + 820, y + 14)

    ctx.textAlign = 'right'
    ctx.fillStyle =
      gm.markOutOf10 >= 7.0 ? '#059669' : gm.markOutOf10 >= 4.0 ? '#0284C7' : gm.markOutOf10 > 0 ? '#D97706' : '#94A3B8'
    ctx.font = `700 15px ${FONT_MONO}`
    ctx.fillText(`${gm.markOutOf10.toFixed(1)}`, PAGE_W - MARGIN_X - 16, y + 12)
    ctx.textAlign = 'left'

    y += 40
  })

  // Total & Average Marks Footer Row
  const sum = report.platformMarksSummary
  drawRoundedRect(ctx, MARGIN_X, y + 4, CONTENT_W, 44, 12)
  ctx.fillStyle = '#0F172A'
  ctx.fill()
  ctx.fillStyle = '#FCD34D'
  ctx.font = `700 14px ${FONT_BODY}`
  ctx.fillText(
    `PLATFORM SUMMARY:  ${sum.masteredCount}/15 Mastered  •  ${sum.attemptedCount}/15 Attempted  •  Attempted Avg: ${sum.attemptedAverageOutOf10.toFixed(1)}/10`,
    MARGIN_X + 18,
    y + 18
  )
  ctx.textAlign = 'right'
  ctx.fillStyle = '#34D399'
  ctx.font = `700 16px ${FONT_MONO}`
  ctx.fillText(`TOTAL: ${sum.totalScore.toFixed(1)} / ${sum.maxPossibleScore}.0`, PAGE_W - MARGIN_X - 18, y + 16)
  ctx.textAlign = 'left'

  return canvas
}

function renderPageThree(report: StudentAISynthesisReport, totalPages: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_W
  canvas.height = PAGE_H
  const ctx = canvas.getContext('2d')!
  drawPageChrome(ctx, report, 3, totalPages)

  let y = 142
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'

  const band = report.bandEvaluation

  ctx.fillStyle = '#0F172A'
  ctx.font = `700 22px ${FONT_DISPLAY}`
  ctx.fillText('Section 5  •  Strict 10-Point Band Valuation Audit Ledger', MARGIN_X, y)
  ctx.fillStyle = '#64748B'
  ctx.font = `500 14px ${FONT_BODY}`
  ctx.fillText(
    'Multi-factor non-linear valuation across domain balance & all-15-game difficulty marks; final band certified by educator.',
    MARGIN_X,
    y + 28
  )
  y += 60

  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 40, 11)
  ctx.fillStyle = '#0F172A'
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 13px ${FONT_BODY}`
  ctx.fillText('VALUATION CRITERION', MARGIN_X + 18, y + 12)
  ctx.fillText('OBSERVED METRIC', MARGIN_X + 340, y + 12)
  ctx.fillText('IMPACT', MARGIN_X + 585, y + 12)
  ctx.fillText('RUBRIC RATIONALE', MARGIN_X + 735, y + 12)
  y += 46

  band.factors.forEach((f, idx) => {
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 48, 10)
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(248, 250, 252, 0.94)' : 'rgba(255, 255, 255, 0.94)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = '#0F172A'
    ctx.font = `700 14px ${FONT_BODY}`
    ctx.fillText(f.criterion, MARGIN_X + 18, y + 15)

    ctx.fillStyle = '#334155'
    ctx.font = `600 13px ${FONT_MONO}`
    ctx.fillText(f.observed, MARGIN_X + 340, y + 15)

    ctx.fillStyle = f.impact.startsWith('-') ? '#B45309' : '#059669'
    ctx.font = `700 14px ${FONT_MONO}`
    ctx.fillText(f.impact, MARGIN_X + 585, y + 15)

    ctx.fillStyle = '#475569'
    ctx.font = `500 12px ${FONT_BODY}`
    const noteLines = wrapText(ctx, f.assessment, 330).slice(0, 2)
    drawLines(ctx, noteLines, MARGIN_X + 735, y + 9, 15)

    y += 52
  })

  const gateText =
    band.hardGatesTriggered.length > 0
      ? `Strict Ceiling Gates Applied: ${band.hardGatesTriggered.join(' • ')}`
      : 'Ceiling Gates: All minimum rigor gates satisfied.'
  ctx.font = `600 14px ${FONT_BODY}`
  const gateLines = wrapText(ctx, gateText, CONTENT_W - 44).slice(0, 3)
  const gateBoxH = 66 + gateLines.length * 20

  drawRoundedRect(ctx, MARGIN_X, y + 6, CONTENT_W, gateBoxH, 16)
  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#92400E'
  ctx.font = `700 14px ${FONT_BODY}`
  ctx.fillText(
    `AI Suggested Strict Band: ${band.aiSuggestedBand.toFixed(1)} / 10.0   •   Final Teacher Band: ${
      band.teacherCertified && band.teacherFinalBand !== null
        ? `${band.teacherFinalBand.toFixed(1)} / 10.0 (Certified)`
        : 'Pending Teacher Certification'
    }`,
    MARGIN_X + 20,
    y + 20
  )
  ctx.fillStyle = '#78350F'
  ctx.font = `500 14px ${FONT_BODY}`
  drawLines(ctx, gateLines, MARGIN_X + 20, y + 48, 20)

  y += gateBoxH + 26

  ctx.fillStyle = '#0F172A'
  ctx.font = `700 21px ${FONT_DISPLAY}`
  ctx.fillText('Section 6  •  Classroom & Home Observations Summary', MARGIN_X, y)
  y += 32

  report.observations.slice(0, 3).forEach((obs) => {
    ctx.font = `500 15px ${FONT_BODY}`
    const nLines = wrapText(ctx, obs.note, CONTENT_W - 44).slice(0, 2)
    const boxH = 44 + nLines.length * 21

    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, boxH, 14)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.9)'
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.fillStyle = obs.source === 'Educator' ? '#059669' : '#D97706'
    ctx.font = `700 12px ${FONT_BODY}`
    ctx.fillText(`${obs.source.toUpperCase()} NOTE  •  ${obs.date}`, MARGIN_X + 20, y + 12)

    ctx.fillStyle = '#334155'
    ctx.font = `500 15px ${FONT_BODY}`
    drawLines(ctx, nLines, MARGIN_X + 20, y + 32, 21)

    y += boxH + 12
  })

  const verY = Math.max(y + 16, PAGE_H - 384)
  drawRoundedRect(ctx, MARGIN_X, verY, CONTENT_W, 272, 22)
  ctx.fillStyle = 'rgba(240, 253, 250, 0.93)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#047857'
  ctx.font = `700 13px ${FONT_BODY}`
  ctx.fillText('OFFICIAL VERIFICATION, AUTHENTICITY & EXPORT AUDIT', MARGIN_X + 26, verY + 20)

  ctx.fillStyle = '#0F172A'
  ctx.font = `700 23px ${FONT_DISPLAY}`
  ctx.fillText('Verified Progress Dossier & Educator Sign-Off', MARGIN_X + 26, verY + 44)

  const leftX = MARGIN_X + 26
  ctx.fillStyle = '#475569'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('VERIFIED BY EDUCATOR / ASSESSOR', leftX, verY + 98)
  ctx.fillStyle = '#0F172A'
  ctx.font = `700 18px ${FONT_DISPLAY}`
  ctx.fillText(report.verification.verifiedByEducator, leftX, verY + 118)

  ctx.fillStyle = '#475569'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('VALUATION ENGINE & AUTH CODE', leftX, verY + 168)
  ctx.fillStyle = '#0F172A'
  ctx.font = `600 15px ${FONT_BODY}`
  ctx.fillText(report.verification.verifiedByEngine, leftX, verY + 188)
  ctx.fillStyle = '#059669'
  ctx.font = `700 14px ${FONT_MONO}`
  ctx.fillText(report.verification.verificationCode, leftX, verY + 212)

  const midX = MARGIN_X + 440
  ctx.fillStyle = '#475569'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('DOWNLOAD PORTAL PROVENANCE', midX, verY + 98)
  ctx.fillStyle = '#0284C7'
  ctx.font = `700 16px ${FONT_BODY}`
  ctx.fillText(report.portalSource, midX, verY + 118)

  ctx.fillStyle = '#475569'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('EXPORTED BY & TIMESTAMP', midX, verY + 168)
  ctx.fillStyle = '#0F172A'
  ctx.font = `600 15px ${FONT_BODY}`
  ctx.fillText(report.downloadedBy, midX, verY + 188)
  ctx.fillStyle = '#059669'
  ctx.font = `700 14px ${FONT_MONO}`
  ctx.fillText(report.downloadedAt, midX, verY + 212)

  drawVerificationSeal(ctx, PAGE_W - MARGIN_X - 108, verY + 144, false)

  return canvas
}

/**
 * Page 4: Ceremonial Framed Student Performance Band Certificate featuring Student Photo
 */
function renderPageFourCertificate(
  report: StudentAISynthesisReport,
  totalPages: number,
  avatarImg: HTMLImageElement | null
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_W
  canvas.height = PAGE_H
  const ctx = canvas.getContext('2d')!
  drawPageChrome(ctx, report, 4, totalPages)

  const band = report.bandEvaluation

  const fx = MARGIN_X
  const fy = 140
  const fw = CONTENT_W
  const fh = PAGE_H - 250

  drawRoundedRect(ctx, fx, fy, fw, fh, 28)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
  ctx.fill()
  ctx.strokeStyle = '#0F172A'
  ctx.lineWidth = 4
  ctx.stroke()

  drawRoundedRect(ctx, fx + 18, fy + 18, fw - 36, fh - 36, 20)
  ctx.strokeStyle = '#D97706'
  ctx.lineWidth = 2.5
  ctx.stroke()

  drawRoundedRect(ctx, fx + 30, fy + 30, fw - 60, fh - 60, 14)
  ctx.strokeStyle = 'rgba(5, 150, 105, 0.45)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([6, 6])
  ctx.stroke()
  ctx.setLineDash([])

  const cx = PAGE_W / 2
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  drawRoundedRect(ctx, cx - 235, fy + 56, 470, 36, 18)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)'
  ctx.fill()
  ctx.fillStyle = '#FCD34D'
  ctx.font = `700 13px ${FONT_BODY}`
  ctx.fillText('SKILLSPARK OFFICIAL CREDENTIAL & ASSESSMENT AWARD', cx, fy + 67)

  ctx.fillStyle = '#0F172A'
  ctx.font = `700 42px ${FONT_DISPLAY}`
  ctx.fillText('Performance Band Certificate', cx, fy + 108)

  ctx.fillStyle = '#64748B'
  ctx.font = `600 15px ${FONT_BODY}`
  ctx.fillText('THIS OFFICIAL CERTIFICATE RECOGNIZES AND CERTIFIES THAT', cx, fy + 162)

  // Framed Recipient Identity Banner with Student Photo Portrait
  const recW = 680
  const recX = cx - recW / 2
  const recY = fy + 196
  drawRoundedRect(ctx, recX, recY, recW, 114, 22)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.95)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.5)'
  ctx.lineWidth = 2
  ctx.stroke()

  drawStudentPhotoPlaque(
    ctx,
    avatarImg,
    report.student.avatar,
    report.student.name,
    recX + 18,
    recY + 13,
    88,
    20,
    '#F59E0B'
  )

  ctx.textAlign = 'left'
  ctx.fillStyle = '#0369A1'
  ctx.font = `700 38px ${FONT_DISPLAY}`
  const certName = report.student.name.length > 20 ? `${report.student.name.slice(0, 18)}…` : report.student.name
  ctx.fillText(certName, recX + 126, recY + 18)

  ctx.fillStyle = '#475569'
  ctx.font = `600 15px ${FONT_BODY}`
  ctx.fillText(
    `Student ID: ${report.student.studentId}  •  Age ${report.student.age}  •  ${report.student.className}`,
    recX + 126,
    recY + 68
  )

  ctx.textAlign = 'center'
  ctx.fillStyle = '#334155'
  ctx.font = `500 17px ${FONT_BODY}`
  ctx.fillText(
    `earned ${report.platformMarksSummary.totalScore.toFixed(1)}/${report.platformMarksSummary.maxPossibleScore} platform marks across 15 adaptive quests`,
    cx,
    fy + 334
  )
  ctx.fillText(
    'and has been formally evaluated under strict multi-factor clinical-educational standards.',
    cx,
    fy + 362
  )

  // Ceremonial Band Medallion Crest
  const medY = fy + 538
  ctx.save()
  ctx.translate(cx, medY)

  const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, 148)
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.28)')
  grad.addColorStop(0.7, 'rgba(16, 185, 129, 0.14)')
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(0, 0, 148, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.arc(0, 0, 120, 0, Math.PI * 2)
  ctx.fillStyle = '#0F172A'
  ctx.fill()
  ctx.strokeStyle = '#F59E0B'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, 108, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#FCD34D'
  ctx.font = `700 14px ${FONT_BODY}`
  ctx.fillText(band.teacherCertified ? 'FINAL CERTIFIED BAND' : 'AI BENCHMARK BAND', 0, -54)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 56px ${FONT_DISPLAY}`
  ctx.fillText(`${band.effectiveBand.toFixed(1)}`, -20, -4)
  ctx.fillStyle = '#94A3B8'
  ctx.font = `700 24px ${FONT_DISPLAY}`
  ctx.fillText('/ 10', 46, 6)

  ctx.fillStyle = '#34D399'
  ctx.font = `700 13px ${FONT_MONO}`
  ctx.fillText(`AI STRICT RUBRIC: ${band.aiSuggestedBand.toFixed(1)}/10`, 0, 56)
  ctx.restore()

  drawRoundedRect(ctx, cx - 250, medY + 144, 500, 44, 22)
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(5, 150, 105, 0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#065F46'
  ctx.font = `700 18px ${FONT_DISPLAY}`
  ctx.fillText(band.effectiveTierLabel, cx, medY + 166)

  const remY = medY + 214
  ctx.textBaseline = 'top'
  ctx.font = `500 16px ${FONT_BODY}`
  const remLines = wrapText(ctx, band.educatorRemarks, fw - 180).slice(0, 4)
  const remBoxH = 66 + remLines.length * 24

  drawRoundedRect(ctx, fx + 64, remY, fw - 128, remBoxH, 16)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.94)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#64748B'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('EDUCATOR EVALUATION CITATION & REMARKS', cx, remY + 14)

  ctx.fillStyle = '#1E293B'
  ctx.font = `500 16px ${FONT_BODY}`
  remLines.forEach((l, i) => {
    ctx.fillText(l, cx, remY + 40 + i * 24)
  })

  const sigY = fy + fh - 208
  ctx.textAlign = 'left'
  ctx.fillStyle = '#0F172A'
  ctx.font = `700 20px ${FONT_DISPLAY}`
  ctx.fillText(band.certifiedBy, fx + 72, sigY + 34)
  ctx.strokeStyle = '#94A3B8'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(fx + 72, sigY + 64)
  ctx.lineTo(fx + 390, sigY + 64)
  ctx.stroke()
  ctx.fillStyle = '#64748B'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('AUTHORIZED BY EDUCATOR / ASSESSOR', fx + 72, sigY + 74)
  ctx.fillStyle = '#059669'
  ctx.font = `600 13px ${FONT_MONO}`
  ctx.fillText(
    band.teacherCertified ? `Certified: ${band.certifiedAt}` : 'Status: Pending Educator Finalization',
    fx + 72,
    sigY + 96
  )

  drawVerificationSeal(ctx, cx, sigY + 58, true)

  const rEdge = fx + fw - 72
  ctx.textAlign = 'right'
  ctx.fillStyle = '#0284C7'
  ctx.font = `700 16px ${FONT_BODY}`
  ctx.fillText(report.portalSource, rEdge, sigY + 36)
  ctx.strokeStyle = '#94A3B8'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(rEdge - 310, sigY + 64)
  ctx.lineTo(rEdge, sigY + 64)
  ctx.stroke()
  ctx.fillStyle = '#64748B'
  ctx.font = `700 12px ${FONT_BODY}`
  ctx.fillText('ISSUED / DOWNLOADED FROM PORTAL', rEdge, sigY + 74)
  ctx.fillStyle = '#0F172A'
  ctx.font = `600 13px ${FONT_MONO}`
  ctx.fillText(report.downloadedAt, rEdge, sigY + 96)

  return canvas
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || ''
  const bin = atob(base64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i)
  }
  return out
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((acc, c) => acc + c.length, 0)
  const merged = new Uint8Array(total)
  let offset = 0
  for (const c of chunks) {
    merged.set(c, offset)
    offset += c.length
  }
  return merged
}

function buildPdfFromCanvases(canvases: HTMLCanvasElement[]): Blob {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let cursor = 0

  const pushBytes = (bytes: Uint8Array) => {
    parts.push(bytes)
    cursor += bytes.length
  }
  const pushStr = (str: string) => pushBytes(enc.encode(str))

  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))

  const startObj = (id: number) => {
    offsets[id] = cursor
    pushStr(`${id} 0 obj\n`)
  }
  const endObj = () => {
    pushStr('\nendobj\n')
  }

  const pageCount = canvases.length
  const pageIds: number[] = []
  for (let i = 0; i < pageCount; i++) {
    pageIds.push(3 + i * 3)
  }

  startObj(1)
  pushStr('<< /Type /Catalog /Pages 2 0 R >>')
  endObj()

  startObj(2)
  pushStr(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`)
  endObj()

  for (let i = 0; i < pageCount; i++) {
    const pageObjId = 3 + i * 3
    const contentObjId = pageObjId + 1
    const imgObjId = pageObjId + 2
    const imName = `Im${i + 1}`

    const canvas = canvases[i]
    const jpegBytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92))
    const streamCmd = `q\n${PDF_W.toFixed(2)} 0 0 ${PDF_H.toFixed(2)} 0 0 cm\n/${imName} Do\nQ\n`

    startObj(pageObjId)
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_W.toFixed(2)} ${PDF_H.toFixed(
        2
      )}] /Resources << /XObject << /${imName} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    )
    endObj()

    startObj(contentObjId)
    pushStr(`<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream`)
    endObj()

    startObj(imgObjId)
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    )
    pushBytes(jpegBytes)
    pushStr('\nendstream')
    endObj()
  }

  const xrefOffset = cursor
  const totalObjects = 2 + pageCount * 3
  pushStr(`xref\n0 ${totalObjects + 1}\n`)
  pushStr('0000000000 65535 f \n')
  for (let id = 1; id <= totalObjects; id++) {
    const off = String(offsets[id] || 0).padStart(10, '0')
    pushStr(`${off} 00000 n \n`)
  }

  pushStr(`trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`)

  const pdfBytes = concatBytes(parts)
  return new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
}

export async function generateStudentProgressPdf(
  report: StudentAISynthesisReport
): Promise<{ filename: string; downloadedAt: string; pageCount: number }> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await (document as any).fonts.ready
    } catch {
      // Proceed smoothly
    }
  }

  const avatarImg = await loadAvatarImage(report.student.avatar)

  const totalPages = 4
  const pages = [
    renderPageOne(report, totalPages, avatarImg),
    renderPageTwo(report, totalPages),
    renderPageThree(report, totalPages),
    renderPageFourCertificate(report, totalPages, avatarImg),
  ]

  const blob = buildPdfFromCanvases(pages)
  const safeStudent =
    report.student.name.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Student'
  const isoDay = new Date().toISOString().slice(0, 10)
  const filename = `SkillSpark_${safeStudent}_Band_Report_${isoDay}.pdf`

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)

  return {
    filename,
    downloadedAt: report.downloadedAt,
    pageCount: totalPages,
  }
}
