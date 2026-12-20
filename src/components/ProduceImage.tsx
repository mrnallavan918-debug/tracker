import { useState } from "react";
import { Leaf } from "lucide-react";

interface ProduceImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProduceImage({ src, alt, className = "" }: ProduceImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#eff5f1] text-[#43574c] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-7 h-7 text-[#15803d] opacity-70 mb-1.5" />
        <span className="text-xs font-medium text-center px-3 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
