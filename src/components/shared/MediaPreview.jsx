import React from 'react';
import { cn } from '@/lib/utils';
import { isVideoUrl, resolveMediaUrl } from '@/lib/media';

export const MediaPreview = ({
  url,
  alt = 'Post media',
  className = '',
  controls = false,
  autoPlay = false,
  muted = true,
  loop = false,
  objectFit = 'cover',
}) => {
  const src = resolveMediaUrl(url);
  if (!src) return null;

  const fitClass = objectFit === 'contain' ? 'object-contain' : 'object-cover';

  if (isVideoUrl(src)) {
    return (
      <video
        src={src}
        controls={controls}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        playsInline
        className={cn('h-full w-full', fitClass, className)}
      />
    );
  }

  return <img src={src} alt={alt} className={cn('h-full w-full', fitClass, className)} loading="lazy" />;
};
