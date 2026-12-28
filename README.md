# ISAAC AI

Autonomous agent for **The Binding of Isaac: Repentance+**.

## Project status

This repository contains the initial Rust application scaffold. The first milestone is a reliable observation pipeline: capture game frames, inspect them, and record basic room state. Automated gameplay comes later, after perception and control can be tested independently.

## Development workflow

- **Rust source:** GitHub Codespaces.
- **Build and checks:** GitHub Actions.
- **Model training:** Google Colab (planned).
- **Runtime:** Arch Linux; the laptop is not used to train large models.

## Architecture

The system will be developed in separate parts:

1. Capture and input integration.
2. Visual perception.
3. Game-state representation and memory.
4. Decision-making.
5. Learning and evaluation.

The game is currently accessed through [tboi.online](https://tboi.online/), in Firefox on Arch Linux.

## Data quality

The item and character encyclopedia will cover Repentance+ content, including locked content. Unknown fields must remain explicitly unknown; every factual record should carry sources, version information, and verification status.
