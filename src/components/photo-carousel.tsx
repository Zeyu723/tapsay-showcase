"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/locale";
import type { Localized } from "@/lib/merchants/types";

type Photo = { src: string; alt: Localized };

const INTERVAL_MS = 3500;

/** Cross-fading photo rotation. Pauses for reduced-motion users and hidden tabs. */
export function PhotoCarousel({ photos, className = "" }: { photos: Photo[]; className?: string }) {
  const { pick, t } = useLocale();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (photos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % photos.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [photos.length]);

  if (photos.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/40 bg-white/10 text-center text-xs text-white/80 ${className}`}
      >
        <span className="text-3xl" aria-hidden>
          📷
        </span>
        <span className="mt-1 px-2">{t.photosPending}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-black/20 ${className}`} aria-roledescription="carousel">
      {photos.map((photo, i) => (
        <Image
          key={photo.src}
          src={photo.src}
          alt={pick(photo.alt)}
          fill
          sizes="(max-width: 448px) 45vw, 200px"
          priority={i === 0}
          unoptimized={photo.src.endsWith(".svg")}
          className={`object-cover transition-opacity duration-700 ${i === index ? "opacity-100" : "opacity-0"}`}
          aria-hidden={i !== index}
        />
      ))}
      {photos.length > 1 && (
        <div className="absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
          {photos.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${i + 1} / ${photos.length}`}
              aria-current={i === index}
              className="flex h-6 w-4 items-center justify-center"
            >
              <span className={`h-1.5 rounded-full bg-white transition-all ${i === index ? "w-3" : "w-1.5 opacity-60"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
