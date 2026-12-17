import type { ActivityClassification } from '@devtrack/shared-types';

export interface ClassificationRuleLike {
  _id?: unknown;
  kind: 'app' | 'domain';
  identifier: string;
  displayName: string;
  classification: ActivityClassification;
  excluded?: boolean;
  whitelisted?: boolean;
  projectId?: string | null;
}

export interface ClassificationExplanation {
  classification: ActivityClassification;
  excluded: boolean;
  source: 'idle' | 'background_audio' | 'project_override' | 'global_rule' | 'default';
  reason: string;
  matchedRuleName?: string;
}

export const RULE_PACKS: Record<
  'fullstack' | 'frontend-design' | 'data-ml' | 'deep-focus-strict',
  Array<{
    kind: 'app' | 'domain';
    identifier: string;
    displayName: string;
    classification: ActivityClassification;
  }>
> = {
  fullstack: [
    { kind: 'app', identifier: 'code.exe', displayName: 'VS Code', classification: 'productive' },
    { kind: 'app', identifier: 'cursor.exe', displayName: 'Cursor', classification: 'productive' },
    { kind: 'app', identifier: 'docker desktop.exe', displayName: 'Docker Desktop', classification: 'productive' },
    { kind: 'domain', identifier: 'localhost', displayName: 'Localhost Dev', classification: 'productive' },
    { kind: 'domain', identifier: 'render.com', displayName: 'Render', classification: 'productive' },
    { kind: 'domain', identifier: 'vercel.com', displayName: 'Vercel', classification: 'productive' },
  ],
  'frontend-design': [
    { kind: 'app', identifier: 'figma.exe', displayName: 'Figma', classification: 'productive' },
    { kind: 'domain', identifier: 'tailwindcss.com', displayName: 'Tailwind CSS', classification: 'productive' },
    { kind: 'domain', identifier: 'dribbble.com', displayName: 'Dribbble', classification: 'neutral' },
  ],
  'data-ml': [
    { kind: 'app', identifier: 'pycharm64.exe', displayName: 'PyCharm', classification: 'productive' },
    { kind: 'domain', identifier: 'colab.research.google.com', displayName: 'Google Colab', classification: 'productive' },
    { kind: 'domain', identifier: 'huggingface.co', displayName: 'Hugging Face', classification: 'productive' },
  ],
  'deep-focus-strict': [
    { kind: 'domain', identifier: 'x.com', displayName: 'X / Twitter', classification: 'distracting' },
    { kind: 'domain', identifier: 'reddit.com', displayName: 'Reddit', classification: 'distracting' },
    { kind: 'domain', identifier: 'tiktok.com', displayName: 'TikTok', classification: 'distracting' },
    { kind: 'domain', identifier: 'instagram.com', displayName: 'Instagram', classification: 'distracting' },
  ],
};

/**
 * Deterministic classification with human-readable `"why was this classified"` trace:
 *   1. OS Idle -> `idle`
 *   2. Background audio -> `neutral`
 *   3. Per-project override (`rule.projectId === input.projectId`)
 *   4. Global rule (`!rule.projectId`)
 *   5. Default fallback -> `unclassified`
 */
export function classifyWithExplanation(
  input: {
    appName?: string;
    executableName?: string;
    domain?: string;
    isIdle?: boolean;
    isBackgroundAudio?: boolean;
    projectId?: string | null;
  },
  rules: ClassificationRuleLike[],
): ClassificationExplanation {
  if (input.isIdle) {
    return {
      classification: 'idle',
      excluded: false,
      source: 'idle',
      reason: 'OS idle threshold reached — idle time is never counted as productive or distracting.',
    };
  }
  if (input.isBackgroundAudio) {
    return {
      classification: 'neutral',
      excluded: false,
      source: 'background_audio',
      reason: 'Background audio playback is separated from foreground activity and marked neutral.',
    };
  }

  const domainKey = input.domain?.trim().toLowerCase();
  const domainNoWww = domainKey?.replace(/^www\./, '');
  const appKey = (input.executableName || input.appName || '').trim().toLowerCase();

  const matchInSet = (subset: ClassificationRuleLike[]) => {
    if (domainKey) {
      return subset.find(
        (r) =>
          r.kind === 'domain' &&
          (r.identifier.toLowerCase() === domainKey ||
            r.identifier.toLowerCase() === domainNoWww),
      );
    }
    if (appKey) {
      return subset.find(
        (r) => r.kind === 'app' && r.identifier.toLowerCase() === appKey,
      );
    }
    return undefined;
  };

  if (input.projectId) {
    const projectRules = rules.filter((r) => r.projectId && String(r.projectId) === String(input.projectId));
    const projMatch = matchInSet(projectRules);
    if (projMatch) {
      return {
        classification: projMatch.whitelisted ? 'productive' : projMatch.classification,
        excluded: Boolean(projMatch.excluded),
        source: 'project_override',
        matchedRuleName: projMatch.displayName,
        reason: `Matched project-specific override rule "${projMatch.displayName}" (${projMatch.identifier}).`,
      };
    }
  }

  const globalRules = rules.filter((r) => !r.projectId);
  const globalMatch = matchInSet(globalRules);
  if (globalMatch) {
    return {
      classification: globalMatch.whitelisted ? 'productive' : globalMatch.classification,
      excluded: Boolean(globalMatch.excluded),
      source: 'global_rule',
      matchedRuleName: globalMatch.displayName,
      reason: `Matched global ${globalMatch.kind} rule "${globalMatch.displayName}" (${globalMatch.identifier}).`,
    };
  }

  return {
    classification: 'unclassified',
    excluded: false,
    source: 'default',
    reason: 'No project or global classification rule matched; defaulted to unclassified.',
  };
}
