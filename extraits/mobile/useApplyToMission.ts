// Extrait du dépôt privé yumaneo-frontend : src/features/missionSearch/hooks/useApplyToMission.ts

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'

import { APPLICATIONS_QUERY_KEY } from '@/features/applications/hooks/useMyApplications'
import { applyToMission } from '@/features/missionSearch/api/application'
import { MISSIONS_QUERY_KEY } from '@/features/missionSearch/hooks/useDefaultFilters'
import type { ApiError, ApplyToMissionResponse } from '@/types/apiContract'

export const SENT_APPLICATION_QUERY_KEY = 'sentApplication'

// La réponse est gardée en cache pour l'écran de confirmation, sans passer par l'URL. Le rafraîchissement des listes
// n'est pas attendu : la confirmation s'ouvre tout de suite.
export function useApplyToMission() {
  const queryClient = useQueryClient()
  const inFlightRef = useRef(false)

  const mutation = useMutation<ApplyToMissionResponse, ApiError, string>({
    mutationFn: applyToMission,
    onSuccess: (response, missionId) => {
      queryClient.setQueryData([SENT_APPLICATION_QUERY_KEY, missionId], response)
      void queryClient.invalidateQueries({ queryKey: [MISSIONS_QUERY_KEY] })
      void queryClient.invalidateQueries({ queryKey: [APPLICATIONS_QUERY_KEY] })
    },
    // Ici et pas dans mutate : un écran qui a lâché l'envoi (reset, démontage) ne doit pas laisser le verrou fermé.
    onSettled: () => {
      inFlightRef.current = false
    },
  })

  // Un double appui arrive avant que le bouton ne soit désactivé : un seul envoi.
  const apply = (missionId: string, onSent: () => void) => {
    if (inFlightRef.current) return
    inFlightRef.current = true
    mutation.mutate(missionId, { onSuccess: onSent })
  }

  return { ...mutation, apply }
}
