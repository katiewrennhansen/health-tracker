import { isOngoingOn } from "@health-tracker/shared";
import { Chip, Spinner } from "@heroui/react";
import { useState } from "react";
import { format } from "date-fns";
import { useUser } from "@/queries/useUser";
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
import { useTodayCheckIn } from "@/queries/useTodayCheckIn";
import { today } from "@/utils/utils";

export function Today() {
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const { data: user } = useUser();
  const { data: advice, isPending, error } = useAdvice();
  const { checkedInToday } = useTodayCheckIn();
  const { data: injuries = [] } = useInjuries();
  const { data: illnesses = [] } = useIllnesses();
  // Still going today: the same rule the advice uses (an end date of today means it's over).
  const activeInjuries = injuries.filter((i) => isOngoingOn(i, today()));
  const activeIllnesses = illnesses.filter((i) => isOngoingOn(i, today()));

  return (
    <section className="flex flex-col gap-4">
      <Chip>{format(new Date(), "EEEE, MMMM do")}</Chip>
      <h1 className="text-xl font-semibold">Hi {user?.name}!</h1>
      {!checkedInToday && (
        <CheckInBanner onStartCheckIn={() => setCheckInModalOpen(true)} />
      )}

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
            <DaySummaryCard readiness={advice.readiness} />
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
