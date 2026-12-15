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

const ALLOWED_COMPANION_API_URL = z
  .string()
  .trim()
  .url('API URL must be a valid URL')
  .refine(
    (val) =>
      /^https:\/\/[^\s]+$/i.test(val) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s]*)?$/i.test(val),
    'API URL must use HTTPS (or http://localhost for local development)',
  );

export const ipcSetPausedSchema = z.boolean();

export const ipcSaveConfigSchema = z.object({
  apiUrl: ALLOWED_COMPANION_API_URL,
  deviceToken: z.string().trim().max(256),
});

export const ipcSetExtensionIdsSchema = z
  .array(
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-p]{32}$/, 'Extension ID must be 32 characters (a-p)'),
  )
  .max(10);
