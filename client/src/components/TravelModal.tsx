import type { Travel } from "@health-tracker/shared";
import { TravelForm } from "@/features/LogEvents/TravelForm";
import Modal from "@/ui/Modal";

type TravelModalProps = {
  onClose: () => void;
  /** The trip to edit; leave out to log a new one. */
  trip?: Travel;
};

/** The travel form in a modal, for a new trip or editing one; closes once it's saved. */
export function TravelModal({ onClose, trip }: TravelModalProps) {
  return (
    <Modal title={trip ? "Edit trip" : "Log trip"} onClose={onClose} size="lg">
      <TravelForm trip={trip} onSaved={onClose} />
    </Modal>
  );
}
