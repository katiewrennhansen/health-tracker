import { useUser as useClerkUser } from "@clerk/react";
import { Spinner } from "@heroui/react";
import { useState } from "react";
import { CheckInModal } from "@/components/CheckInModal";
import { CheckInBanner } from "@/features/Today/CheckInBanner";
import { DaySummaryCard } from "@/features/Today/DaySummaryCard";
import { FactorsCard } from "@/features/Today/FactorsCard";
import { IllnessBanner } from "@/components/IllnessBanner";
import { InjuryBanner } from "@/components/InjuryBanner";
import { MonthSummaryCard } from "@/features/Today/MonthSummaryCard";
import { ReadinessCard } from "@/features/Today/ReadinessCard";
import { TrainingLoadChart } from "@/features/Today/TrainingLoadChart";
import { useAdvice } from "@/queries/useAdvice";
import { useIllnesses } from "@/queries/useIllnesses";
import { useInjuries } from "@/queries/useInjuries";
import { today } from "@/utils/utils";
import { PageHeader } from "@/components/PageHeader";
import { CheckInSuccessBanner } from "@/components/CheckInSucessBanner";
import { useCheckIns } from "@/queries/useCheckIns";
import { Alert } from "@/ui";

/** Just today: the server returns only injuries and illnesses still going on it. */
const dateFilters = { startDate: today(), endDate: today() };

export function Today() {
  // The name lives in Clerk.
  const { user } = useClerkUser();
  const { data: advice, isPending, error } = useAdvice();
  const checkInsQuery = useCheckIns(dateFilters);
  const injuriesQuery = useInjuries(dateFilters);
  const illnessesQuery = useIllnesses(dateFilters);
  const { todayCheckIn } = checkInsQuery;
  const { data: activeInjuries = [] } = injuriesQuery;
  const { data: activeIllnesses = [] } = illnessesQuery;
  // Lists that couldn't load at all. Their banners would otherwise just be missing: no illness or
  // injury warning, or "Start check-in" when it's already done.
  const checkInsFailed =
    Boolean(checkInsQuery.error) && checkInsQuery.data === undefined;
  const bannersFailed =
    checkInsFailed ||
    [injuriesQuery, illnessesQuery].some(
      (query) => query.error && query.data === undefined,
    );

  const [checkInModalOpen, setCheckInModalOpen] = useState(false);

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        displayDate
        title={user?.firstName ? `Hi ${user.firstName}!` : "Hi!"}
      />
      {bannersFailed && (
        <Alert
          status="danger"
          title="Some of today's information couldn't load"
          description="Your check-in, illness or injury status may be missing. Refresh the page to try again."
        />
      )}
      {!checkInsFailed &&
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

      {isPending && <Spinner />}
      {error && <p className="text-danger">Unable to load today's advice.</p>}
      {advice && (
        <>
          <div className="grid items-stretch gap-4 lg:grid-cols-[3fr_2fr]">
            <ReadinessCard assessment={advice} />
            <FactorsCard factors={advice.factors} />
          </div>
          <div className="grid items-stretch gap-4 lg:grid-cols-2">
            <DaySummaryCard />
            <MonthSummaryCard />
          </div>
          <TrainingLoadChart trainingLoad={advice.trainingLoad} />
        </>
      )}

      {checkInModalOpen && (
        <CheckInModal onClose={() => setCheckInModalOpen(false)} />
      )}
    </section>
  );
}
