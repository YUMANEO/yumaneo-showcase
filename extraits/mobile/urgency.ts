// Extrait du dépôt privé yumaneo-frontend : src/features/missions/logic/urgency/urgency.ts

import { startDateTimeOf } from '@/features/missions/logic/shift/shift'

export type UrgentSwitch = { isUrgent: boolean; isLocked: boolean }

const URGENT_WINDOW_MS = 24 * 3_600_000

// Strictement sous 24 h, comme publish_mission : 23 h 59 urgente, 24 h pile non.
export function startsWithin24h(date: Date, start: Date, now: Date): boolean {
  return startDateTimeOf(date, start).getTime() - now.getTime() < URGENT_WINDOW_MS
}

// Sous 24 h : activé et bloqué. Au-delà, il se désactive s'il était bloqué, sinon le choix est gardé.
export function urgentSwitchFor(
  date: Date | null,
  start: Date | null,
  now: Date,
  previous: UrgentSwitch,
): UrgentSwitch {
  if (date !== null && start !== null && startsWithin24h(date, start, now)) return { isUrgent: true, isLocked: true }
  return { isUrgent: previous.isLocked ? false : previous.isUrgent, isLocked: false }
}
