import { z } from 'zod';

const DOMAIN_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export const bridgeBrowserEventSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(253)
    .regex(DOMAIN_REGEX, 'Invalid domain hostname'),
  browserName: z.string().trim().min(1).max(64).optional(),
});

export const bridgeFocusTimerSchema = z.object({
  active: z.boolean(),
  title: z.string().trim().max(160).optional(),
  remainingSeconds: z.number().int().min(0).max(86_400).optional(),
  targetMinutes: z.number().int().min(1).max(720).optional(),
  running: z.boolean().optional(),
});

export type BridgeBrowserEventInput = z.infer<typeof bridgeBrowserEventSchema>;
export type BridgeFocusTimerInput = z.infer<typeof bridgeFocusTimerSchema>;
