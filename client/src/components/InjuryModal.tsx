import type { Injury } from "@health-tracker/shared";
import { InjuryForm } from "@/features/LogEvents/InjuryForm";
import Modal from "@/ui/Modal";

type InjuryModalProps = {
  onClose: () => void;
  /** The injury to edit; leave out to log a new one. */
  injury?: Injury;
};

/** The injury form in a modal, for a new injury or editing one; closes once it's saved. */
export function InjuryModal({ onClose, injury }: InjuryModalProps) {
  return (
    <Modal
      title={injury ? "Edit injury" : "Log injury"}
      onClose={onClose}
      size="lg"
    >
      <InjuryForm injury={injury} onSaved={onClose} />
    </Modal>
  );
}
