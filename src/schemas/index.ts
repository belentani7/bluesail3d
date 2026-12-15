import { z } from 'zod';

/**
 * Branded types for IDs to prevent mixing up different identifier types
 * at compile time. Usage: `type HarnessId = Branded<string, 'HarnessId'>`.
 */
export type Branded<T, Brand extends string> = T & { __brand: Brand };

export type HarnessId = Branded<string, 'HarnessId'>;
export type AgentHandle = Branded<string, 'AgentHandle'>;
export type ArtistCoreKey = Branded<string, 'ArtistCoreKey'>;
export type FilePath = Branded<string, 'FilePath'>;
export type PatternId = Branded<string, 'PatternId'>;

/**
 * Helper to cast a plain string to a branded type.
 */
export const brand = <T, Brand extends string>(value: T): Branded<T, Brand> =>
  value as Branded<T, Brand>;

/**
 * Zod schema for the handoff payload contract between agents.
 * Referenced as /schemas/handoff.schema.json in the app.
 */
export const HandoffSchema = z.object({
  song_id: z.string().min(1),
  bpm: z.number().int().min(30).max(300),
  section: z.string().min(1),
  grid_syllables: z.number().int().min(1).max(100).optional(),
  languages: z.array(z.string()).min(1),
  rhyme_scheme: z.string().optional(),
  intent: z.string().min(1),
  seed_lines: z.array(z.string()).min(1),
  switch_budget: z.string().optional(),
  broken_register_allowed: z.boolean().optional(),
});

export type HandoffPayload = z.infer<typeof HandoffSchema>;

/**
 * Zod schema for the API /api/harness/run request body.
 */
export const HarnessRunRequestSchema = z.object({
  handle: z.string().min(1),
  agentsMd: z.string(),
  contextSummary: z.string().optional(),
  artistCoreSummary: z.string(),
  userPrompt: z.string().min(1),
  model: z.string(),
  tier: z.enum(['nano', 'capable', 'judge']).optional(),
  nanoStrictMode: z.boolean().optional(),
});

export type HarnessRunRequest = z.infer<typeof HarnessRunRequestSchema>;

/**
 * Zod schema for the API /api/harness/run response body.
 */
export const HarnessRunResponseSchema = z.object({
  output: z.string(),
  routingReason: z.string().optional(),
  model: z.string().optional(),
  usage: z
    .object({
      promptTokenCount: z.number().int().nonnegative().optional(),
      candidatesTokenCount: z.number().int().nonnegative().optional(),
      totalTokenCount: z.number().int().nonnegative().optional(),
    })
    .optional(),
  error: z.string().optional(),
});

export type HarnessRunResponse = z.infer<typeof HarnessRunResponseSchema>;

/**
 * Zod schema for the API /api/harness/orchestrate request body.
 */
export const OrchestrateRequestSchema = z.object({
  pattern: z.string().min(1),
  seedInput: z.string().min(1),
  artistCoreSummary: z.string(),
  steps: z.array(
    z.object({
      handle: z.string().min(1),
      role: z.string().min(1),
      tier: z.enum(['nano', 'capable', 'judge']).optional(),
      agentsMd: z.string(),
      contextSummary: z.string().optional(),
    }),
  ),
  model: z.string().optional(),
});

export type OrchestrateRequest = z.infer<typeof OrchestrateRequestSchema>;

/**
 * Zod schema for the API /api/harness/orchestrate response body.
 */
export const OrchestrateResponseSchema = z.object({
  results: z.array(
    z.object({
      handle: z.string(),
      role: z.string(),
      routedModel: z.string().optional(),
      routingReason: z.string().optional(),
      output: z.string(),
      usage: z
        .object({
          promptTokenCount: z.number().int().nonnegative().optional(),
          candidatesTokenCount: z.number().int().nonnegative().optional(),
          totalTokenCount: z.number().int().nonnegative().optional(),
        })
        .optional(),
    }),
  ),
});

export type OrchestrateResponse = z.infer<typeof OrchestrateResponseSchema>;

/**
 * Zod schema for the API /api/harness/forge request body.
 */
export const ForgeRequestSchema = z.object({
  idea: z.string().min(1),
  discipline: z.string().min(1),
  artistCoreSummary: z.string(),
  existingHandles: z.array(z.string()),
  model: z.string().optional(),
});

export type ForgeRequest = z.infer<typeof ForgeRequestSchema>;

/**
 * Zod schema for the API /api/harness/forge response body.
 */
export const ForgeResponseSchema = z.object({
  harness: z.object({
    id: z.string(),
    handle: z.string(),
    name: z.string(),
    tagline: z.string(),
    category: z.string(),
    recommendedTier: z.string(),
    tokenBudget: z.number().int().nonnegative(),
    eraTag: z.string(),
    imports: z.array(z.string()),
    handoffTargets: z.array(z.string()),
    samplePrompt: z.string(),
    files: z.array(
      z.object({
        path: z.string(),
        language: z.string(),
        content: z.string(),
      }),
    ),
  }),
});

export type ForgeResponse = z.infer<typeof ForgeResponseSchema>;

