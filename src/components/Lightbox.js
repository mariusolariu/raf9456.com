import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";

const SWIPE_COMMIT_PX = 50;
const SWIPE_COMMIT_VELOCITY = 0.3;
const NEIGHBOR_PRELOAD_WIDTH_INDEX = 1;

function buildSrcSet(urls, widths) {
  return urls.map((url, i) => `${url} ${widths[i]}w`).join(", ");
}

function Lightbox({ photos, index, onClose, onIndex }) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const pointerStartRef = useRef(null);
  const overlayRef = useRef(null);
  const reducedMotionRef = useRef(false);

  const total = photos.length;
  const current = photos[index];
  const prevIdx = (index - 1 + total) % total;
  const nextIdx = (index + 1) % total;
  const prevPhoto = photos[prevIdx];
  const nextPhoto = photos[nextIdx];

  const goPrev = useCallback(() => {
    onIndex((index - 1 + total) % total);
  }, [index, total, onIndex]);

  const goNext = useCallback(() => {
    onIndex((index + 1) % total);
  }, [index, total, onIndex]);

  useEffect(() => {
    reducedMotionRef.current =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (overlayRef.current) overlayRef.current.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goPrev, goNext, onClose]);

  const onPointerDown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    if (e.target.closest && e.target.closest("button")) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* setPointerCapture can throw if pointer was released; ignore */
    }
    pointerStartRef.current = { x: e.clientX, y: e.clientY, t: Date.now(), aborted: false };
    setDragging(true);
  };

  const onPointerMove = (e) => {
    const start = pointerStartRef.current;
    if (!start || start.aborted || !dragging) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < 8 && Math.abs(dy) > Math.abs(dx) * 1.5) {
      start.aborted = true;
      setDragging(false);
      setDragX(0);
      return;
    }
    setDragX(dx);
  };

  const onPointerUp = (e) => {
    const start = pointerStartRef.current;
    if (!start) {
      setDragging(false);
      setDragX(0);
      return;
    }
    if (!start.aborted) {
      const dx = e.clientX - start.x;
      const elapsed = Math.max(1, Date.now() - start.t);
      const velocity = Math.abs(dx) / elapsed;
      if (Math.abs(dx) > SWIPE_COMMIT_PX || velocity > SWIPE_COMMIT_VELOCITY) {
        if (dx > 0) goPrev();
        else goNext();
      }
    }
    pointerStartRef.current = null;
    setDragging(false);
    setDragX(0);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const webpSrcSet = useMemo(
    () => buildSrcSet(current.sources.webp, current.widths),
    [current]
  );
  const jpgSrcSet = useMemo(
    () => buildSrcSet(current.sources.jpg, current.widths),
    [current]
  );

  const stageTransition = dragging || reducedMotionRef.current
    ? "none"
    : "transform .25s var(--ease)";

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      ref={overlayRef}
      tabIndex={-1}
      onClick={handleBackdropClick}
    >
      <button
        className="lightbox__close"
        type="button"
        aria-label="Close"
        onClick={onClose}
      >
        ×
      </button>
      <button
        className="lightbox__nav lightbox__nav--prev"
        type="button"
        aria-label="Previous photo"
        onClick={goPrev}
      >
        ‹
      </button>
      <button
        className="lightbox__nav lightbox__nav--next"
        type="button"
        aria-label="Next photo"
        onClick={goNext}
      >
        ›
      </button>

      <div
        className="lightbox__stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: stageTransition,
        }}
      >
        <picture>
          <source type="image/webp" srcSet={webpSrcSet} sizes="100vw" />
          <img
            key={current.slug}
            src={current.sources.jpg[current.sources.jpg.length - 1]}
            srcSet={jpgSrcSet}
            sizes="100vw"
            alt=""
            width={current.width}
            height={current.height}
            fetchpriority="high"
            decoding="async"
            draggable="false"
            style={{
              background: `url(${current.lqip}) center/cover no-repeat`,
            }}
          />
        </picture>
      </div>

      <div className="lightbox__counter" aria-live="polite">
        {index + 1} / {total}
      </div>

      {/* Hidden neighbor preloaders for instant prev/next */}
      <img
        src={prevPhoto.sources.jpg[NEIGHBOR_PRELOAD_WIDTH_INDEX]}
        alt=""
        aria-hidden="true"
        decoding="async"
        fetchpriority="low"
        style={{ display: "none" }}
      />
      <img
        src={nextPhoto.sources.jpg[NEIGHBOR_PRELOAD_WIDTH_INDEX]}
        alt=""
        aria-hidden="true"
        decoding="async"
        fetchpriority="low"
        style={{ display: "none" }}
      />
    </div>
  );
}

export default Lightbox;
