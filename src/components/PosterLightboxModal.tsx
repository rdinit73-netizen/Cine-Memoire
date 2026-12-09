import React, { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, Film } from 'lucide-react';

export interface PosterPreviewItem {
  url: string;
  title: string;
  subtitle?: string;
}

interface PosterLightboxModalProps {
  poster: PosterPreviewItem | null;
  onClose: () => void;
}

export const PosterLightboxModal: React.FC<PosterLightboxModalProps> = ({
  poster,
  onClose,
}) => {
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    setIsZoomed(false);
  }, [poster?.url]);

  useEffect(() => {
    if (!poster) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [poster, onClose]);

  if (!poster) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/92 backdrop-blur-md p-3 sm:p-6 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Locandina ingrandita di ${poster.title}`}
    >
      {/* Top Toolbar */}
      <div
        className="w-full max-w-3xl flex items-center justify-between gap-3 pb-3 text-white shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-extrabold truncate">{poster.title}</h3>
          {poster.subtitle && (
            <p className="text-xs text-neutral-400 truncate">{poster.subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsZoomed((z) => !z)}
            className="flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
            title={isZoomed ? 'Riduci' : 'Ingrandisci'}
          >
            {isZoomed ? (
              <>
                <ZoomOut className="h-4 w-4" />
                <span className="hidden sm:inline">Adatta</span>
              </>
            ) : (
              <>
                <ZoomIn className="h-4 w-4" />
                <span className="hidden sm:inline">Zoom</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
            aria-label="Chiudi locandina"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Poster Frame */}
      <div
        className={`relative flex items-center justify-center w-full max-w-3xl flex-1 min-h-0 ${
          isZoomed ? 'overflow-auto' : 'overflow-hidden'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {poster.url?.trim() ? (
          <img
            src={poster.url.trim()}
            alt={`Locandina di ${poster.title}`}
            referrerPolicy="no-referrer"
            onClick={() => setIsZoomed((z) => !z)}
            className={`rounded-2xl shadow-2xl ring-1 ring-white/15 transition-all duration-200 cursor-pointer ${
              isZoomed
                ? 'max-w-none w-[140%] sm:w-[115%] h-auto'
                : 'max-h-[82vh] max-w-full w-auto object-contain'
            }`}
          />
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl bg-neutral-900 p-12 text-neutral-400">
            <Film className="h-14 w-14 text-amber-500 mb-3" />
            <span className="text-sm font-bold text-white">{poster.title}</span>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-[11px] text-neutral-400 shrink-0">
        Tocca la locandina per lo zoom · Tocca lo sfondo per chiudere
      </p>
    </div>
  );
};
