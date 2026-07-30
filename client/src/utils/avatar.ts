export const getAvatarUrl = (url: string | undefined | null) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return (import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + url;
};
