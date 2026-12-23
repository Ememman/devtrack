import { z } from 'zod';

export const ideTelemetrySegmentSchema = z.object({
  segmentId: z.string().trim().min(4).max(120),
  workspaceName: z.string().trim().min(1).max(120),
  language: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_+.#-]+$/i, 'Invalid language identifier'),
  branch: z.string().trim().max(120).nullable().optional(),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
  durationSeconds: z.number().int().min(1).max(86_400),
});

export const ideTelemetryBatchSchema = z.object({
  segments: z.array(ideTelemetrySegmentSchema).min(1).max(100),
});

export type IdeTelemetryBatchInput = z.infer<typeof ideTelemetryBatchSchema>;
