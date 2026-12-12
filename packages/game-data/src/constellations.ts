/** Element-specific Traveler constellation identities, independent of HTTP contracts. */
export type CharacterConstellationElement = "anemo" | "geo" | "electro" | "dendro" | "hydro" | "pyro" | "cryo"

/** One of the six constellation unlock ranks. */
export type CharacterConstellationRank = 1 | 2 | 3 | 4 | 5 | 6

/** Immutable upstream identity for the complete original constellation wording. */
export interface CharacterConstellationSource {
  readonly version: string
  readonly repository: string
  readonly commit: string
  readonly path: string
  readonly sha256: string
}

/** Full source wording; availability is not a statement about calculation implementation. */
export interface CharacterConstellationRecord {
  readonly id: string
  readonly characterId: string
  readonly travelerElement: CharacterConstellationElement | null
  readonly rank: CharacterConstellationRank
  readonly name: string
  readonly description: string
  readonly descriptionRaw: string
  readonly unlockable: boolean
  readonly source: CharacterConstellationSource
  readonly supplements: readonly CharacterConstellationSupplement[]
}

/** An independently sourced upgraded description; the original description is never overwritten. */
export interface CharacterConstellationSupplement {
  readonly section: "upgraded"
  readonly name: string
  readonly description: string
  readonly descriptionRaw: string
  readonly source: CharacterConstellationSource
}

/** Additive, independently versioned text extension; the existing numeric schema remains unchanged. */
export const CHARACTER_CONSTELLATIONS_SCHEMA = `
  CREATE TABLE IF NOT EXISTS character_constellation_sources (
    path TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    content_raw TEXT NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS character_constellations (
    id TEXT PRIMARY KEY,
    character_id TEXT NOT NULL REFERENCES characters(id),
    traveler_element TEXT NOT NULL DEFAULT '',
    rank INTEGER NOT NULL CHECK(rank BETWEEN 1 AND 6),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    description_raw TEXT NOT NULL,
    unlockable INTEGER NOT NULL CHECK(unlockable IN (0, 1)),
    source_version TEXT NOT NULL,
    source_repository TEXT NOT NULL,
    source_commit TEXT NOT NULL,
    source_path TEXT NOT NULL REFERENCES character_constellation_sources(path),
    source_sha256 TEXT NOT NULL,
    UNIQUE(character_id, traveler_element, rank),
    CHECK((character_id = 'Traveler' AND traveler_element IN ('anemo','geo','electro','dendro','hydro','pyro','cryo'))
      OR (character_id != 'Traveler' AND traveler_element = ''))
  ) STRICT;
`

/** Additive storage for source-identified upgraded text and the exact upstream bytes. */
export const CHARACTER_CONSTELLATION_SUPPLEMENTS_SCHEMA = `
  CREATE TABLE IF NOT EXISTS character_constellation_supplement_sources (
    path TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    content_raw TEXT NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS character_constellation_supplements (
    constellation_id TEXT NOT NULL REFERENCES character_constellations(id),
    section TEXT NOT NULL CHECK(section = 'upgraded'),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    description_raw TEXT NOT NULL,
    source_version TEXT NOT NULL,
    source_repository TEXT NOT NULL,
    source_commit TEXT NOT NULL,
    source_path TEXT NOT NULL REFERENCES character_constellation_supplement_sources(path),
    source_sha256 TEXT NOT NULL,
    PRIMARY KEY(constellation_id, section)
  ) STRICT, WITHOUT ROWID;
`

/** Private row shape shared by the reader and deterministic importer. */
export interface CharacterConstellationRow {
  readonly id: string
  readonly character_id: string
  readonly traveler_element: CharacterConstellationElement | ""
  readonly rank: CharacterConstellationRank
  readonly name: string
  readonly description: string
  readonly description_raw: string
  readonly unlockable: number
  readonly source_version: string
  readonly source_repository: string
  readonly source_commit: string
  readonly source_path: string
  readonly source_sha256: string
}

/** Private query shape used to attach original upgraded descriptions. */
export interface CharacterConstellationSupplementRow extends Omit<CharacterConstellationRow,
  "id" | "character_id" | "traveler_element" | "rank" | "unlockable"> {
  readonly constellation_id: string
  readonly section: "upgraded"
}

/** Copies an upgraded source record without leaking cached query objects. */
export function toCharacterConstellationSupplement(row: CharacterConstellationSupplementRow): CharacterConstellationSupplement {
  return {
    section: row.section, name: row.name, description: row.description, descriptionRaw: row.description_raw,
    source: { version: row.source_version, repository: row.source_repository, commit: row.source_commit,
      path: row.source_path, sha256: row.source_sha256 }
  }
}

/** Constructs a fresh record and source object rather than exposing cached query rows. */
export function toCharacterConstellation(
  row: CharacterConstellationRow,
  supplements: readonly CharacterConstellationSupplementRow[] = []
): CharacterConstellationRecord {
  return {
    id: row.id,
    characterId: row.character_id,
    travelerElement: row.traveler_element || null,
    rank: row.rank,
    name: row.name,
    description: row.description,
    descriptionRaw: row.description_raw,
    unlockable: row.unlockable === 1,
    source: {
      version: row.source_version,
      repository: row.source_repository,
      commit: row.source_commit,
      path: row.source_path,
      sha256: row.source_sha256
    },
    supplements: supplements.map(toCharacterConstellationSupplement)
  }
}
