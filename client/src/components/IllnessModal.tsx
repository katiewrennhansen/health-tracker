import type { Illness } from "@health-tracker/shared";
import { IllnessForm } from "@/features/LogEvents/IllnessForm";
import Modal from "@/ui/Modal";

type IllnessModalProps = {
  onClose: () => void;
  /** The illness to edit; leave out to log a new one. */
  illness?: Illness;
};

/** The illness form in a modal, for a new illness or editing one; closes once it's saved. */
export function IllnessModal({ onClose, illness }: IllnessModalProps) {
  return (
    <Modal
      title={illness ? "Edit illness" : "Log illness"}
      onClose={onClose}
      size="lg"
    >
      <IllnessForm illness={illness} onSaved={onClose} />
    </Modal>
  );
}
