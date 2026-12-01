import type { Alcohol } from "@health-tracker/shared";
import { AlcoholForm } from "@/features/LogEvents/AlcoholForm";
import Modal from "@/ui/Modal";

type AlcoholModalProps = {
  onClose: () => void;
  /** The entry to edit; leave out to log new drinks. */
  entry?: Alcohol;
};

/** The alcohol form in a modal, for new drinks or editing an entry; closes once it's saved. */
export function AlcoholModal({ onClose, entry }: AlcoholModalProps) {
  return (
    <Modal
      title={entry ? "Edit drinks" : "Log alcohol"}
      onClose={onClose}
      size="lg"
    >
      <AlcoholForm entry={entry} onSaved={onClose} />
    </Modal>
  );
}
