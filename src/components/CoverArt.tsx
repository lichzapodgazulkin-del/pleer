import { Music2 } from "lucide-react";
import { fileUrl } from "../lib/tauri";

interface Props {
  coverPath: string | null;
  alt: string;
  className?: string;
}

export function CoverArt({ coverPath, alt, className = "" }: Props) {
  const src = fileUrl(coverPath);
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#3a2218] to-[#1a1a1e] ${className}`}
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          draggable={false}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sc-orange/80">
          <Music2 className="h-[42%] w-[42%]" />
        </div>
      )}
    </div>
  );
}
