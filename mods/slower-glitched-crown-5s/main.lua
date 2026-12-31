local MOD_NAME = "Slower Glitched Crown — 5 seconds"
local VERSION = "0.1.0"

local mod = RegisterMod(MOD_NAME, 1)
local CycleTimer = include("cycle_timer")

local warnedGetterMissing = false
local warnedRemoverMissing = false
local reportedCycles = {}

local function log(message)
    Isaac.DebugString("[SGC5S] " .. message)
end

local function pickupKey(pickup)
    if pickup.InitSeed ~= nil then
        return tostring(pickup.InitSeed)
    end

    return tostring(pickup.Index or pickup)
end

mod:AddCallback(ModCallbacks.MC_POST_GAME_STARTED, function()
    log("loaded v" .. VERSION)
    log(
        "target interval: "
        .. CycleTimer.TARGET_SECONDS
        .. " seconds ("
        .. CycleTimer.TARGET_FRAMES
        .. " frames at "
        .. CycleTimer.FPS
        .. " updates/second)"
    )
    log("compatibility-probe phase: no pedestal behavior is changed yet")
end)

mod:AddCallback(ModCallbacks.MC_POST_NEW_ROOM, function()
    reportedCycles = {}
end)

mod:AddCallback(ModCallbacks.MC_POST_PICKUP_UPDATE, function(_, entity)
    if not entity or entity.Variant ~= PickupVariant.PICKUP_COLLECTIBLE then
        return
    end

    local pickup = entity:ToPickup()
    if not pickup or pickup.FrameCount < 30 or pickup.FrameCount % 30 ~= 0 then
        return
    end

    if warnedGetterMissing then
        return
    end

    local getterOk, getter = pcall(function()
        return pickup.GetCollectibleCycle
    end)

    if not getterOk or type(getter) ~= "function" then
        warnedGetterMissing = true
        log("EntityPickup:GetCollectibleCycle() is not exposed; no changes applied")
        return
    end

    local cycleOk, cycle = pcall(function()
        return pickup:GetCollectibleCycle()
    end)

    if not cycleOk then
        warnedGetterMissing = true
        log("GetCollectibleCycle() raised an error; no changes applied")
        return
    end

    if type(cycle) ~= "table" or #cycle == 0 then
        return
    end

    local key = pickupKey(pickup)
    if reportedCycles[key] then
        return
    end
    reportedCycles[key] = true

    local removerOk, remover = pcall(function()
        return pickup.RemoveCollectibleCycle
    end)
    local hasRemover = removerOk and type(remover) == "function"

    log("detected a cycling pedestal with " .. #cycle .. " item(s)")

    if not hasRemover and not warnedRemoverMissing then
        warnedRemoverMissing = true
        log("RemoveCollectibleCycle() is not exposed; leaving the vanilla cycle untouched")
    elseif hasRemover then
        log("both cycle methods appear available; takeover is not enabled in this probe build")
    end
end)
