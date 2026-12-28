import { useLayoutEffect, useRef } from 'react';

export function Dialog({ labelledBy, onClose, children, className }) {
  const ref = useRef(null);
  // Close while still mounted so the browser restores focus to the opener.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={labelledBy}
      onCancel={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div>{children}</div>
    </dialog>
  );
}
