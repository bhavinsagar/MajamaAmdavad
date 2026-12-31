import { useEffect, useRef, useState } from "react";

const TRANSITION_OPTIONS = [
  { id: "fade", label: "Crossfade (Smooth)" },
  { id: "slide", label: "Slide Left" },
  { id: "zoom", label: "Zoom Pop" },
  { id: "flash", label: "White Flash Cut" },
  { id: "none", label: "Direct Cut (None)" },
];

function drawClipCover(ctx, video, w, h) {
  const vw = video.videoWidth || w;
  const vh = video.videoHeight || h;
  const scale = Math.max(w / vw, h / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.drawImage(video, dx, dy, dw, dh);
}

/**
 * Browser-native Video Trimmer & Multi-Clip Merger (up to 8 clips)
 * with transition effects at every cut, exporting a compact 9:16 WebM reel.
 */
export default function VideoClipStudioModal({ open, onClose, onApplyVideo }) {
  const [clips, setClips] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [transition, setTransition] = useState("fade");
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [renderedUrl, setRenderedUrl] = useState("");
  const previewVideoRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setError("");
      setProgress("");
      setRendering(false);
    }
  }, [open]);

  if (!open) return null;

  const activeClip = clips[activeIdx] || null;

  function handleAddFiles(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setError("");

    const remaining = 8 - clips.length;
    if (remaining <= 0) {
      setError("Maximum 8 cuts/clips allowed.");
      return;
    }

    files.slice(0, remaining).forEach((file) => {
      const objectUrl = URL.createObjectURL(file);
      const tempVideo = document.createElement("video");
      tempVideo.preload = "metadata";
      tempVideo.src = objectUrl;
      tempVideo.onloadedmetadata = () => {
        const dur = Math.max(1, Number(tempVideo.duration) || 5);
        setClips((prev) => {
          if (prev.length >= 8) return prev;
          const next = [
            ...prev,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              url: objectUrl,
              duration: Number(dur.toFixed(1)),
              start: 0,
              end: Number(Math.min(dur, 4).toFixed(1)),
            },
          ];
          return next;
        });
      };
    });
  }

  function addCutFromSameVideo() {
    if (!activeClip || clips.length >= 8) return;
    const nextStart = Number(Math.min(activeClip.end, Math.max(0, activeClip.duration - 1)).toFixed(1));
    const nextEnd = Number(Math.min(activeClip.duration, nextStart + 3).toFixed(1));
    setClips((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${activeClip.name} (Cut #${prev.length + 1})`,
        url: activeClip.url,
        duration: activeClip.duration,
        start: nextStart,
        end: nextEnd > nextStart ? nextEnd : activeClip.duration,
      },
    ]);
    setActiveIdx(clips.length);
  }

  function updateClip(idx, patch) {
    setClips((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
    setRenderedUrl("");
  }

  function removeClip(idx) {
    setClips((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx((cur) => Math.max(0, Math.min(cur, clips.length - 2)));
    setRenderedUrl("");
  }

  async function handleRenderMerged() {
    if (clips.length === 0) {
      setError("Please add at least 1 video clip first.");
      return;
    }
    setError("");
    setRendering(true);
    setRenderedUrl("");
    setProgress("Preparing clips...");

    try {
      const width = 480;
      const height = 740;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : "video/webm";

      const stream = canvas.captureStream(24);
      const chunks = [];
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 900_000,
      });
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise((resolve) => {
        recorder.onstop = resolve;
      });
      recorder.start(100);

      const player = document.createElement("video");
      player.muted = true;
      player.playsInline = true;
      player.crossOrigin = "anonymous";

      const transSec = transition === "none" ? 0 : 0.35;

      for (let i = 0; i < clips.length; i += 1) {
        const clip = clips[i];
        setProgress(`Cutting & merging Clip ${i + 1} of ${clips.length}...`);

        if (player.src !== clip.url) {
          player.src = clip.url;
          await new Promise((res, rej) => {
            player.onloadeddata = res;
            player.onerror = rej;
          });
        }

        const startSec = Math.max(0, Number(clip.start) || 0);
        const endSec = Math.max(startSec + 0.4, Number(clip.end) || clip.duration);
        player.currentTime = startSec;
        await new Promise((res) => {
          player.onseeked = res;
        });

        await player.play();

        await new Promise((resolve) => {
          function renderFrame() {
            const now = player.currentTime;
            if (now >= endSec || player.ended) {
              player.pause();
              resolve();
              return;
            }

            const elapsedInClip = now - startSec;
            ctx.save();
            ctx.fillStyle = "#142D4E";
            ctx.fillRect(0, 0, width, height);

            if (i > 0 && transSec > 0 && elapsedInClip < transSec) {
              const t = Math.min(1, elapsedInClip / transSec);
              if (transition === "fade") {
                ctx.globalAlpha = t;
                drawClipCover(ctx, player, width, height);
              } else if (transition === "slide") {
                ctx.translate((1 - t) * width, 0);
                drawClipCover(ctx, player, width, height);
              } else if (transition === "zoom") {
                const s = 1.18 - 0.18 * t;
                ctx.translate(width / 2, height / 2);
                ctx.scale(s, s);
                ctx.translate(-width / 2, -height / 2);
                ctx.globalAlpha = t;
                drawClipCover(ctx, player, width, height);
              } else if (transition === "flash") {
                drawClipCover(ctx, player, width, height);
                ctx.fillStyle = `rgba(255,255,255,${(1 - t) * 0.85})`;
                ctx.fillRect(0, 0, width, height);
              } else {
                drawClipCover(ctx, player, width, height);
              }
            } else {
              drawClipCover(ctx, player, width, height);
            }

            ctx.restore();
            requestAnimationFrame(renderFrame);
          }
          requestAnimationFrame(renderFrame);
        });
      }

      setProgress("Finalizing video...");
      recorder.stop();
      await donePromise;

      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size > 2.5 * 1024 * 1024) {
        setError(
          `Merged video is ${(blob.size / (1024 * 1024)).toFixed(1)} MB (max 2.5 MB). Please keep cuts shorter (2–3 sec each).`,
        );
        setRendering(false);
        return;
      }

      const dataUrl = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ""));
        r.readAsDataURL(blob);
      });
      setRenderedUrl(dataUrl);
      setProgress("Ready ✓ Click 'Use This Video' below!");
    } catch (err) {
      setError(err?.message || "Could not process video in this browser.");
    } finally {
      setRendering(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1200,
        background: "rgba(14, 32, 56, 0.68)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: 14,
          border: "2px solid #142D4E",
          width: "100%",
          maxWidth: 780,
          maxHeight: "90vh",
          overflowY: "auto",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, color: "#142D4E" }}>
              ✂️ Video Cut &amp; Multi-Clip Studio (Up to 8 Cuts + Effects)
            </h3>
            <p className="form-note" style={{ margin: "2px 0 0" }}>
              Cut 1 video into 5–8 parts or upload multiple clips, choose a cut transition effect, and merge into 1 reel.
            </p>
          </div>
          <button type="button" className="btn btn-sm btn-outline" onClick={onClose}>
            Close ✕
          </button>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label className="btn btn-sm btn-primary" style={{ cursor: "pointer" }}>
            + Upload Video(s) ({clips.length}/8)
            <input
              type="file"
              accept="video/mp4,video/webm,video/*"
              multiple
              style={{ display: "none" }}
              onChange={handleAddFiles}
            />
          </label>
          {activeClip && clips.length < 8 && (
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={addCutFromSameVideo}
            >
              + Add Another Cut from This Video
            </button>
          )}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            <label style={{ fontSize: 12.5, fontWeight: 700, color: "#142D4E" }}>
              Cut Effect:
            </label>
            <select
              className="input"
              style={{ maxWidth: 190, padding: "6px 10px", fontSize: 12.5 }}
              value={transition}
              onChange={(e) => {
                setTransition(e.target.value);
                setRenderedUrl("");
              }}
            >
              {TRANSITION_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {clips.length > 0 && (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {clips.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 999,
                    border: idx === activeIdx ? "2px solid #142D4E" : "1px solid var(--line)",
                    background: idx === activeIdx ? "#142D4E" : "#FFFFFF",
                    color: idx === activeIdx ? "#FFFFFF" : "#142D4E",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cut #{idx + 1} ({c.start}s–{c.end}s)
                </button>
              ))}
            </div>

            {activeClip && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "220px 1fr",
                  gap: 14,
                  padding: 12,
                  borderRadius: 10,
                  background: "var(--surface)",
                  border: "1px solid var(--line)",
                }}
              >
                <video
                  ref={previewVideoRef}
                  src={activeClip.url}
                  controls
                  muted
                  style={{ width: "100%", borderRadius: 8, background: "#000", maxHeight: 240 }}
                />
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: 13, color: "#142D4E" }}>
                      Cut #{activeIdx + 1} — Total: {activeClip.duration}s
                    </strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      style={{ color: "#800020", borderColor: "#800020" }}
                      onClick={() => removeClip(activeIdx)}
                    >
                      Remove Cut
                    </button>
                  </div>

                  <div className="form-grid-2">
                    <div className="field" style={{ margin: 0 }}>
                      <label>Start Time (sec)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max={Math.max(0, activeClip.end - 0.3)}
                        className="input"
                        value={activeClip.start}
                        onChange={(e) =>
                          updateClip(activeIdx, { start: Number(e.target.value) })
                        }
                      />
                    </div>
                    <div className="field" style={{ margin: 0 }}>
                      <label>End Time (sec)</label>
                      <input
                        type="number"
                        step="0.1"
                        min={activeClip.start + 0.3}
                        max={activeClip.duration}
                        className="input"
                        value={activeClip.end}
                        onChange={(e) =>
                          updateClip(activeIdx, { end: Number(e.target.value) })
                        }
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => {
                        const t = Number((previewVideoRef.current?.currentTime || 0).toFixed(1));
                        updateClip(activeIdx, {
                          start: t,
                          end: Math.max(t + 0.5, activeClip.end),
                        });
                      }}
                    >
                      Set Start = Current Time
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => {
                        const t = Number((previewVideoRef.current?.currentTime || activeClip.duration).toFixed(1));
                        updateClip(activeIdx, {
                          end: Math.max(activeClip.start + 0.5, t),
                        });
                      }}
                    >
                      Set End = Current Time
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {renderedUrl && (
          <div style={{ display: "flex", gap: 14, alignItems: "center", padding: 10, border: "1px solid #142D4E", borderRadius: 10 }}>
            <video src={renderedUrl} controls muted style={{ width: 120, borderRadius: 8 }} />
            <div>
              <strong style={{ color: "#142D4E", fontSize: 13.5 }}>Final Cut &amp; Merged Video Ready ✓</strong>
              <p className="form-note" style={{ margin: "4px 0 8px" }}>
                Preview your cuts &amp; transition effect, then click Use This Video.
              </p>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  onApplyVideo(renderedUrl);
                  onClose();
                }}
              >
                Use This Video ✓
              </button>
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <span className="form-note" style={{ margin: 0 }}>
            {progress || "Tip: Keep total merged reel under ~15–20 seconds so it uploads fast (< 2.5 MB)."}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={rendering || clips.length === 0}
            onClick={handleRenderMerged}
          >
            {rendering ? "Processing Cuts..." : `✂️ Cut & Merge (${clips.length} Clip${clips.length === 1 ? "" : "s"})`}
          </button>
        </div>
      </div>
    </div>
  );
}
