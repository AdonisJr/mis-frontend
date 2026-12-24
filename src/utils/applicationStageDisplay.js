import { isPurgedApplicant } from '@/utils/applicantDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { HISTORY_TIMESTAMP_FORMAT } from '@/utils/studentRequirementDisplay.js'

const STAGE_APPLIED = 'applied'
const STAGE_DEMO_TEACHING = 'demo_teaching'
const STAGE_OFFER = 'offer'
const STAGE_HIRED = 'hired'
const STAGE_REJECTED = 'rejected'
const STAGE_WITHDRAWN = 'withdrawn'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const ARROW_TEXT = ' → '

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

// mirrors be Application::STAGES
export const APPLICATION_STAGE_OPTIONS = freezeOptions([
  { value: STAGE_APPLIED, label: 'Applied' },
  { value: 'screening', label: 'Screening' },
  { value: 'interview', label: 'Interview' },
  { value: STAGE_DEMO_TEACHING, label: 'Demo teaching' },
  { value: STAGE_OFFER, label: 'Offer' },
  { value: STAGE_HIRED, label: 'Hired' },
  { value: STAGE_REJECTED, label: 'Rejected' },
  { value: STAGE_WITHDRAWN, label: 'Withdrawn' },
])

// mirrors be Application::MOVE_STAGES
export const MOVE_STAGES = Object.freeze(['screening', 'interview', STAGE_DEMO_TEACHING, STAGE_OFFER, STAGE_REJECTED, STAGE_WITHDRAWN])
// mirrors be Application::TERMINAL_STAGES
export const TERMINAL_STAGES = Object.freeze([STAGE_HIRED, STAGE_REJECTED, STAGE_WITHDRAWN])
export const CONFIRM_STAGES = Object.freeze([STAGE_REJECTED, STAGE_WITHDRAWN])

const STAGE_CHIP_CLASSES = Object.freeze({
  [STAGE_HIRED]: 'bg-success-soft text-success',
  [STAGE_REJECTED]: 'bg-danger-soft text-danger',
  [STAGE_OFFER]: 'bg-warning-soft text-warning',
})

export function getStageLabel(stage) {
  const matchedOption = APPLICATION_STAGE_OPTIONS.find((option) => option.value === stage)
  return matchedOption ? matchedOption.label : String(stage)
}

export function getStageChip(stage) {
  const isKnownStage = APPLICATION_STAGE_OPTIONS.some((option) => option.value === stage)
  if (!isKnownStage) return { label: String(stage), colorClass: NEUTRAL_CHIP_CLASS }
  return { label: getStageLabel(stage), colorClass: STAGE_CHIP_CLASSES[stage] ?? NEUTRAL_CHIP_CLASS }
}

// the targets are be's own allowed_stages; fe only drops values it has no label for and fixes the order
export function listMoveTargets(application) {
  const allowedStages = application?.allowed_stages
  if (!Array.isArray(allowedStages)) return []
  return MOVE_STAGES.filter((moveStage) => allowedStages.includes(moveStage))
}

export function isConfirmStage(stage) {
  return CONFIRM_STAGES.includes(stage)
}

export function isTerminalStage(stage) {
  return TERMINAL_STAGES.includes(stage)
}

export function canHireApplication(application) {
  return application?.stage === STAGE_OFFER && !isPurgedApplicant(application.applicant)
}

function isStageShown(stage, boardContext) {
  if (stage !== STAGE_DEMO_TEACHING) return true
  return boardContext.opening?.requires_demo_teaching === true || boardContext.occupiedStages.has(stage)
}

export function buildBoardColumns(applications, opening) {
  const applicationList = Array.isArray(applications) ? applications : []
  const boardContext = { opening, occupiedStages: new Set(applicationList.map((application) => application.stage)) }
  return APPLICATION_STAGE_OPTIONS.filter((option) => isStageShown(option.value, boardContext)).map((option) => ({
    key: option.value,
    label: option.label,
    applications: applicationList.filter((application) => application.stage === option.value),
  }))
}

function formatEventTime(createdAt) {
  const eventDate = new Date(createdAt)
  return Number.isNaN(eventDate.getTime()) ? NO_VALUE_LABEL : HISTORY_TIMESTAMP_FORMAT.format(eventDate)
}

function buildStageEventText(stageEvent) {
  const toLabel = getStageLabel(stageEvent.to_stage)
  if (stageEvent.from_stage === null || stageEvent.from_stage === undefined) return toLabel
  return `${getStageLabel(stageEvent.from_stage)}${ARROW_TEXT}${toLabel}`
}

// be sends the events oldest first; the list reads newest first
export function buildStageEventRows(stageEvents) {
  if (!Array.isArray(stageEvents)) return []
  return [...stageEvents].reverse().map((stageEvent) => ({
    key: stageEvent.id,
    text: buildStageEventText(stageEvent),
    timeText: formatEventTime(stageEvent.created_at),
    actorText: stageEvent.actor?.name ?? NO_VALUE_LABEL,
    noteText: stageEvent.note ?? '',
  }))
}
