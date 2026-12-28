# ISAAC AI

Autonomous agent for **The Binding of Isaac: Repentance+**.

## Project status

The repository currently contains a read-only browser telemetry reader and a Rust telemetry contract. The next milestone is a source-backed knowledge layer for items and synergies, followed by connecting observed inventory to that knowledge. Automated gameplay comes later, after perception and control can be tested independently.

## Development workflow

- **Rust source:** GitHub Codespaces.
- **Build and checks:** GitHub Actions.
- **Model training:** Google Colab (planned).
- **Runtime:** Arch Linux; the laptop is not used to train large models.

## Architecture

The system will be developed in separate parts:

1. Capture and input integration.
2. Visual perception and game-state observation.
3. Versioned game knowledge (items, effects, unlocks, synergies).
4. Decision-making and run planning.
5. Experience memory, learning and evaluation.

The game is currently accessed through [tboi.online](https://tboi.online/), in Firefox on Arch Linux.

## Knowledge base

The first source-backed dataset lives in `knowledge/items.json`. It stores item identity, DLC, effects, numeric stat changes, unlock metadata, source URLs, confidence, and whether a record has been checked against the live web port. Synergies are separate records with their own conditions and provenance.

Load and validate the starter dataset through `KnowledgeBase::from_json`. The initial four entries are only a schema and pipeline sample, not the complete encyclopedia. Missing unlock conditions and quality values remain null rather than guessed.

Primary reference: [IsaacGuru Item Laboratory](https://isaacguru.com/about). Its author describes a semi-automated process based on game XML files, manually checked detailed descriptions, and an update for Repentance+ dated December 25, 2026. The live port's exact build still needs independent compatibility validation.

## Data quality

The item and character encyclopedia will cover Repentance+ content, including locked content. Unknown fields must remain explicitly unknown; every factual record should carry sources, version information, and verification status.
