"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, LoaderCircle, X } from "lucide-react";

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loading = false,
  destructive = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !loading) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="confirm-modal__overlay" />
        <Dialog.Content
          className="confirm-modal"
          onEscapeKeyDown={(event) => {
            if (loading) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (loading) event.preventDefault();
          }}
        >
          <Dialog.Close
            className="confirm-modal__close"
            aria-label="Close"
            disabled={loading}
          >
            <X />
          </Dialog.Close>
          <div className={`confirm-modal__icon${destructive ? " confirm-modal__icon--destructive" : ""}`}>
            <AlertTriangle />
          </div>
          <Dialog.Title className="confirm-modal__title">
            {title}
          </Dialog.Title>
          <Dialog.Description className="confirm-modal__description">
            {description}
          </Dialog.Description>
          <div className="confirm-modal__actions">
            <button type="button" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={destructive ? "confirm-modal__confirm--destructive" : ""}
              onClick={() => void onConfirm()}
              disabled={loading}
            >
              {loading ? <LoaderCircle className="confirm-modal__loading" /> : null}
              {loading ? "Please wait..." : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
