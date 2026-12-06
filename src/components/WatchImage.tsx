import { useState } from 'react';

interface WatchImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function WatchImage({ src, alt, className = '' }: WatchImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F8F7F3] to-[#ECE8DE] text-center p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="52"
          height="52"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="text-[#8E703B] mb-2"
        >
          <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="17" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.45" />
          <path d="M32 18V32L41 37" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <rect x="26" y="4" width="12" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" />
          <rect x="26" y="54" width="12" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <span className="font-serif text-sm text-[#111111]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
