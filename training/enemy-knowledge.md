# Enemy and boss knowledge

## Purpose

A source-backed, versioned factual catalog for enemies and bosses in The Binding of Isaac: Repentance+. It complements item knowledge and the professional gameplay VOD pipeline.

## Coverage

- Ordinary monsters, champions and other variants.
- Mini-bosses, regular bosses, final bosses and boss variants.
- Identity, game entity ID, visual cues, movement behavior and contextual differences.
- Attack patterns, projectiles, telegraphs, danger areas, animations and boss phase transitions.
- Links between the enemy catalog and the floor/room where an entity can appear.

## Wiki collection

Colab cell **36 v3** traverses the wiki.gg Monsters and Bosses category trees and preserves full page wikitext, URL, revision ID/timestamp, attribution and declared rights. It also extracts candidate sections whose headings mention behavior, movement, attacks, patterns, projectiles, telegraphs, phases, health, appearance or location.

The export includes:
- `knowledge/enemies/wiki_enemy_articles_raw.jsonl`: source snapshots and section excerpts.
- `knowledge/enemies/enemy_boss_candidate_review.csv`: identity, ID and behavior/pattern/phase review queue.
- `knowledge/enemies/enemy_boss_source_manifest.json`: crawl scope, counts and limitations.

Section extraction only identifies promising source passages. It does not convert wiki prose into verified mechanics.

## Verification and learning

Every record remains pending until the exact mechanic is checked against Repentance+ 1.9.7.22 and, where possible, the tboi.online port. Record the source revision and build evidence. Do not assume a page written for another DLC/build is compatible.

The live perception system should recognize the enemy, variant, position, animation, telegraph, projectiles, current phase and nearby hazards. Professional VODs can later provide timestamped examples of observed states and player responses, subject to reuse permission and the existing annotation checks.

The Rust runtime contract is `src/enemy_knowledge.rs`, loaded from `knowledge/enemies.json`. The runtime catalog intentionally starts empty and exposes only records that have passed verification gates.

No facts are approved automatically and this wiki collector does not start model training.
