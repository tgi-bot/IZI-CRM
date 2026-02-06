import { useMutation } from '@apollo/client/react';
import {
  DeleteScheduleDocument,
  RestoreScheduleDocument,
  type ScheduleFieldsFragment,
} from '@graphql/generated/graphql';
import { useArchive } from '@/src/hooks';

export function useScheduleArchive() {
  const [deleteSchedule] = useMutation(DeleteScheduleDocument, {
    refetchQueries: ['GetSchedules'],
    awaitRefetchQueries: true,
  });

  const [restoreSchedule] = useMutation(RestoreScheduleDocument, {
    refetchQueries: ['GetSchedules'],
    awaitRefetchQueries: true,
  });

  const archive = useArchive<ScheduleFieldsFragment>({
    archive: (schedule) => deleteSchedule({ variables: { id: schedule.id } }),
    restore: (schedule) => restoreSchedule({ variables: { id: schedule.id } }),
  });

  const toggleArchive = (schedule: ScheduleFieldsFragment) => {
    const isDeleted = schedule.deletedAt !== null && schedule.deletedAt !== undefined;

    return isDeleted ? archive.restore(schedule) : archive.archive(schedule);
  };

  return {
    toggleArchive,
    archivingScheduleId: archive.loadingItemId,
  };
}
