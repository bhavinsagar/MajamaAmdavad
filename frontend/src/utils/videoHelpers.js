export function getYouTubeId(url) {
  if (!url || typeof url !== "string") return "";
  try {
    const u = new URL(url.trim());
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace(/^\//, "").split("/")[0] || "";
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/shorts/")) {
        return u.pathname.split("/shorts/")[1]?.split("/")[0] || "";
      }
      if (u.pathname.startsWith("/embed/")) {
        return u.pathname.split("/embed/")[1]?.split("/")[0] || "";
      }
      return u.searchParams.get("v") || "";
    }
    return "";
  } catch {
    return "";
  }
}

export function getYouTubeEmbedUrl(url, options = {}) {
  const id = getYouTubeId(url);
  if (!id) return "";
  const {
    autoplay = true,
    mute = true,
    loop = true,
    controls = false,
  } = options;
  const params = new URLSearchParams({
    autoplay: autoplay ? "1" : "0",
    mute: mute ? "1" : "0",
    playsinline: "1",
    rel: "0",
    controls: controls ? "1" : "0",
    modestbranding: "1",
  });
  if (loop) {
    params.set("loop", "1");
    params.set("playlist", id);
  }
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

export function getProductVideoUrl(product, settings) {
  const slug = product?.slug;
  if (!slug) return "";
  const direct = (settings?.productVideos?.[slug] || "").trim();
  if (direct) return direct;
  const heroVid = (settings?.hero?.slides?.[slug]?.videoUrl || "").trim();
  if (heroVid) return heroVid;
  return String(product?.videoUrl || "").trim();
}
