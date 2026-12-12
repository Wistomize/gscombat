import Type from "typebox"

import { TravelerElementSchema } from "./builds.js"

const identity = Type.String({ minLength: 1, pattern: ".*\\S.*" })
const elementList = Type.Array(TravelerElementSchema, { minItems: 1, uniqueItems: true })
const hitKind = Type.Union([
  Type.Literal("normal"), Type.Literal("charged"), Type.Literal("plunge"), Type.Literal("skill"), Type.Literal("burst")
])

/** Public read-only capability query; no executable predicate or prepared-value dependency is accepted. */
const CombatPreparedCapabilityRequirementSchema = Type.Object({
  kind: Type.Union([
    Type.Literal("hp_loss"), Type.Literal("healing"), Type.Literal("shield"), Type.Literal("self_aura"),
    Type.Literal("normal_attack_infusion"), Type.Literal("bond_of_life_change"), Type.Literal("bond_of_life_gain"),
    Type.Literal("damage_taken"), Type.Literal("damage_hit"), Type.Literal("reaction_conversion"),
    Type.Literal("special_reaction_damage"), Type.Literal("plunge_access"), Type.Literal("skill_cast"),
    Type.Literal("skill_reset"), Type.Literal("nightsoul_state"), Type.Literal("energy_spend"),
    Type.Literal("particle_generation"), Type.Literal("talent_cooldown_multiplier"), Type.Literal("geo_construct"), Type.Literal("polar_star_field"),
    Type.Literal("reaction_trigger"), Type.Literal("elemental_normal_hit")
  ]),
  recipient: Type.Union([Type.Literal("source"), Type.Literal("recipient"), Type.Literal("on_field")]),
  provider: Type.Optional(Type.Union([Type.Literal("source"), Type.Literal("party"), Type.Literal("on_field"), Type.Literal("recipient")])),
  providerHexereiRequired: Type.Optional(Type.Literal(true)),
  recipientOtherThanSource: Type.Optional(Type.Boolean()),
  excludeSourceProvider: Type.Optional(Type.Boolean()),
  sustained: Type.Optional(Type.Boolean()),
  present: Type.Optional(Type.Boolean()),
  elements: Type.Optional(elementList),
  counterpartElements: Type.Optional(elementList),
  reactionElements: Type.Optional(elementList),
  reactionFamily: Type.Optional(Type.Union([
    Type.Literal("any"), Type.Literal("electro_charged"), Type.Literal("swirl"), Type.Literal("bloom"),
    Type.Literal("bloom_family"), Type.Literal("burning"), Type.Literal("crystallize"), Type.Literal("ordinary_crystallize"),
    Type.Literal("superconduct"), Type.Literal("lunar"), Type.Literal("stellar"),
    Type.Literal("stellar_swirl"), Type.Literal("stellar_superconduct")
  ])),
  specialReactions: Type.Optional(Type.Array(Type.Union([
    Type.Literal("lunar_bloom"), Type.Literal("lunar_charged"), Type.Literal("lunar_crystallize"),
    Type.Literal("stellar_superconduct"), Type.Literal("stellar_swirl")
  ]), { minItems: 1, uniqueItems: true })),
  hitKinds: Type.Optional(Type.Array(hitKind, { minItems: 1, uniqueItems: true })),
  distinctHitKinds: Type.Optional(Type.Object({
    minimum: Type.Integer({ minimum: 0 }), maximum: Type.Optional(Type.Integer({ minimum: 0 }))
  })),
  opportunityWindow: Type.Optional(Type.Object({
    seconds: Type.Number({ exclusiveMinimum: 0 }), minimum: Type.Integer({ minimum: 0 }),
    maximum: Type.Optional(Type.Integer({ minimum: 0 })),
    measure: Type.Union([Type.Literal("casts"), Type.Literal("hits")]),
    minimumSeparationSeconds: Type.Optional(Type.Number({ minimum: 0 })),
    refreshableMaximum: Type.Optional(Type.Integer({ minimum: 0 }))
  }))
})

const providerCountSelector = Type.Object({
  nativeElements: elementList,
  requireNativeElementHit: Type.Literal(true),
  excludeSource: Type.Optional(Type.Boolean()),
  prepareProviderOnField: Type.Optional(Type.Literal(true))
})

const preparedGate = {
  minimumSourceAscension: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
  maximumSourceAscension: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
  minimumSourceConstellation: Type.Optional(Type.Integer({ minimum: 1, maximum: 6 })),
  maximumSourceConstellation: Type.Optional(Type.Integer({ minimum: 0, maximum: 5 })),
  triggerCapability: Type.Optional(CombatPreparedCapabilityRequirementSchema)
}
const preparedValue = Type.Integer({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })

/** Read-only authored preparation, intentionally separate from the player scenario-parameter schema. */
export const CombatActionPreparedParameterSchema = Type.Union([
  Type.Object({ ...preparedGate, id: identity, label: identity,
    kind: Type.Literal("qualified_provider_count"), selector: providerCountSelector }),
  Type.Object({ id: identity, label: identity, kind: Type.Literal("gated"), defaultValue: preparedValue,
    cases: Type.Array(Type.Object({ ...preparedGate, value: preparedValue }), { minItems: 1 }) })
])

/** Source-owned team levels are optional coverage metadata, not saved talent-level edits. */
export const CombatTeamTalentLevelBonusSchema = Type.Object({
  id: identity,
  label: identity,
  source: Type.Object({
    characterId: identity,
    travelerElement: Type.Optional(TravelerElementSchema),
    minimumSourceAscension: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
    minimumSourceConstellation: Type.Optional(Type.Integer({ minimum: 1, maximum: 6 }))
  }),
  talentSlot: Type.Union([Type.Literal("normal"), Type.Literal("skill"), Type.Literal("burst")]),
  value: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
  recipientSourceRelation: Type.Optional(Type.Literal("source")),
  condition: Type.Optional(Type.Object({
    kind: Type.Literal("team_element_subset"), elements: elementList,
    requiredElements: Type.Optional(Type.Array(TravelerElementSchema, { uniqueItems: true }))
  }))
})
