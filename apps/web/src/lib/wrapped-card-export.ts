import type { WrappedReportRecord } from '@devtrack/shared-types';

/**
 * Renders a 1080x1920 Obsidian Ember shareable story card on an offscreen canvas
 * and triggers a PNG download. When `maskPrivateRepos` is true, private repository
 * names are replaced with `Private Repo #N`.
 */
export function downloadWrappedPngCard(
  report: WrappedReportRecord,
  options: { username?: string; maskPrivateRepos: boolean },
): void {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Obsidian Ember background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0D0E12');
  bg.addColorStop(0.5, '#16141A');
  bg.addColorStop(1, '#26140D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top ember glow
  const glow = ctx.createRadialGradient(width * 0.8, 260, 40, width * 0.8, 260, 520);
  glow.addColorStop(0, 'rgba(249, 115, 22, 0.28)');
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Header badge
  ctx.fillStyle = '#F97316';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(`DEVTRACK · ${report.periodType.toUpperCase()} WRAPPED`, 84, 150);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(report.label, 84, 255);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    options.username ? `@${options.username}` : 'Personal Developer Journey',
    84,
    315,
  );

  // Stat tiles
  const tiles = [
    { label: 'COMMITS', value: report.githubHighlights.totalCommits.toLocaleString() },
    { label: 'PRS MERGED', value: report.githubHighlights.pullRequestsMerged.toLocaleString() },
    { label: 'PRODUCTIVE HRS', value: `${report.productivityHighlights.totalProductiveHours}h` },
    { label: 'LONGEST STREAK', value: `${report.githubHighlights.longestStreakDays}d` },
  ];

  tiles.forEach((tile, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 84 + col * 468;
    const y = 410 + row * 240;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, 444, 208, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(tile.label, x + 36, y + 66);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 68px system-ui, -apple-system, sans-serif';
    ctx.fillText(tile.value, x + 36, y + 154);
  });

  // Top Repositories
  ctx.fillStyle = '#F97316';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOP REPOSITORIES', 84, 980);

  let privateCounter = 0;
  const topRepos = (report.developerHighlights.topRepositories ?? []).slice(0, 5);
  topRepos.forEach((repo, i) => {
    const y = 1045 + i * 96;
    const isPrivate = repo.visibility === 'private';
    const label =
      options.maskPrivateRepos && isPrivate
        ? `Private Repo #${++privateCounter}`
        : repo.name;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.roundRect(84, y - 48, width - 168, 76, 18);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${i + 1}. ${label}`, 114, y);

    ctx.fillStyle = '#F97316';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    const metric = `${repo.commits} commits`;
    const mWidth = ctx.measureText(metric).width;
    ctx.fillText(metric, width - 114 - mWidth, y);
  });

  // Top Technologies / Language
  const techList = [
    ...(report.developerHighlights.mostUsedLanguage
      ? [report.developerHighlights.mostUsedLanguage]
      : []),
    ...(report.developerHighlights.technologiesExplored ?? []),
  ]
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .slice(0, 5)
    .join('  ·  ');
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOP STACK & LANGUAGES', 84, 1610);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(techList || 'TypeScript', 84, 1666);

  // Footer
  ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
  ctx.fillRect(84, 1770, width - 168, 3);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Generated with DevTrack · Privacy-First Developer Analytics', 84, 1830);

  const link = document.createElement('a');
  const safeLabel = report.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `devtrack-wrapped-${report.periodType}-${safeLabel}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
