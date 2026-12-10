import { useState } from "react";
import { FaPlay } from "react-icons/fa";

// YouTube havolasidan video ID
export const getYoutubeId = (url) => {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&/]+)/,
  );
  return match ? match[1] : null;
};

// Google Drive havolasidan fayl ID (…/file/d/ID/… yoki …?id=ID)
export const getDriveId = (url) => {
  if (!url || !/drive\.google\.com/.test(url)) return null;
  const match = url.match(/\/file\/d\/([^/?#]+)/) || url.match(/[?&]id=([^&#]+)/);
  return match ? match[1] : null;
};

// Video uchun kichik rasm (thumbnail) manzili
export const getVideoThumb = (url) => {
  const yt = getYoutubeId(url);
  if (yt) return `https://img.youtube.com/vi/${yt}/hqdefault.jpg`;
  const drive = getDriveId(url);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive}&sz=w640`;
  return null;
};

// Sahifa ichida ko'rsatish uchun embed manzili
export const getVideoEmbed = (url) => {
  const yt = getYoutubeId(url);
  if (yt) return `https://www.youtube.com/embed/${yt}`;
  const drive = getDriveId(url);
  if (drive) return `https://drive.google.com/file/d/${drive}/preview`;
  return null;
};

/**
 * Video kartasi uchun rasm: thumbnail yuklansa — rasm, yuklanmasa yoki yo'q bo'lsa —
 * video borligini bildiruvchi gradient fon. Har ikkala holatda ham ustida "play" belgisi.
 */
export function VideoThumb({ src, alt, label, className = "" }) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-linear-to-br from-[#194882] via-blue-600 to-info" />
      )}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center gap-2 transition-all duration-300 ${
          showImage ? "bg-black/20 group-hover:bg-black/40" : "group-hover:bg-black/10"
        }`}
      >
        <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-white/90 flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
          <FaPlay className="text-blue-600 text-sm sm:text-xl ml-0.5" />
        </div>
        {!showImage && label && (
          <span className="text-white text-xs sm:text-sm font-semibold tracking-wide uppercase">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
