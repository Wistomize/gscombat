# GSCombat Development Guide

[Back to the player README](../README.en.md) · [中文](development.md) ·
[Architecture overview](architecture.en.md) · [Architecture decisions](adr) · [Tencent Cloud deployment](deployment/tencent-cloud.en.md)

This guide is for contributors working on GSCombat code and maintained combat content. See the repository
[README](../README.en.md) for player-facing capabilities, usage, and calculation boundaries.

## Technology stack

- TypeScript 6, pnpm workspaces, and Turborepo
- Next.js website and Taro WeChat Mini Program
- Fastify API and TypeBox domain/HTTP contracts
- Pinned, read-only SQLite game-data snapshots
- SQLite user workspaces with optional invite-code synchronization
- Vitest system, integration, and unit tests

Node.js 22+ and pnpm 11.15.1 are required.

Production images use Node 22. The 2026-10-08 review reproduced a conflict between Node 26 global Web Storage and the Web
test environment. On that version, temporarily run
`NODE_OPTIONS=--no-experimental-webstorage pnpm --filter @gscombat/web test`.
This is not a browser-side defect. Runtime/test-environment alignment remains
[ARCH-018](plans/2026-10-08-architecture-review.md#arch-018运行版本与验证可复现性).

## Repository layout

```text
apps/
├── api/          Fastify API, invite sessions, SQLite workspaces, showcase import
├── web/          Next.js website
└── mini/         Taro WeChat Mini Program
packages/
├── analyzer/     Scenario orchestration, effect resolution, metric evaluation, counterfactual analysis
├── calculator/   Character-independent typed damage and special-reaction pipelines
├── content/      Semantic characters, weapons, artifacts, and party rules
├── contracts/    TypeBox domain and HTTP contracts
└── game-data/    Pinned, read-only game-data SQLite snapshots
docs/
├── adr/          Accepted architecture decisions
├── deployment/   Deployment and operations guides
└── plans/        Feature designs and implementation plans
openspec/         Behavioral specs, designs, and tasks for significant changes
```

The Mini Program is currently a shell with calculation paused. See the [architecture overview](architecture.en.md)
and [issue ledger](plans/2026-10-08-architecture-review.md) for implemented responsibilities, evaluation, field presence,
cache boundaries, and remaining risks.

Character actions, passives, constellations, and support metrics live under
`packages/content/src/characters/<character>/`. Weapon and artifact effects belong to their respective content
directories, while party rules live under `rules/`. The calculator imports no character or equipment content.
Content declares game semantics, and the Analyzer composes scenarios, effects, and calculation pipelines.

## OpenSpec change management

The project uses OpenSpec selectively. Create an OpenSpec change before implementing work that changes calculation
semantics, HTTP or TypeBox contracts, workspace compatibility, data migrations, or security rules, or that implements
one feature across three or more `apps/*` / `packages/*` workspaces. Character or equipment content also qualifies when
it introduces a generic multiplier, effect stage, reaction type, or shared rule.

Ordinary character, weapon, and artifact declarations that fit the existing typed model do not require a change by
default. Neither do pinned-data refreshes without schema or semantic changes, generated assets, copy edits, or small
fixes with a clear scope. A pure refactor may still use a proposal, design, and tasks, but must set `skip_specs: true`
instead of inventing behavioral requirements.

After installing the OpenSpec CLI, inspect active changes and configuration with:

```bash
openspec list
openspec context
openspec validate --all
```

See the root [`AGENTS.md`](../AGENTS.md) for mandatory Agent triggers and
[ADR-0019](adr/0019-adopt-selective-openspec-change-management.md) for the full decision. OpenSpec does not replace
`docs/adr/`; durable architecture choices remain separate decisions.

Each governance location has one primary responsibility:

| Location | Responsibility |
|---|---|
| [`AGENTS.md`](../AGENTS.md) | Mandatory Agent entry rules applied before implementation |
| [`openspec/config.yaml`](../openspec/config.yaml) | Shared project context, artifact rules, and apply/archive constraints |
| [`openspec/specs/`](../openspec/specs) | Baseline of current observable behavior |
| [`openspec/changes/`](../openspec/changes) | Proposal, delta, design, tasks, and validation state for one change |
| [`docs/adr/`](adr/README.md) | Context, alternatives, and consequences for durable architecture choices |
| `docs/plans/` | Historical design and execution context, not current change status |

The current baseline covers [core-action results](../openspec/specs/analysis/core-action-results/spec.md),
[action semantics](../openspec/specs/analysis/action-semantics/spec.md),
[build persistence](../openspec/specs/workspace/build-persistence/spec.md),
[the Content authoring contract](../openspec/specs/content/authoring-contract/spec.md), and
[public entrypoints](../openspec/specs/architecture/public-entrypoints/spec.md). See the
[governance migration map](../openspec/governance-migration-map.md) for the current status and live evidence behind
every existing ADR.

## Local development

### Catalog maintenance

Entity declarations own names, indicators and parameters. Content `catalog/index.ts` selects the maintained display
model; `catalog/response.ts` constructs `CatalogResponse`. API `serializers/catalog.ts` and Web `lib/catalog.ts` call
the factory through `@gscombat/content/catalog`, rather than maintaining independent field mappings.
Construction is server/build-side. Client components receive data, not imports of that subpath or the Content root.

When adding display metadata, update its shared response Schema and verify nested/optional fields survive real HTTP
serialization. Preserve declared fields such as `minimumSourceConstellationByValue`; do not duplicate character-ID
gates in UI logic. Check compatibility, omission rules, detached nested data and all three output layers.
Root exports remain compatible. There is no new display snapshot or generation command.
See [ADR-0026](adr/0026-share-server-side-catalog-projection.md) and the
[ARCH-007 record](../openspec/changes/unify-catalog-projection/implementation-progress.md).

### Maintaining weapon rules

Keep automatic preparation, necessary choices, and comparison eligibility in the weapon's Content directory.
`combat/weapon-choices.ts` validates declarations; Analyzer `effects/weapon-state.ts` projects the same rules for
equipped builds, full comparisons, and single-row updates. Effective infused elements and the character's native
element are distinct. Capability evidence must identify both source and recipient: excluding a weapon's healing
amount or independent proc damage does not remove its legitimate trigger capability.

The [review ledger](../openspec/changes/implement-reviewed-weapon-default-rules/audit.md) links decisions and evidence.
Regenerate registries after declaration changes. Prioritize same-configuration zero-gain, full/incremental equivalence,
and source isolation. Consumable hit effects require authored timing for resets; grouped hits without spacing evidence
receive the prepared effect on the first hit only, without inventing frame timing.

Install and build the workspace:

```bash
pnpm install --frozen-lockfile
pnpm build
```

Start the API and web app in separate terminals:

```bash
pnpm --filter @gscombat/api dev
pnpm --filter @gscombat/web dev
```

Open `http://127.0.0.1:3200`. The website proxies `/api/backend/*` to
`http://127.0.0.1:3001` by default; set `API_BASE_URL` to override the API origin.

## Testing the optional cloud workspace

Without an invite code, the website uses browser-local storage. To test invite-code synchronization, create a local
workspace:

```bash
mkdir -p runtime/workspace
export WORKSPACE_DATA_PATH="$PWD/runtime/workspace/workspaces.sqlite"
export INVITE_TOKEN_SECRET="$(openssl rand -base64 48)"
pnpm --filter @gscombat/api invite -- create local
```

Keep these environment variables when starting the API. An invite code is displayed only once and must not be written
to source code, logs, or committed files.

Generate a secret only when first creating the local workspace. Reuse its original secret on later starts; generating
a new one invalidates existing invites and sessions. Development/test API instances can default to a development
secret and an in-memory store, but invite management always requires an explicit valid secret and a file-backed store.
With `NODE_ENV=production`, API startup requires both values and rejects public default/example secrets, empty values,
and memory or URI paths before opening databases. It never substitutes a temporary store. Relative and absolute file
paths are supported; create their parent directory first.

## Maintaining Content declarations

Content follows an entity-owned declaration model with build-time static aggregation:

- A character's `definition.ts` owns catalog identity, official Chinese label, game-data ID, weapon type, and
  exceptional action labels.
- `combat.ts` owns actions, metrics, passives, and character effects.
- Migrated characters own six-rank clauses and execution in `constellations.ts`; `combat.ts` projects them into existing interfaces.
- Use `evidence.ts` to record reviewed parameter mappings for multi-scaling or easily confused actions.
- Every inventory weapon and artifact-set directory contains `effects.ts`, `coverage.ts`, and `index.ts`.
- Items with no current core-action gain export a typed empty effect array and explain why in coverage clauses.
- `packages/content/src/registry/*.generated.ts` is generated. Do not edit it or scan the filesystem at runtime.

After adding or moving a Content entity, run:

```bash
pnpm --filter @gscombat/content registries:generate
pnpm --filter @gscombat/content registries:check
```

Content `build`, `test`, and `typecheck` all verify registry freshness. See
[ADR 0015](adr/0015-generate-content-registries-from-entity-owned-declarations.md) for the complete decision.

### Constellation ownership and coverage

Migration follows [ADR 0027](adr/0027-own-constellation-mechanisms-per-character.md). Unmigrated characters retain their
existing execution, but cannot be reported as fully reviewed. Compare all six SQLite descriptions and upgraded
`supplements`; empty parameter arrays are not evidence that a mechanism is absent.

Clauses own effects, talent upgrades, and capabilities through `projectCombatConstellations`. Typed references link
inline events, scaling terms, and support terms without copying formulas. The audit checks both directions and rank gates.
Use `unreviewed` for preserved execution not yet checked, `unimplemented` for missing behavior, and `out_of_scope` only
when the clause genuinely does not affect supported metrics or the user explicitly excluded it, with a reason.

Ownership migration and semantic acceptance are separate: first prove full declaration/result equivalence, then record
approved numerical changes separately. Six-rank files and a passing structural audit do not prove a character complete.
Consult the [generated inventory](../openspec/changes/complete-cumulative-constellation-semantics/coverage-inventory.md).

When repairing a mechanism, check these boundaries without implicitly adding metrics or inputs:

- Identify same-hit base additions, ordinary bonuses, reaction bonuses, post-additions and independent events correctly.
  A modifier of the event's own coefficient must not multiply external flat additions.
- Preserve source, recipient and actual foreground; check ascension, cumulative rank, category and preparation.
  Explicit replacements use only the highest unlocked variant.
- Gate constellation-exclusive metrics in both selection and server evaluation. Extra events still need their own
  eligibility and category, even when the parent metric is unlocked.
- Support displays should reference actual execution with the same final source stats and eligibility. References only
  accept reviewed target/semantic combinations. Unsupported HP/DEF conversions or support semantics need a reviewed
  minimal extension, not a second formula or a fabricated damage event.
- Distinguish per-hit charges from per-action/resource consumption. Starting a metric fully charged does not pre-borrow
  replenishment from later triggers.
- Prefer a few real-database system/integration scenarios covering low rank, unlock rank, C6, field identity and merged
  events. Explain semantic differences before changing expected totals.

Result `constellationWarnings` reuse the coverage projection, selecting only the current character/form's unlocked
`unimplemented` and `unreviewed` clauses. They exclude teammates and explicit scope exclusions, preserve results, and
do not run extra analyses or audits per equipment candidate. These are static coverage warnings, not proof that each
gap affects this metric. Full wording loads on demand rather than in the startup Catalog.

Action `preparedParameters` are read-only automatic values from deduplicated source counts or finite eligibility
thresholds. They are not player `scenarioParameters` and cannot be overridden in requests. Historical on-field trigger
preparation must not rewrite the actual foreground or promote every source's current stats. Reuse one selector when an
action and a stat effect depend on the same count.

Source-only talent-level bonuses use the existing `teamTalentLevelBonuses` declaration with
`recipientSourceRelation: "source"`. Omission preserves the existing party-wide scope. All consumers share the
effective-level resolver, source provenance and level-15 cap; saved talent levels remain unchanged. Keep this scope
in the public coverage schema and audit so a personal bonus cannot leak to teammates.
Apply personal and team upgrades once, cap at 15, and leave fixed passive/constellation coefficients unchanged. New
parameter consumers must supply the real source and party, not upgrade damage alone. Migrated automatic effect IDs
use explicit `legacyAutomaticEffectIds` aliases only to accept and remove old selections/source mappings; they create
no execution or new options and cannot excuse other unknown IDs.

Direct special-reaction events may use `damageCategory: "independent"` to exclude the parent skill/attack category,
without changing their explicit coefficient sources. This narrow option does not support ordinary or weighted reaction
events or arbitrary talent-slot overrides; omission preserves the existing action identity.
Negative capability triggers are limited to stellar-damage capabilities querying party Stellar-Superconduct/Swirl
reaction eligibility. Missing foreground or data context is not proof of absence. Keep branch rules in character
declarations rather than adding arbitrary negative dependencies or character-specific evaluators.

Damage events may declare `minimumMoonsignLevel` as nascent or ascendant gleam, resolved from the actual party.
An ineligible event is omitted entirely, including external flat additions. Omission preserves existing behavior;
the gate does not replace reaction-capability requirements such as a thundercloud.
Use `skillCast.ignoreExternalCooldownModifiers: true` only when the source specifies a fixed internal cooldown.
It ignores external reductions and resets while retaining the kit's own `cooldownMultiplier`. This affects bounded
equipment-trigger opportunities, not the number of damage events.

An event's `source_final_attack_bonus` modifies only its own coefficient using the owner's final ATK and declared
cap/ascension gate; it cannot amplify external flat additions. `requiredActiveEffectIds` can reuse the same character's
selected exclusive form, after existing source/eligibility checks. A mismatch omits the entire event, not just its
base coefficient. These are narrow connections, not arbitrary expressions or an automatic form-selection system;
preserve them in coverage contracts and audits.

Effects targeting `baseDamageFlat` may declare `hitQuota`. Each selected single-target metric starts with full charges;
eligible hits consume them after primary and extra events merge. Source Build, shared bonus group and recipient isolate
the ledger; equipment candidates never share remaining charges. Category projections of one bonus use the same `groupId`.
Constellation exemptions use `nonConsuming` and an owned `effect_hit_quota_exemption` reference; exemption does not revive
an exhausted pool. Split grouped hits only at the charge boundary, keeping excess hits' own damage and actual provenance.
Do not model cross-action or multi-target consumption. Examples and verification are in the
[quota record](../openspec/changes/complete-cumulative-constellation-semantics/review-hit-quotas.md).

After building game-data, Content, and Analyzer, generate the offline report:

```bash
pnpm --filter @gscombat/analyzer audit:constellations
pnpm --filter @gscombat/analyzer audit:constellations --json
```

Use `--output <path>` to save a report. Missing sources and invalid references fail the command; unfinished clauses remain
visible rather than being mislabeled as structural errors or complete coverage. On-demand wording and static warnings
are implemented locally. Runtime explanations observe existing effect decisions, talent reads and event gates for the
main damage result, without formula changes, party reevaluation or repeated collection for equipment candidates.
Events record rejections only during final compilation and participation after settlement, never from candidate passes.
Replacing an old event does not prove its successor triggered. Preparations with no resolved damage events cannot be labeled applied.
Scaling terms retain the original gates and require consumption of their damage part across ordinary, mixed and standalone special-reaction paths;
preparation or settlement of a different part does not establish application, and zero coefficients/stats do not establish rejection.
Damage-metric references use identities already validated by the formal entry. Input-range references record the existing resolver's
selected rank, input-value gate and effective eligibility; replaced ranges, unselected values and failed gates are not applied.
These describe input validation/defaults, not later effect-driven changes. Automatic preparation reuses the original gate results
and last matching case, distinguishing overridden cases from failed conditions. This records adopted preparation values, not use
by every damage segment. Indirect source attributes require the consumption evidence below; preparation alone does not establish settled damage.
Opted-in support evaluations return `support_execution` observations of whole-metric eligibility, inline constellation terms
and talent parameters actually included in the formula. A failed optional bonus does not invalidate other contributions;
failed whole-metric eligibility must not mark prepared terms as applied. Unused replaced parameters and zero/capped
contributions must not be interpreted by their numeric value alone. Direct support effect references, recipient healing/shield
bonuses and directly referenced healing/shield capabilities use existing decisions, without conflating recipients and owners.
Local support-source panel effects are observed only when the formula consumes their corresponding attributes;
unused attributes or a preparatory panel replaced by a shared snapshot do not establish application.
Statless scalars finish local-panel observation with an empty attribute set even if effect references return prepared stats.
Actual indirect attribute and talent consumption still takes precedence; the empty set requires no effect-target lookup.
Internal constellation value bonuses require both actual value-resolution evidence and consumption of the parent effect;
zero points/caps do not imply rejection, failed support eligibility suppresses application, and teammate sources stay separate.
Infusions reuse original preparation decisions and conversion identities in settled results; a window alone, unknown foreground
or absent eligible hits cannot establish application. Quota exemptions observe final merged-hit allocation only, never parent preflight;
available exempt charges and exhausted pools remain distinct, while scalar bonus formulas perform no charge consumption.
Optional states require formally prepared selections and consumed effects explicitly depending on them in the same owned clause.
Verify unselected options, failed prerequisites, unrelated reactions, empty events and source isolation. New paths must
use the shared talent resolver and capability selection entry, recording matching candidates before eligibility filtering.
Only a complete main evaluation can prove that a slot or capability was never read. A read without proof of use
(such as the E level before Noelle C1 replaces the heal chance) stays not connected. Never infer absence from partial
observations or rerun queries. Support formulas distinguish unused panel effects by the source stats they consume.
Shared source-stat Maps may retain request-local, non-enumerable read-only dependencies from the original HP, ATK, DEF, EM
and panel-CR passes, keeping pre-share and post-share values separate. Follow them only when the main result consumes the
attribute or its reader effect; unused preparations, rejected effects and equipment candidates do not establish application.
Reuse existing caches without extra evaluations, database reads or eligibility queries; zero/capped values are still valid consumption.
Buffer original effect talent resolutions by effect ID, actual source and talent slot, consuming them only with the used effect or attribute.
Other uncovered consumption paths stay explicitly not connected; static `implemented` is not
runtime proof. The overall task remains open.
Equipment-stack observation follows the existing bounded opportunity branch only: retain the first proof on maximum ties,
preserve cooldown deduplication, and record resets only when the original branch reads them. Report application only after
the equipment effect or its attribute reaches the main result. Verify output/query-count parity, absent equipment,
foreground rejection, distinct teammate providers/wearers and comparison isolation; do not build a second capability evaluator.
Retain existing cooldown talent resolutions only with the selected opportunity proof; a winning independent hit profile must not
consume a discarded cast branch's read. Infusion-duration talent reads require a window used by a settled hit. Neither adds a
query; participating in a level lookup does not imply that cooldown, duration or damage numerically increased.
Retain the original inactive self-stat candidate rejection with its already-known target, without another declaration lookup.
Let the consumed attribute distinguish an unmet condition from an irrelevant effect; never enable a state or override an
application already proven through another path.
Direct equipment triggers retain the original presence query's first witness and its already-resolved nested prerequisites;
absence is not positive provenance. Multi-kind conditions retain witnesses in original order until the minimum is satisfied,
including plunge access when used, without crediting unused alternatives. Propagate proofs only with the original results,
never through extra capability, database or source-stat queries. Cover Baizhu C2/Nymph's Dream and Columbina C1/Memory of Dust
for hit-kind aggregation and reaction-conversion/counterpart dependencies, with identical numeric outputs and query counts.
Also cover Faruzan C6/Tenacity unlocks, known/unknown foreground, unused support ATK and both candidate types.
Geo resonance observes its existing shield query, then consumes provenance only for damage-bonus/resistance stages used by
the settled result. Test Beidou C1 unlocks, the first of multiple shield providers, explicit-shield/Mooncage alternatives,
off-field recipients, unused ordinary bonuses in special reactions, zero hits and candidate isolation; preserve all old outputs and query counts.
Character lifecycle proofs require consumed effects/source attributes; event proofs require effective hits. Prepared parameters retain only
the selected case or qualified count and require a real read by a used event, scaling part or effect, including consumed source snapshots.
Support healing/shield queries select the exact declared capability ID and retain its original nested proof; whole-metric rejection
must suppress locally satisfied conditions. Grouped integration covers Xiao C6, character effects, Venti/Skirk preparation, Baizhu C2
and Columbina C1, plus overwritten/unused preparation, source snapshots, source isolation and comparison exclusion, with output/query parity.
Use identities already validated by the formal entry to establish direct formula boundaries: support formulas do not settle damage
events/scaling terms, and damage results do not use another support metric's formula terms. Owned, typed additional-damage events
and matched-hit damage additions are also irrelevant to support formulas; this does not exclude general damage-bonus, attribute
or flat-bonus references that a support formula may consume. The validated support formula and already-loaded effect declarations
can exclude damage/reaction stages not explicitly referenced by that formula, and incoming healing from a non-healing formula.
A control is irrelevant only when all its declared consumers are excluded; retain explicit scalar references, actual attribute use and unknown dependencies.
A path without per-event observations
can still exclude references to other actions. Do not label known-irrelevant terms as unconnected, or infer that unobserved capabilities are irrelevant.
A completed formal damage result with no events proves that preparation was not consumed; retain specific event rejection reasons.
Zero damage is not an empty event set. An internal entry without formal-result evidence remains unconnected; do not add queries for explanation.
Support action parameters reuse their original parse observations and require actual operand consumption and whole-formula eligibility.
Cover Furina C0/C1/C6 Fanfare, manual ranges, valid zero/capped values, unused operands and whole-formula rejection; preserve every old
output field and all database, capability and source-stat query counts with observation enabled or disabled.
The final special-reaction attribute filter reports rejected targets without adding ordinary damage bonuses to that formula.
Actual consumption by another segment takes precedence; weighted participants retain their own recipient identity, with no extra queries.
The validated support action identity only excludes parameters explicitly belonging to other actions. Existing parse observations
take precedence; same-action parameters without evidence and unknown action identities remain unconnected. Never query or parse again for explanation.
Infusions use explicit normal/charged/plunging event markers, an eligible weapon and the actual foreground identity.
Validate field sources and constellation gates; do not override intrinsic elements or guess conflicting infusion priorities.
Offline audit success is not proof of deployment. See the [implementation tasks](../openspec/changes/complete-cumulative-constellation-semantics/tasks.md).

## Calculation-path constraints

- Production calculations use one authoritative scenario-metric path.
- Builds, teammates, enemies, and buffs enter the scenario explicitly.
- Characters and equipment declare contributions to typed stages; the calculator contains no character-specific cases.
- Weapon comparison and marginal gains rerun the same scenario instead of maintaining approximate formulas.
- Support and damage metrics share explainable formula structures, but support metrics are not forced into damage-only
  weapon and stat comparisons.
- An action's `fieldPresence: any` permits the owner or a teammate on-field without bypassing effect restrictions.
  Off-field metrics with an unknown active character must not invent a recipient.
- Temporary source panels and reaction contributors retain the same actual foreground. Filter source-owned choices by
  actual ownership, not by the selected primary character; top-level invalid selections must still be rejected.
- `statCaptureFieldPresence` is a reviewed stat-capture identity, not historical state for every effect. Adding the flag
  does not establish complete snapshotting support.
- The shared HP ratio describes the actual foreground, not unknown off-field HP. Resolve incoming-healing bonuses on
  the recipient and add them to source healing bonuses, without duplicating the same effect in individual healing metrics.
- Source ATK conversions default to pre-share snapshots; declare post-share consumers explicitly and prohibit recursive
  ATK sharing. Support scalar post-cap additions reference execution effects rather than duplicating constants.
- When a parent share explicitly names a self state in `sourceAttackSnapshotEffectIds`, qualify the parent for the
  original action recipient and the self state for its source. Require the same source and actual foreground context;
  ordinary dependencies keep their recipient and cannot use snapshot preparation to bypass eligibility.
- Elemental Normal Attack bonus scalars may reference matching `damageBonus` effects and `final_hp` conversions.
  Reuse source HP, coefficients, foreground eligibility and ascension gates; source snapshots retain selected HP states,
  qualified party HP and Hydro resonance without counting the primary character's resonance twice.
- Use `flatConstellationOverrides` when a rank replaces a scalar's flat contribution: choose the highest unlocked rank,
  never sum replacements, and register its constellation execution reference. Keep healing probability separate from
  a successful heal; both reuse `sourceHealingCapabilityId` and the real source foreground, not just a valid source panel.
- Final HP to ATK/DEF can feed later mastery conversions; preserve Moonsign, parent selections and source bindings,
  and include self equipment only once. Mastery-scaled support additions also reference the actual damage effects.
- HP-derived party ATK/DEF/EM in support metrics uses the same source HP snapshot and actual foreground eligibility.
  Healing and scalar buffs must not omit these conversions; post-share ATK must not feed another proportional share.
- `recipient_on_field` requires the actual foreground build. `only_eligible_variant` prepares only a unique feasible
  branch automatically; multiple branches require a user choice, rendered, validated and submitted by both damage and support pages.
- Current output is a core-action expected result and must not be presented as full rotation DPS.
- Independent healing multipliers use metric-owned `sourceHealingMultipliers`, separate from the healing/incoming-healing
  bonus pool. Party-element branches declare priority and exact rank; zero-count elements are excluded. Unmet gates
  return multiplier 1, source/recipient values apply once, and missing-HP caps apply last. Constellation branches still
  require owned execution references.
- Panel critical-rate sharing uses `source_panel_crit_rate`; `critRateScope: hit`, action/element-specific critical bonuses,
  and recursive percentage shares do not enter this snapshot. Damage and support sources reuse its preparation; no consumer means no extra snapshot.
- `talent_cooldown_multiplier` changes bounded cast opportunities, never hit counts. Source preparation choices must be
  accessible from teammate metrics, not only from the source's own normal-attack screen.
- `skillCast.cooldownReductionUses` optionally caps fixed refunds per preparation window. Require a positive safe
  integer and positive `cooldownReductionSeconds`; after exhaustion, use the ordinary modified cooldown. A finite
  refund cannot sustain maximum refreshed stacks indefinitely. Omission preserves existing declarations. Gorou C1
  needs another identified foreground actor with their own Geo-hit capability; Sara C1 assumes Tengu Juurai prepared.
  Both prepare one refund only, through the existing opportunity query and consumed-source explanation, not extra damage.
- `geo_construct` is an authored character/element-variant capability, using the existing provider and lifecycle queries.
  Geo identity alone does not prove a construct, nor does this capability infer shields, counts or duration history.
- `action_parameter_lookup` only maps an existing manual integer parameter on an explicit self-owned action to
  `hpPercent`, `critRate` or `critDamage`. Cover every legal value and reuse validated parameters; final HP and HP-to-ATK
  conversions share that result. Hit-specific CR does not enter panel sharing, and extra events do not inherit
  parent-action-specific crit bonuses. Do not add another toggle or character-specific branches to shared evaluation.

See [`docs/adr`](adr), especially
[ADR 0014](adr/0014-use-one-authoritative-scenario-metric-evaluation-path.md).

## Verification

### Input errors and diagnostics

Analyzer callers identify input rejections using the root-exported `AnalysisInputError` and its finite code, not an HTTP
status. Broken declarations, pinned-data failures and engine invariants remain internal errors. API reuses
`ApiErrorResponseSchema` (`{ code, message }`): input 400, version conflict 409, comparison capacity 429,
budget/shutdown 503, connected cancellation 499, unknown failure 500. Existing session/workspace business codes
and success bodies remain compatible. See [ADR-0025](adr/0025-separate-domain-input-errors-from-http-failures.md).

Find the server-generated `X-Request-Id` in the response (also included in a 500 message), then locate the matching
stderr JSON diagnostic. Partial artifact responses link each request to computationId/candidateId; coalesced waiters
retain independent request identities. Do not log UIDs, invite codes, cookies, Authorization, Builds, full task keys or
raw exceptions, and do not enable full request logging. Enka missing/unavailable/timeout/other external failures map
to 404/503/504/502; normalization program errors remain 500.

Validate explicit artifact choices before evaluation. Generated candidate failures keep partial results, not user 400
or fabricated zero gains. Support UI displays usable backend messages and falls back to HTTP status for invalid JSON
or missing messages. Verification commands and scope: [implementation record](../openspec/changes/normalize-api-domain-errors/implementation-progress.md).

Run at least the following before delivery:

```bash
pnpm typecheck
pnpm test
pnpm build
```

The project favors system and integration tests across real package boundaries, SQLite, HTTP routes, and complete
scenarios. Character-content tests should prove that declarations enter the shared pipeline instead of duplicating a
second implementation of the character formula.

Content or data updates also require the affected package's complete suite. Showcase changes should verify generated
metadata, and website behavior should be exercised through complete workspace flows.

## Updating README screenshots

The README calculation and upgrade-comparison screenshots use a clean browser context and the built-in Raiden National
party. The capture does not read a developer's browser builds, UID, or invite code. The team overview at
`docs/images/team-configuration.webp` is maintained separately and is not overwritten by the script. Install Google
Chrome and `cwebp`, then run:

```bash
pnpm --filter @gscombat/web screenshots:readme
```

The default source is `https://gscombat.online`; set `README_SCREENSHOT_BASE_URL` to validate a local instance. The two
generated result images are written to `docs/images/`. Before committing, inspect every image for cropping, legibility,
enabled demo buffs, and sensitive information.

## Game-data updates

Runtime services never query an external API for static game data. `@gscombat/game-data` ships pinned, SHA-256-verified,
read-only SQLite snapshots. Before updating, verify that formal upstream data is available, then generate the new
snapshot, refresh equipment inventories, showcase metadata, and visual assets, and run the complete registry and
integration suites.

See [`packages/game-data/README.md`](../packages/game-data/README.md) for commands and schema details. Pinned revisions
and usage notes live in [Sources and acknowledgements](third-party-sources.en.md).

## Audit endpoints

Development environments expose data and declaration coverage through:

- `GET /v1/game-data/status`
- `GET /v1/combat-coverage`
- `GET /v1/combat-authoring/audit`
- `GET /v1/characters/:characterId/constellations`: on-demand six-rank wording, provenance and coverage.
  `constellation` accepts 0–6 and defaults to 0. Traveler requires `travelerElement`; other characters must omit it.

The website development server forwards these routes through `/api/backend/*`.

## Deployment

Production uses Docker Compose for the API, Web, and Caddy services. Configure a strong random `INVITE_TOKEN_SECRET`
and back up `runtime/workspace/workspaces.sqlite` before every deployment. Deployment must not replace the user
workspace.

See the [Tencent Cloud deployment guide](deployment/tencent-cloud.en.md) for domain, HTTPS, build, health-check, and
rollback procedures.

## License and third-party material

Original code is licensed under the [GNU Affero General Public License v3.0](../LICENSE). Providing a modified version
over a network requires offering the corresponding source to service users under AGPL-3.0. Third-party game data,
imagery, text, trademarks, and dependencies retain their own rights and licenses.

When adding a data source, image source, or external implementation reference, update both
[Sources and acknowledgements](third-party-sources.en.md) and its Chinese counterpart.
