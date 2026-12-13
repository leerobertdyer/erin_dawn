import { useEffect, useRef, useState } from "react";
import { IGeneralPhoto } from "../../Interfaces/IPhotos";

export default function SpinningCard({
  photo,
  priority = false,
}: {
  photo: IGeneralPhoto;
  priority?: boolean;
}) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  // Small random stagger so cards don't all flip at once on load.
  const [staggerMs] = useState(() => Math.floor(Math.random() * 600));
  const [staggerDone, setStaggerDone] = useState(false);
  const isFlipped = loadedUrl === photo.url && staggerDone;

  useEffect(() => {
    const timer = setTimeout(() => setStaggerDone(true), staggerMs);
    return () => clearTimeout(timer);
  }, [staggerMs]);

  // Cached/preloaded photos can finish before onLoad is wired up.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoadedUrl(photo.url);
  }, [photo.url]);

  return (
    <div className="relative w-full h-full [perspective:1000px]">
      <div
        className={`relative w-full h-full transition-transform duration-700 [transform-style:preserve-3d] ${
          !isFlipped ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {/* Front face (photo, revealed once loaded) */}
        <div className="absolute w-full h-full [backface-visibility:hidden]">
          <img
            ref={imgRef}
            src={photo.url}
            alt={photo.title ?? "Product image"}
            className="rounded-md h-full w-full object-cover object-center"
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            onLoad={() => setLoadedUrl(photo.url)}
            onError={() => setLoadedUrl(null)}
          />
        </div>

        {/* Back face (card, shown immediately while photo loads) */}
        <div className="w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] relative">
          <img
            src="/images/card.jpg"
            alt="Decorative card"
            className="rounded-md h-full w-full object-cover object-center"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </div>
  );
}
