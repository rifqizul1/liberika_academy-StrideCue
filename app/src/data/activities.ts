import type { ActivityId } from './types'

// firmwareCode = tombol angka label di firmware anklet (docs/recording_protocol.md).
// null = belum punya kode di firmware; perlu ditambahkan sebelum dipakai merekam.
export interface Activity {
  id: ActivityId
  name: string
  firmwareCode: number | null
}

export const ACTIVITIES: Activity[] = [
  { id: 'standing', name: 'Standing', firmwareCode: 1 },
  { id: 'walking', name: 'Walking Straight', firmwareCode: 2 },
  { id: 'turning', name: 'Turning', firmwareCode: 3 },
  { id: 'doorway', name: 'Doorway', firmwareCode: 4 },
  { id: 'freezing', name: 'Freezing', firmwareCode: 9 }, // fog_observed_provisional
  { id: 'sitting', name: 'Sitting', firmwareCode: null },
  { id: 'other', name: 'Other', firmwareCode: 0 },
]

export function activityName(id: ActivityId): string {
  return ACTIVITIES.find((a) => a.id === id)?.name ?? 'Unlabeled'
}
