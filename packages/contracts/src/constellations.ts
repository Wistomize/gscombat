import Type from "typebox"

import { TravelerElementSchema } from "./builds.js"

export const CharacterConstellationsParamsSchema = Type.Object({
  characterId: Type.String({ minLength: 1, maxLength: 100 })
})

export const CharacterConstellationsQuerySchema = Type.Object({
  constellation: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
  travelerElement: Type.Optional(TravelerElementSchema)
}, { additionalProperties: false })

const SourceIdentitySchema = Type.Object({
  version: Type.String(), repository: Type.String(), commit: Type.String(), path: Type.String(), sha256: Type.String()
})
const SourceSectionSchema = Type.Union([Type.Literal("base"), Type.Literal("upgraded")])
const SourceTextSchema = Type.Object({
  name: Type.String(), description: Type.String(), source: SourceIdentitySchema
})
const ClauseSchema = Type.Object({
  id: Type.String(), summary: Type.String(), sourceSection: SourceSectionSchema,
  status: Type.Union([
    Type.Literal("implemented"), Type.Literal("unimplemented"), Type.Literal("unreviewed"),
    Type.Literal("out_of_scope"), Type.Literal("unavailable")
  ]),
  evidence: Type.Array(Type.String()), reason: Type.Optional(Type.String())
})

/** Read-only authoring coverage, not an assertion that a clause was applied to a combat result. */
export const CharacterConstellationsResponseSchema = Type.Object({
  characterId: Type.String(), travelerElement: Type.Optional(TravelerElementSchema),
  constellation: Type.Integer({ minimum: 0, maximum: 6 }), gameVersion: Type.String(),
  entries: Type.Array(Type.Object({
    id: Type.String(), rank: Type.Integer({ minimum: 1, maximum: 6 }), unlocked: Type.Boolean(),
    status: Type.Union([
      Type.Literal("unreviewed"), Type.Literal("incomplete"), Type.Literal("accounted_for"), Type.Literal("unavailable")
    ]),
    source: Type.Union([Type.Object({
      ...SourceTextSchema.properties,
      unlockable: Type.Boolean(),
      supplements: Type.Array(Type.Object({ ...SourceTextSchema.properties, section: Type.Literal("upgraded") }))
    }), Type.Null()]),
    clauses: Type.Array(ClauseSchema), unreviewedSections: Type.Array(SourceSectionSchema)
  }), { minItems: 6, maxItems: 6 }),
  issues: Type.Array(Type.Object({
    code: Type.String(), message: Type.String(), sourceId: Type.Optional(Type.String()), clauseId: Type.Optional(Type.String())
  }))
})

export type CharacterConstellationsParams = Type.Static<typeof CharacterConstellationsParamsSchema>
export type CharacterConstellationsQuery = Type.Static<typeof CharacterConstellationsQuerySchema>
export type CharacterConstellationsResponse = Type.Static<typeof CharacterConstellationsResponseSchema>

/** Current build's unlocked coverage gaps; this is not runtime effect applicability. */
export const ConstellationWarningsSchema = Type.Object({
  buildId: Type.String(), characterId: Type.String(), travelerElement: Type.Optional(TravelerElementSchema),
  constellation: Type.Integer({ minimum: 0, maximum: 6 }),
  clauses: Type.Array(Type.Object({
    id: Type.String(), rank: Type.Integer({ minimum: 1, maximum: 6 }),
    status: Type.Union([Type.Literal("unimplemented"), Type.Literal("unreviewed")]),
    summary: Type.String(), reason: Type.Optional(Type.String())
  }))
})
export type ConstellationWarnings = Type.Static<typeof ConstellationWarningsSchema>

/** Partial observations of the authoritative result, separate from authoring coverage. */
export const ConstellationExplanationSchema = Type.Object({
  buildId: Type.String(), characterId: Type.String(), constellation: Type.Integer({ minimum: 0, maximum: 6 }),
  metricId: Type.String(), travelerElement: Type.Optional(TravelerElementSchema),
  scope: Type.Union([Type.Literal("damage_execution"), Type.Literal("support_execution"), Type.Literal("not_connected")]),
  clauses: Type.Array(Type.Object({
    id: Type.String(), rank: Type.Integer({ minimum: 1, maximum: 6 }), summary: Type.String(),
    unlocked: Type.Boolean(), coverage: ClauseSchema.properties.status,
    references: Type.Array(Type.Object({
      kind: Type.String(), id: Type.String(),
      status: Type.Union([Type.Literal("locked"), Type.Literal("condition_unmet"),
        Type.Literal("metric_irrelevant"), Type.Literal("applied"), Type.Literal("not_connected")]),
      reason: Type.String()
    }))
  }))
})
export type ConstellationExplanation = Type.Static<typeof ConstellationExplanationSchema>
