import { Spinner } from "@heroui/react";
import { useState } from "react";
import { format } from "date-fns";
import { CheckInModal } from "@/components/CheckInModal";
import { CheckInReminder } from "@/features/Today/CheckInReminder";
import { FactorsCard } from "@/features/Today/FactorsCard";
import { ReadinessCard } from "@/features/Today/ReadinessCard";
import { TrainingLoadChart } from "@/features/Today/TrainingLoadChart";
import { useAdvice } from "@/queries/useAdvice";
import { useTodayCheckIn } from "@/queries/useTodayCheckIn";

export function Today() {
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const { data: advice, isPending, error } = useAdvice();
  const { checkedInToday } = useTodayCheckIn();

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">
        {format(new Date(), "EEEE, MMMM do")}
      </h1>

      {!checkedInToday && (
        <CheckInReminder onStartCheckIn={() => setCheckInModalOpen(true)} />
      )}

      {isPending && <Spinner />}
      {error && <p className="text-danger">Unable to load today's advice.</p>}
      {advice && (
        <>
          {/* Side by side on desktop, stacked on smaller screens. */}
          <div className="grid items-stretch gap-4 lg:grid-cols-[3fr_2fr]">
            <ReadinessCard assessment={advice} />
            <FactorsCard factors={advice.factors} />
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
