import { useActivities } from "@/queries/useActivities";
import { useAlcohol } from "@/queries/useAlcohol";
import { useCheckIns } from "@/queries/useCheckIns";
import { useIllnesses } from "@/queries/useIllnesses";
import { useInjuries } from "@/queries/useInjuries";
import { useTravel } from "@/queries/useTravel";
import type { DateRange } from "@/utils/utils";

/**
 * Everything logged in `range` (workouts, drinks, illnesses, injuries and trips), loaded in
 * parallel, plus today's check-in. Each list is `[]` until it loads.
 *
 * `isPending` is true until every list has loaded. `failed` is true when a list couldn't be loaded
 * at all (not when a refresh of one that has data fails), so a summary can say so instead of
 * looking empty. The check-in only feeds `todayCheckIn` and counts toward neither.
 */
export const useAllEntries = (range: DateRange) => {
  const activitiesQuery = useActivities(range);
  const alcoholQuery = useAlcohol(range);
  const illnessesQuery = useIllnesses(range);
  const injuriesQuery = useInjuries(range);
  const travelQuery = useTravel(range);
  const { todayCheckIn } = useCheckIns(range);

  const queries = [
    activitiesQuery,
    alcoholQuery,
    illnessesQuery,
    injuriesQuery,
    travelQuery,
  ];

  return {
    activities: activitiesQuery.data ?? [],
    alcohol: alcoholQuery.data ?? [],
    illnesses: illnessesQuery.data ?? [],
    injuries: injuriesQuery.data ?? [],
    travel: travelQuery.data ?? [],
    todayCheckIn,
    isPending: queries.some((query) => query.isPending),
    failed: queries.some((query) => query.error && query.data === undefined),
  };
};
