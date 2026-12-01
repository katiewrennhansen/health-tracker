import { Alert } from "@/ui/Alert";

export function CheckInSuccessBanner() {
  return (
    <Alert
      status="success"
      title="Check-in completed for today!"
      description="Come back tomorrow to check in again."
    />
  );
}
