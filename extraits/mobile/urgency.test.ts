// Extrait du dépôt privé yumaneo-frontend : src/features/missions/logic/urgency/urgency.test.ts

import { startsWithin24h, urgentSwitchFor } from '@/features/missions/logic/urgency/urgency'
import type { UrgentSwitch } from '@/features/missions/logic/urgency/urgency'

// Jeudi 10 décembre 2026, 12:00 : hors changement d'heure, 24 h = 1 jour civil.
const now = new Date(2026, 11, 10, 12, 0)
const tomorrow = new Date(2026, 11, 11)
const in23h59 = new Date(2026, 11, 11, 11, 59)
const in24hExactly = new Date(2026, 11, 11, 12, 0)
const in24h01 = new Date(2026, 11, 11, 12, 1)

const freeAndOff: UrgentSwitch = { isUrgent: false, isLocked: false }
const freeAndOn: UrgentSwitch = { isUrgent: true, isLocked: false }
const lockedOn: UrgentSwitch = { isUrgent: true, isLocked: true }

describe('startsWithin24h, urgence strictement sous 24 h', () => {
  test('début dans 23 h 59 : urgente', () => {
    const startIn23h59 = in23h59

    expect(startsWithin24h(tomorrow, startIn23h59, now)).toBe(true)
  })

  test('début dans 24 h pile : pas urgente', () => {
    const startIn24h = in24hExactly

    expect(startsWithin24h(tomorrow, startIn24h, now)).toBe(false)
  })

  test('début dans 24 h 01 : pas urgente', () => {
    const startIn24h01 = in24h01

    expect(startsWithin24h(tomorrow, startIn24h01, now)).toBe(false)
  })

  test('l’heure est lue sur le jour choisi, pas sur le jour porté par le sélecteur d’heure', () => {
    const startPickedNextWeek = new Date(2026, 11, 17, 11, 59)

    expect(startsWithin24h(tomorrow, startPickedNextWeek, now)).toBe(true)
  })
})

describe('urgentSwitchFor, interrupteur « Mission urgente »', () => {
  test('début à plus de 24 h : libre, désactivé par défaut', () => {
    const previousSwitch = freeAndOff

    expect(urgentSwitchFor(tomorrow, in24h01, now, previousSwitch)).toEqual(freeAndOff)
  })

  test('début à plus de 24 h : le choix « urgente » de l’utilisateur est gardé', () => {
    const switchTurnedOnByUser = freeAndOn

    expect(urgentSwitchFor(tomorrow, in24h01, now, switchTurnedOnByUser)).toEqual(freeAndOn)
  })

  test('début dans 23 h 59 : activé et bloqué', () => {
    const previousSwitch = freeAndOff

    expect(urgentSwitchFor(tomorrow, in23h59, now, previousSwitch)).toEqual(lockedOn)
  })

  test.each<[string, Date]>([
    ['24 h pile', in24hExactly],
    ['24 h 01', in24h01],
  ])('début qui repasse à %s : l’interrupteur se désactive tout seul', (_delay, laterStart) => {
    const switchLockedBefore = lockedOn

    expect(urgentSwitchFor(tomorrow, laterStart, now, switchLockedBefore)).toEqual(freeAndOff)
  })

  test.each<[string, Date | null, Date | null]>([
    ['sans date', null, in23h59],
    ['sans heure de début', tomorrow, null],
  ])('%s : libre, le choix est gardé', (_missing, pickedDate, pickedStart) => {
    const switchTurnedOnByUser = freeAndOn

    expect(urgentSwitchFor(pickedDate, pickedStart, now, switchTurnedOnByUser)).toEqual(freeAndOn)
  })
})
