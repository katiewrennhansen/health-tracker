import { useUser as useClerkUser } from "@clerk/react";
import { Suspense, lazy, useState } from "react";
import { CheckInModal } from "@/components/CheckInModal";
import { CheckInBanner } from "@/features/Today/CheckInBanner";
import { DaySummaryCard } from "@/features/Today/DaySummaryCard";
import { FactorsCard } from "@/features/Today/FactorsCard";
import { IllnessBanner } from "@/components/IllnessBanner";
import { InjuryBanner } from "@/components/InjuryBanner";
import { ReadinessCard } from "@/features/Today/ReadinessCard";
import { TrainingLoadChart } from "@/features/Today/TrainingLoadChart";
import { WeekSummaryCard } from "@/features/Today/WeekSummaryCard";
import { useAdvice } from "@/queries/useAdvice";
import { useIllnesses } from "@/queries/useIllnesses";
import { useInjuries } from "@/queries/useInjuries";
import { today } from "@/utils/utils";
import { PageHeader } from "@/components/PageHeader";
import { CheckInSuccessBanner } from "@/components/CheckInSucessBanner";
import { useCheckIns } from "@/queries/useCheckIns";
import {
  CheckInBannerSkeleton,
  RollingLoadSkeleton,
  TodaySkeleton,
} from "@/ui";

/**
 * The training load trend chart, loaded on demand: it brings in Recharts (about 130 KB gzipped), so
 * keeping it out of the main bundle makes the app's first load lighter. Its skeleton shows while
 * the code downloads.
 */
const RollingLoadChart = lazy(() =>
  import("@/features/Today/RollingLoadChart").then((module) => ({
    default: module.RollingLoadChart,
  })),
);

/** Just today: the server returns only injuries and illnesses still going on it. */
const dateFilters = { startDate: today(), endDate: today() };

export function Today() {
  const { user } = useClerkUser();
  const { data: advice, isPending, error } = useAdvice();
  const {
    data: checkIns,
    todayCheckIn,
    isPending: checkInsPending,
    error: checkInsError,
  } = useCheckIns(dateFilters);
  const { data: activeInjuries = [] } = useInjuries(dateFilters);
  const { data: activeIllnesses = [] } = useIllnesses(dateFilters);

  const [checkInModalOpen, setCheckInModalOpen] = useState(false);

  const checkInsFailed = !!checkInsError && checkIns === undefined;

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        displayDate
        title={user?.firstName ? `Hi ${user.firstName}!` : "Hi!"}
      />
      {/* Until today's check-ins load, neither banner is known to be right. Announced only when the
          page skeleton below isn't already saying it's loading. */}
      {checkInsPending && <CheckInBannerSkeleton announce={!isPending} />}
      {!checkInsPending &&
        !checkInsFailed &&
        (!todayCheckIn ? (
          <CheckInBanner onStartCheckIn={() => setCheckInModalOpen(true)} />
        ) : (
          <CheckInSuccessBanner />
        ))}
      {activeIllnesses.map((illness) => (
        <IllnessBanner key={illness.id} illness={illness} />
      ))}
      {activeInjuries.map((injury) => (
        <InjuryBanner key={injury.id} injury={injury} />
      ))}
      {isPending && <TodaySkeleton />}
      {error && <p className="text-danger">Unable to load today's advice.</p>}
      {advice && (
        <>
          <div className="grid items-stretch gap-4 lg:grid-cols-[3fr_2fr]">
            <ReadinessCard assessment={advice} />
            <FactorsCard factors={advice.factors} />
          </div>
          <div className="grid items-stretch gap-4 lg:grid-cols-2">
            <DaySummaryCard />
            <WeekSummaryCard />
          </div>
          <TrainingLoadChart trainingLoad={advice.trainingLoad} />
          <Suspense fallback={<RollingLoadSkeleton />}>
            <RollingLoadChart />
          </Suspense>
        </>
      )}
      {checkInModalOpen && (
        <CheckInModal onClose={() => setCheckInModalOpen(false)} />
      )}
    </section>
  );
}
