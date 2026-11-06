const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const PRESET = import.meta.env.VITE_CLOUDINARY_PRESET;

// Shrink photos to 1280px before upload (saves credits and mobile data)
function shrink(file, max = 1280) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * r;
      c.height = img.height * r;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => resolve(b), "image/jpeg", 0.8);
    };
    img.src = URL.createObjectURL(file);
  });
}

export async function uploadImage(file) {
  const blob = await shrink(file);
  const body = new FormData();
  body.append("file", blob);
  body.append("upload_preset", PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body });
  if (!res.ok) throw new Error("Photo upload failed");
  return (await res.json()).secure_url;
}

export async function uploadVideo(file) {
  if (file.size > 30 * 1024 * 1024) throw new Error("Video must be under 30 MB (about 30 to 45 seconds).");
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/video/upload`, { method: "POST", body });
  if (!res.ok) throw new Error("Video upload failed");
  return (await res.json()).secure_url;
}

// Smaller, optimized copy for playback, and a still image to show before play
export const videoSrc = (u) => u.replace("/upload/", "/upload/q_auto,w_720/");
export const videoThumb = (u) =>
  u.replace("/upload/", "/upload/so_0,w_800,q_auto/").replace(/\.\w+$/, ".jpg");