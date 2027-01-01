import { useState } from 'react';
import { Frame } from 'lucide-react';

interface ArtworkImageProps {
  src?: string;
  alt: string;
  title: string;
  plateTheme?: string;
  className?: string;
}

const THEME_GRADIENTS: Record<string, string> = {
  lapis: 'from-[#1E3A8A]/18 via-[#E8EDF7] to-[#F4F3F0]',
  ochre: 'from-[#B45309]/18 via-[#F6EFE4] to-[#F4F3F0]',
  forest: 'from-[#14532D]/18 via-[#EAF1EC] to-[#F4F3F0]',
  slate: 'from-[#292524]/18 via-[#EBEAE6] to-[#F4F3F0]',
  indigo: 'from-[#312E81]/18 via-[#ECECF6] to-[#F4F3F0]',
};

export function ArtworkImage({
  src,
  alt,
  title,
  plateTheme = 'lapis',
  className = '',
}: ArtworkImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const gradient = THEME_GRADIENTS[plateTheme] || THEME_GRADIENTS.lapis;
    return (
      <div
        className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <Frame className="w-7 h-7 text-[#5E5C57]/60 mb-3" strokeWidth={1.25} />
        <p className="font-serif text-xl text-[#141413]/85 max-w-[18ch] leading-snug">
          {title}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
