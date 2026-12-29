# Floor, stage, room and level-generation knowledge

## Purpose

Give ISAAC AI context about where it is: chapter, floor/stage, route, environment, room type, hazards, generation rules, and the enemies or bosses associated with that context.

## Wiki collection

Colab cell **37 v1** fetches source pages from the wiki.gg API for the chapter/level overview, level generation, major floor variants, and common room types. It retains raw wikitext, revision identifiers, timestamps, source URLs, categories, and linked-page candidates.

Outputs:
- `knowledge/world/wiki_floor_room_articles_raw.jsonl`: full source snapshots and candidate section excerpts.
- `knowledge/world/floor_room_candidate_review.csv`: a review queue for stage identity, chapter/order/route, environment, hazards, enemy and boss pools, room features and generation rules.
- `knowledge/world/floor_room_source_manifest.json`: collection metadata and caveats.

The collection covers the main path, alternate floors (including Downpour/Dross, Mines/Ashpit and Mausoleum/Gehenna), late-game floors and the Void, plus special room types. Missing or redirected page titles do not become verified floor facts.

## Runtime data contract

- `src/world_knowledge.rs` defines stage, room-type and level-generation records.
- `knowledge/world.json` is the runtime catalog.
- Each record keeps source URL/revision/license/scope, the target build and a verification state.
- The schema is ready for curated records, but the runtime catalog is deliberately empty until the review queue is checked.

## How perception can use it

The world catalog will help the perception layer distinguish visually similar rooms and floors, interpret environmental hazards, estimate which room types are present, and connect a recognized stage with its candidate enemy/boss pools. Actual generation rules and spawn pools remain separate facts and must not be inferred from a stage's name alone.

## Verification

The target is Repentance+ 1.9.7.22 and the live port tboi.online. The wiki may document mechanics from Rebirth, Repentance or other DLC versions; no compatibility is assumed. Verify floor ordering, alternate routes, enemy pools, boss pools, hazards, room availability and generation rules independently.

No source facts are auto-approved and no model training starts from this collector.
