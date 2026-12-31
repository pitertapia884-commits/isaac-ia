-- Shared timer logic for a 5-second cycle at 30 updates per second.
-- This module is ready to be connected once the pedestal takeover is safe.

local CycleTimer = {}

CycleTimer.FPS = 30
CycleTimer.TARGET_SECONDS = 5
CycleTimer.TARGET_FRAMES = CycleTimer.FPS * CycleTimer.TARGET_SECONDS

function CycleTimer.new()
    return {
        remainingFrames = CycleTimer.TARGET_FRAMES
    }
end

-- Returns true exactly once per TARGET_FRAMES calls.
function CycleTimer.tick(state)
    assert(type(state) == "table", "timer state must be a table")
    assert(type(state.remainingFrames) == "number", "timer state is missing remainingFrames")

    state.remainingFrames = state.remainingFrames - 1

    if state.remainingFrames <= 0 then
        state.remainingFrames = CycleTimer.TARGET_FRAMES
        return true
    end

    return false
end

return CycleTimer
