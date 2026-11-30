import type { CheckIn } from "@health-tracker/shared";
import { CheckInForm } from "@/features/CheckIns/CheckInForm";
import Modal from "@/ui/Modal";
import { formatDate } from "@/utils/utils";

type CheckInModalProps = {
  onClose: () => void;
  /** The check-in to edit; leave out to create today's check-in. */
  checkIn?: CheckIn;
};

/** The check-in form in a modal, for a new check-in or editing one; closes once it's saved. */
export function CheckInModal({ onClose, checkIn }: CheckInModalProps) {
  return (
    <Modal
      title={
        checkIn
          ? `Edit check-in · ${formatDate(checkIn.date)}`
          : "Morning check-in"
      }
      onClose={onClose}
    >
      <CheckInForm checkIn={checkIn} onSaved={onClose} />
    </Modal>
  );
}
