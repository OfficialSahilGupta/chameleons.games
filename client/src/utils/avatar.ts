export const getAvatarUrl = (url: string | undefined | null) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  if (url.startsWith('/avatars/')) return url;
  return (import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + url;
};

export const getDefaultAvatarUrl = (seed: string | number | undefined | null) => {
  if (!seed) seed = 'default';
  const str = String(seed);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  hash = Math.abs(hash);
  
  const gender = hash % 2 === 0 ? 'male' : 'female';
  const num = (hash % 20) + 1;
  
  return `/avatars/${gender}/${num}.webp`;
};
