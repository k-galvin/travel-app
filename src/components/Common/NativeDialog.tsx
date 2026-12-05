import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  overline?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: number;
}

export const NativeDialog: React.FC<NativeDialogProps> = ({
  open,
  onClose,
  overline,
  title,
  subtitle,
  children,
  maxWidth,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without native closedby support (e.g. Safari)
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    const handleClick = (event: MouseEvent) => {
      if (supportsClosedBy) return;
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        dialog.close();
      }
    };
    dialog.addEventListener('click', handleClick);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleClick);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="archival-native-dialog"
      aria-labelledby={titleId}
      style={maxWidth ? { width: `min(92vw, ${maxWidth}px)` } : undefined}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="native-dialog-body">
        <button
          type="button"
          className="close-modal-btn"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        {overline && <span className="archival-overline text-accent">{overline}</span>}
        <h2 id={titleId} className="modal-title">
          {title}
        </h2>
        {subtitle && <p className="modal-subtitle">{subtitle}</p>}

        {open ? children : null}
      </div>
    </dialog>
  );
};
