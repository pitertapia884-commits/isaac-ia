# Slower Glitched Crown — 5 seconds

A standalone Lua mod prototype for The Binding of Isaac: Repentance+.

## Target behavior

- Change the Glitched Crown pedestal cycle every **5 seconds**.
- Keep the original five-item cycle, item pool, pedestal identity, prices, and pickup result unchanged.
- Do not affect other cycling effects or ordinary pickups.

At the game's commonly used 30 updates/second, the target interval is **150 frames**.

## Current status: compatibility probe

This first commit is deliberately a probe, not a finished gameplay mod. It includes the 150-frame timer and checks which collectible-cycle methods are exposed by the current browser port. It does **not** modify a pedestal yet.

That distinction matters: the port implements `EntityPickup:GetCollectibleCycle()` in its REPENTOGON-compatible layer, but the source snapshot checked for this prototype did not show an implementation of `RemoveCollectibleCycle()`. The newer simple Workshop mod uses both methods, so copying it without checking would be unsafe.

## Build

Run:

```bash
bash build.sh
```

This creates `build/slower-glitched-crown-5s.zip`, which can be imported from the game's MODS screen.

## Test plan

1. Import the ZIP and enable the mod.
2. Start a run with Glitched Crown and spawn/enter a room with a fresh collectible pedestal.
3. Read the game's log for the `[SGC5S]` messages.
4. Confirm whether the browser runtime exposes the cycle getter and remover.
5. Only then implement the takeover path and verify that the displayed item always matches the item actually collected.

Until the takeover is implemented, the game behaves exactly as vanilla.
