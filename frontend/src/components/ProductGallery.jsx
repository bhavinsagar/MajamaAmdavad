import { useState } from "react";
import { getYouTubeEmbedUrl } from "../utils/videoHelpers.js";

export default function ProductGallery({ images = [], videoUrl = "", name }) {
  const slides = [
    ...(videoUrl ? [{ type: "video", src: videoUrl }] : []),
    ...images.map((src) => ({ type: "image", src })),
  ];
  const [active, setActive] = useState(0);
  if (!slides.length) return null;

  const current = slides[active] || slides[0];
  const ytEmbed =
    current.type === "video"
      ? getYouTubeEmbedUrl(current.src, {
          autoplay: true,
          mute: true,
          loop: true,
          controls: true,
        })
      : "";

  function move(step) {
    setActive((i) => (i + step + slides.length) % slides.length);
  }

  return (
    <div className="gallery">
      {slides.length > 1 && (
        <div className="gallery-thumbs">
          {slides.map((item, i) => (
            <button
              key={`${item.type}-${i}-${item.src.slice(0, 32)}`}
              type="button"
              className={`gallery-thumb${i === active ? " active" : ""}`}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-label={item.type === "video" ? "Watch product video" : `View image ${i + 1}`}
              style={
                item.type === "video"
                  ? {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "#142D4E",
                      color: "#FFFFFF",
                      fontSize: 11,
                      fontWeight: 800,
                      flexDirection: "column",
                      gap: 2,
                    }
                  : undefined
              }
            >
              {item.type === "video" ? (
                <>
                  <span style={{ fontSize: 16 }}>▶</span>
                  <span>VIDEO</span>
                </>
              ) : (
                <img src={item.src} alt="" />
              )}
            </button>
          ))}
        </div>
      )}

      <div className="gallery-main" style={{ position: "relative" }}>
        {current.type === "video" ? (
          ytEmbed ? (
            <iframe
              src={ytEmbed}
              title={`${name} video`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              style={{ width: "100%", height: "100%", minHeight: 360, border: "none", display: "block" }}
            />
          ) : (
            <video
              src={current.src}
              poster={images[0] || undefined}
              controls
              autoPlay
              muted
              loop
              playsInline
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          )
        ) : (
          <img src={current.src} alt={`${name} — image ${active + 1}`} />
        )}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              className="gallery-nav prev"
              onClick={() => move(-1)}
              aria-label="Previous media"
            >
              ‹
            </button>
            <button
              type="button"
              className="gallery-nav next"
              onClick={() => move(1)}
              aria-label="Next media"
            >
              ›
            </button>
          </>
        )}
      </div>
    </div>
  );
}

