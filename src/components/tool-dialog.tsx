import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

export function ToolDialog({
  title,
  children,
  close,
  done,
  locked = false,
  className = '',
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  done: string;
  locked?: boolean;
  className?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Close before unmounting to return focus to the launcher.
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={'tools-dialog ' + className}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) close();
      }}
      onClick={(event) => {
        if (!locked && event.target === event.currentTarget) close();
      }}
    >
      <div>
        <div className='rail-title'>
          <h2 id={id}>{title}</h2>
          <button type='button' disabled={locked} onClick={close}>
            {done}
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
