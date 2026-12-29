# Enemy and boss knowledge

## Purpose

A separate factual knowledge stream for hostile entities in The Binding of Isaac: Repentance+. It complements item knowledge and professional VOD behavior annotations.

## Coverage

- Ordinary monsters and their variants/champions.
- Mini-bosses, bosses, final bosses and boss variants.
- Identity, game entity ID, visual cues, movement, attacks, telegraphs, danger areas, phase transitions, resistances/vulnerabilities and counterplay.
- Room context and interactions with other enemies are situational context, not universal rules.

## Data contract

Colab cell **36 v1** crawls the wiki.gg MediaWiki API from the Monsters and Bosses category trees, preserving article title, URL, revision ID, timestamp, source category, declared rights and raw wikitext. It exports a candidate index and review queue. It does not claim every candidate is a fully structured enemy fact.

Each fact remains pending until checked against Repentance+ 1.9.7.22 and, where possible, the actual tboi.online port. Wiki version scope and current port compatibility must not be inferred from page availability.

## Learning design

1. **Static reference:** what the enemy is documented to do.
2. **Live perception:** detect identity/variant, position, animation/telegraph, projectiles, health/phase cues and nearby hazards.
3. **Combat policy:** choose target priority, movement/spacing, dodge timing, firing direction and resource use based on the current build and room.
4. **Learning:** professional VODs provide examples of skilled responses; autonomous runs and later reinforcement learning improve the policy. Do not encode a fixed movement script per boss.

## Provenance and review gates

- Preserve wiki page URL, revision, timestamp, attribution and license.
- No game sprites or third-party video files are copied into the repository.
- Do not auto-approve facts, infer unseen attack mechanics, or mix DLC/build versions.
- Keep unsuccessful encounters and recovery decisions in professional VOD annotations when reuse is authorized.
- The runtime catalog starts empty by design. It becomes populated only after the Colab candidate export is reviewed and curated.
