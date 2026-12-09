import multiavatar from '@multiavatar/multiavatar';

export function generateMultiavatarDataUri(seed: string): string {
  const safeSeed = seed.trim() || 'devtrack';
  const svg = multiavatar(safeSeed);
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function resolveUserAvatar(
  avatarUrl: string | undefined | null,
  fallbackSeed: string,
): string {
  if (!avatarUrl || avatarUrl.startsWith('https://api.multiavatar.com/')) {
    return generateMultiavatarDataUri(fallbackSeed);
  }
  if (avatarUrl.startsWith('multiavatar:')) {
    return generateMultiavatarDataUri(avatarUrl.slice('multiavatar:'.length));
  }
  return avatarUrl;
}
