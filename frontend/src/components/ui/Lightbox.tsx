import { useEffect, useCallback } from "react";

export function Lightbox({ src, onClose, onPrev, onNext, hasPrev, hasNext }: {
  src: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}) {
  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    if (e.key === "ArrowLeft" && onPrev && hasPrev) onPrev();
    if (e.key === "ArrowRight" && onNext && hasNext) onNext();
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  useEffect(() => {
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [handleKey]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90" onClick={onClose}>
      {hasPrev && onPrev && (
        <button onClick={(e) => { e.stopPropagation(); onPrev(); }}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-3 text-neutral-400 hover:text-white transition-colors text-2xl">
          ‹
        </button>
      )}
      <img src={src} className="max-h-[90vh] max-w-[90vw] object-contain select-none" onClick={(e) => e.stopPropagation()} />
      {hasNext && onNext && (
        <button onClick={(e) => { e.stopPropagation(); onNext(); }}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-3 text-neutral-400 hover:text-white transition-colors text-2xl">
          ›
        </button>
      )}
      <button onClick={onClose}
        className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors text-sm tracking-wider">
        CLOSE
      </button>
    </div>
  );
}
