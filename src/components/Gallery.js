import React, { useState, useMemo } from "react";
import photos from "../data/gallery.json";
import Lightbox from "./Lightbox";

// Photos that should appear FIRST everywhere — in the preview grid and as
// the first slides in the lightbox. The order here is preserved verbatim.
const PINNED_SLUGS = [
  "img-20220214-195057483",
  "dscf0813",
];

// Additional photos to include in the preview grid (after the pinned ones).
// The lightbox still cycles through the entire archive in its full order.
const EXTRA_FEATURED_SLUGS = [
  "45133331-1957",
  "45155879-2013",
];

const FEATURED_SLUGS = [...PINNED_SLUGS, ...EXTRA_FEATURED_SLUGS];

const THUMB_DISPLAY_WIDTH = 320;

function thumbHeight(photo) {
  return Math.round((THUMB_DISPLAY_WIDTH * photo.height) / photo.width);
}

function Gallery() {
  const [openIndex, setOpenIndex] = useState(-1);

  // Reorder photos so PINNED_SLUGS come first (in their declared order),
  // then everything else keeps its existing chronological order.
  const orderedPhotos = useMemo(() => {
    const pinnedSet = new Set(PINNED_SLUGS);
    const pinned = PINNED_SLUGS
      .map((slug) => photos.find((p) => p.slug === slug))
      .filter(Boolean);
    const rest = photos.filter((p) => !pinnedSet.has(p.slug));
    return [...pinned, ...rest];
  }, []);

  const featured = useMemo(() => {
    return FEATURED_SLUGS
      .map((slug) => {
        const photo = orderedPhotos.find((p) => p.slug === slug);
        if (!photo) return null;
        const fullIndex = orderedPhotos.indexOf(photo);
        return { photo, fullIndex };
      })
      .filter(Boolean);
  }, [orderedPhotos]);

  const total = orderedPhotos.length;
  const remaining = total - featured.length;

  return (
    <section className="section section--paper2" id="gallery">
      <div className="container">
        <p className="eyebrow">Gallery</p>
        <h2>Moments from the Lodge.</h2>
        <p className="lede" style={{ maxWidth: "56ch" }}>
          A handful of highlights from our archive of {total} photographs.
          Open any image to browse the full collection — swipe or use the
          arrows to navigate.
        </p>

        <ul className="gallery-grid">
          {featured.map(({ photo, fullIndex }, i) => (
            <li key={photo.slug}>
              <button
                className="gallery-grid__item"
                type="button"
                onClick={() => setOpenIndex(fullIndex)}
                aria-label={`Open photo, browse all ${total}`}
              >
                <picture>
                  <source type="image/webp" srcSet={photo.thumb.webp} />
                  <img
                    src={photo.thumb.jpg}
                    alt=""
                    width={THUMB_DISPLAY_WIDTH}
                    height={thumbHeight(photo)}
                    loading="lazy"
                    decoding="async"
                    style={{
                      background: `url(${photo.lqip}) center/cover no-repeat`,
                    }}
                  />
                </picture>
              </button>
            </li>
          ))}
        </ul>

        <div className="gallery-more">
          <button
            type="button"
            className="gallery-more__btn"
            onClick={() => setOpenIndex(0)}
          >
            View all {total} photos
            <span aria-hidden="true">→</span>
          </button>
          <span className="gallery-more__note">
            {remaining} more in the archive
          </span>
        </div>
      </div>

      {openIndex >= 0 && (
        <Lightbox
          photos={orderedPhotos}
          index={openIndex}
          onClose={() => setOpenIndex(-1)}
          onIndex={setOpenIndex}
        />
      )}
    </section>
  );
}

export default Gallery;
