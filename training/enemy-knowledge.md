# Enemy and boss knowledge

## Purpose

A separate factual knowledge stream for hostile entities in The Binding of Isaac: Repentance+. It complements item knowledge and professional VOD behavior annotations.

## Coverage

- Ordinary monsters and their variants/champions.
- Mini-bosses, bosses, final bosses and boss variants.
- Identity, game entity ID, visual cues, movement, enemy attack patterns, telegraphs, danger areas and phase transitions.
- Room context and interactions with other enemies are situational context, not universal rules.

## Data contract

Colab cell **36 v2** crawls the wiki.gg MediaWiki API from the Monsters and Bosses category trees, preserving article title, URL, revision ID, timestamp, source category, declared rights and raw wikitext. It exports a candidate index and review queue. It does not claim every candidate is a fully structured enemy fact.

Each fact remains pending until checked against Repentance+ 1.9.7.22 and, where possible, the actual tboi.online port. Wiki version scope and current port compatibility must not be inferred from page availability.

## Learning design

1. **Static reference:** identity and documented behavior of each enemy.
2. **Live perception:** detect identity/variant, position, animation/telegraph, projectiles, health/phase cues and nearby hazards.
3. **Hazard awareness:** recognize dangerous areas and use observations to avoid incoming hazards; do not treat an article excerpt as a verified behavior rule.
4. **Learning:** professional VODs can provide examples of recognizing enemy states and avoiding damage, subject to reuse permission. Autonomous perception tests evaluate recognition accuracy.

## Provenance and review gates

- Preserve wiki page URL, revision, timestamp, attribution and license.
- No game sprites or third-party video files are copied into the repository.
- Do not auto-approve facts, infer unseen attack mechanics, or mix DLC/build versions.
- Keep unsuccessful encounters and recovery observations in professional VOD annotations when reuse is authorized.
- The runtime catalog starts empty by design. It becomes populated only after the Colab candidate export is reviewed and curated.
