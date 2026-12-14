// Extrait du dépôt privé yumaneo-frontend : src/features/missions/schemas/mission.ts

import { z } from 'zod'

import { REQUIRED_MESSAGE } from '@/features/establishment/schemas/establishment'
import { INSTRUCTIONS_MAX_LENGTH, MISSION_FORM_MESSAGES, PAY_MAX_LENGTH } from '@/features/missions/constants'
import { isSameTime, startDateTimeOf } from '@/features/missions/logic/shift/shift'
import type { ContractType, MissionProfession, ReplacementReason } from '@/types/apiContract'

// Valeurs du formulaire de publication d'une mission : la date et les heures sont les Date des sélecteurs natifs.
export type MissionFormValues = {
  profession: MissionProfession | null
  groupId: string | null
  contractType: ContractType
  date: Date | null
  start: Date | null
  end: Date | null
  reason: ReplacementReason | null
  instructions: string
  isUrgent: boolean
  isDiplomaRequired: boolean
  pay: string
}

// Valeurs validées, prêtes pour la RPC publish_mission.
export type MissionValues = {
  profession: MissionProfession
  groupId: string
  contractType: ContractType
  date: Date
  start: Date
  end: Date
  reason: ReplacementReason
  instructions: string
  isUrgent: boolean
  isDiplomaRequired: boolean
  pay: string
}

type ShiftErrors = { start?: string; end?: string }

// Début dans le futur et fin différente du début, lisibles avant que le reste du formulaire soit rempli.
export function shiftErrorsFor(
  { date, start, end }: Pick<MissionFormValues, 'date' | 'start' | 'end'>,
  now: Date,
): ShiftErrors {
  const shiftErrors: ShiftErrors = {}
  if (date && start && startDateTimeOf(date, start).getTime() <= now.getTime()) {
    shiftErrors.start = MISSION_FORM_MESSAGES.pastStart
  }
  if (start && end && isSameTime(start, end)) shiftErrors.end = MISSION_FORM_MESSAGES.sameTimes
  return shiftErrors
}

// Choix vide (null) refusé avec « Champ obligatoire. », la valeur validée n'est plus nullable.
function required<Value>() {
  return z.custom<Value | null>().transform((value, context): Value => {
    if (value === null) {
      context.addIssue({ code: 'custom', message: REQUIRED_MESSAGE })
      return z.NEVER
    }
    return value
  })
}

// Mêmes règles que publish_mission, le serveur reste juge.
export function missionSchema(now: Date) {
  return z
    .object({
      profession: required<MissionProfession>(),
      groupId: required<string>(),
      contractType: z.custom<ContractType>(),
      date: required<Date>(),
      start: required<Date>(),
      end: required<Date>(),
      reason: required<ReplacementReason>(),
      instructions: z.string().max(INSTRUCTIONS_MAX_LENGTH, MISSION_FORM_MESSAGES.tooLong(INSTRUCTIONS_MAX_LENGTH)),
      isUrgent: z.boolean(),
      isDiplomaRequired: z.boolean(),
      pay: z.string().max(PAY_MAX_LENGTH, MISSION_FORM_MESSAGES.tooLong(PAY_MAX_LENGTH)),
    })
    .superRefine((values, context) => {
      for (const [field, message] of Object.entries(shiftErrorsFor(values, now))) {
        context.addIssue({ code: 'custom', path: [field], message })
      }
    }) satisfies z.ZodType<MissionValues, MissionFormValues>
}
