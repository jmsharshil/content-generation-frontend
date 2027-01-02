export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  return `${import.meta.env.VITE_API_URL || ''}${url}`;
}

export function isVideoUrl(url) {
  if (!url) return false;
  return Boolean(url.split('?')[0].match(/\.(mp4|webm|ogg|mov)$/i));
}
