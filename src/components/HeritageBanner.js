import React from "react";

function HeritageBanner() {
  return (
    <section
      className="heritage-banner"
      aria-label="A Supermarine Spitfire in flight over the English Midlands"
    >
      <img
        src="/images/spitfire.jpg"
        alt="A Supermarine Spitfire (TD314, code P-FX) photographed in level flight above the patchwork fields of the English Midlands."
        loading="lazy"
      />
      <div className="heritage-banner__overlay">
        <div className="container heritage-banner__inner">
          <p className="heritage-banner__motto">— Per Ardua ad Astra —</p>
          <p className="heritage-banner__quote">
            Eighty-four years on, the same skies, the same silhouette.
          </p>
          <p className="heritage-banner__caption">
            Spitfire TD314 · P-FX over the Warwickshire countryside
          </p>
        </div>
      </div>
    </section>
  );
}

export default HeritageBanner;
