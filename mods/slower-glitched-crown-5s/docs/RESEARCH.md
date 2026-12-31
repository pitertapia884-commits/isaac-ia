# Glitched Crown slowdown research

Checked: 2026-12-31.

## Existing approaches

| Mod | Approach | Relevant finding |
| --- | --- | --- |
| [Slower Glitched Crown Reroll](https://steamcommunity.com/sharedfiles/filedetails/?id=2861846873) — Thicco Catto, 2022 | Uses !Cycling Items API | Describes slower pedestal cycling while leaving the rest of the mechanics vanilla. |
| [Glitched Crown Slower Reroll](https://steamcommunity.com/sharedfiles/filedetails/?id=2861846873) / Kotry's listing | Uses Cycling Items API | Another API-based approach; its listing says the cycle is slowed. |
| [Slower Glitched Crown (Fixed)](https://steamcommunity.com/sharedfiles/filedetails/?id=3655942363) — schoparks, 2026 | Rewritten “Phantom” display system | Changelog addresses shop prices, purchase mismatches, Diplopia/D-1, and pedestal state. User comments still report edge cases, so this is not a design to copy blindly. |
| [Slow Glitched Crown](https://steamcommunity.com/sharedfiles/filedetails/?id=3717540280) — 2026 | REPENTOGON cycle API | Exposes `SWITCH_FRAMES = 30` (~1 s); its description maps 60 frames to ~2 s. It uses `GetCollectibleCycle()` and `RemoveCollectibleCycle()`. Comments report four rather than five cycling items. |
| [Glitched Crown Respects Wait Time](https://steamcommunity.com/sharedfiles/filedetails/?id=3443106472) — 2025 | Fixes pickup wait/buffer behavior | Not a slowdown mod. Its description says Repentance+ already addressed the behavior unless REPENTOGON is used. |

The vanilla Repentance+ item reference describes Glitched Crown as cycling among five items at roughly 0.2 seconds per change. The one-second figure above is the default of a slowdown mod, not the unmodified item's interval.

## Browser-port compatibility

The port's public README says Steam Workshop mods run in the browser, including Lua mods, and that a mod can be imported as a ZIP from the game's MODS screen.

In the source snapshot inspected for this prototype:

- `scripts/recomp/rgon/rgon.lua` implements `EntityPickup:GetCollectibleCycle()`.
- The same file does not contain an implementation of `EntityPickup:RemoveCollectibleCycle()`.
- `scripts/recomp/rgon/test_layer.lua` verifies that Glitched Crown pedestals expose a non-empty cycle through the getter.

Source snapshot: [the-browsing-of-isaac](https://github.com/chiikabu/the-browsing-of-isaac), checked on 2026-12-31.

## Our timing

The target is 5 seconds per item change. At 30 updates per second:

`5 × 30 = 150 frames`.

This timer is implemented in `cycle_timer.lua`. It is not yet connected to item selection. The next implementation must preserve the game's actual pickup result, item pools, five-item cycle, shops/Devil Deals, chests, restock, D-1/Diplopia, room transitions, and Curse of the Blind behavior.
