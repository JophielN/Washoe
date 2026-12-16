"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";

type BeforeAfterProps = {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** Default 4/5 (HP) → 5/4. Foto Instagram persegi pakai "aspect-square". */
  aspectClass?: string;
  priority?: boolean;
  sizes?: string;
};

export function BeforeAfter({
  beforeSrc,
  afterSrc,
  beforeLabel = "Sebelum",
  afterLabel = "Sesudah",
  aspectClass = "aspect-[4/5] sm:aspect-[5/4]",
  priority = false,
  sizes = "(max-width: 768px) 100vw, 640px",
}: BeforeAfterProps) {
  const rangeId = useId();
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [pos, setPos] = useState(58);

  function setFromClientX(clientX: number) {
    const el = frame.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(92, Math.max(8, next)));
  }

  useEffect(() => {
    function onMove(event: PointerEvent) {
      if (!dragging.current) return;
      setFromClientX(event.clientX);
    }
    function onUp() {
      dragging.current = false;
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div
      ref={frame}
      className={`relative w-full cursor-ew-resize touch-none overflow-hidden bg-[#1c1917] select-none [&_img]:pointer-events-none ${aspectClass}`}
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        dragging.current = true;
        setFromClientX(event.clientX);
      }}
    >
      <Image
        src={afterSrc}
        alt="Sepatu sesudah dicuci Washoe"
        fill
        draggable={false}
        className="pointer-events-none object-cover"
        sizes={sizes}
        priority={priority}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <Image
          src={beforeSrc}
          alt="Sepatu sebelum dicuci"
          fill
          draggable={false}
          className="pointer-events-none object-cover"
          sizes={sizes}
        />
      </div>
      <div
        className="pointer-events-none absolute inset-y-0"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute inset-y-0 -translate-x-1/2 border-l-2 border-white" />
        <div className="absolute top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xs font-bold tracking-widest text-washoe-primary shadow-lg">
          GESER
        </div>
      </div>
      <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold tracking-wide text-white">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute top-4 right-4 rounded-full bg-white/92 px-3 py-1 text-[11px] font-semibold tracking-wide text-washoe-primary">
        {afterLabel}
      </span>
      <label className="sr-only" htmlFor={rangeId}>
        Geser untuk membandingkan sebelum dan sesudah
      </label>
      <input
        id={rangeId}
        type="range"
        min={8}
        max={92}
        value={Math.round(pos)}
        onChange={(event) => setPos(Number(event.target.value))}
        className="sr-only"
      />
    </div>
  );
}
