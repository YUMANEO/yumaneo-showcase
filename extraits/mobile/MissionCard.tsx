// Extrait du dépôt privé yumaneo-frontend : src/features/missionSearch/components/MissionCard.tsx

import { Pressable, Text, View } from 'react-native'

import Badge from '@/components/ui/Badge'
import CalendarIcon from '@/components/ui/icons/CalendarIcon'
import type { MissionCardItem } from '@/features/missionSearch/logic/card/card'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'

type Props = {
  mission: MissionCardItem
  onPress: (missionId: string) => void
}

const CALENDAR_ICON_SIZE = 16
const CALENDAR_ICON_STROKE = 2

// Carte d'une mission dans la liste de l'accueil.
export default function MissionCard({ mission, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={mission.accessibilityLabel}
      onPress={() => onPress(mission.id)}
      className="gap-2.5 rounded-card bg-surface px-4 py-3.5 active:bg-background"
      style={{ boxShadow: shadows.card }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Badge
          label={mission.headline}
          tone={mission.isUrgent ? 'urgent' : 'contract'}
          shape="square"
        />
        {mission.applicationBadge ? (
          <Badge label={mission.applicationBadge.label} tone={mission.applicationBadge.tone} />
        ) : null}
        {mission.distance ? (
          <Text className="font-semibold text-xs text-textMuted">{mission.distance}</Text>
        ) : null}
      </View>
      <View className="gap-0.5">
        <Text className="font-bold text-lg text-text">{mission.profession}</Text>
        <Text className="font-regular text-sm text-textMuted">{mission.place}</Text>
      </View>
      <View className="flex-row items-center gap-2">
        <CalendarIcon
          size={CALENDAR_ICON_SIZE}
          color={colors.neutral}
          strokeWidth={CALENDAR_ICON_STROKE}
        />
        <Text className="font-semibold text-sm text-text">{mission.when}</Text>
      </View>
      {mission.tags.length > 0 ? (
        <View className="flex-row flex-wrap gap-1.5">
          {mission.tags.map((tag) => (
            <Badge key={tag} label={tag} tone="neutral" shape="square" weight="semibold" />
          ))}
        </View>
      ) : null}
    </Pressable>
  )
}
