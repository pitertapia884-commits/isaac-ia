use crate::agent::{
    Agent, Decision, DoorObservation, GameObservation, PickupObservation, Position,
    RoomObservation, RunResult, ThreatObservation,
};
use crate::telemetry::{EntitySnapshot, RunSnapshot};

fn screen_position(entity: &EntitySnapshot) -> Option<Position> {
    entity.screen_position.as_ref().map(|position| Position {
        x: position.x,
        y: position.y,
    })
}

/// Converts verified browser telemetry into the agent's common observation model.
/// Entity type/variant/subtype and world position come from the live port's
/// recovered render layout. Missing or invalid telemetry remains unknown.
pub fn snapshot_to_observation(snapshot: &RunSnapshot, character: &str) -> GameObservation {
    let player = snapshot.players.first();
    let alive = player.map(|value| !value.dead).unwrap_or(true);
    let result = if player.is_some_and(|value| value.dead) {
        RunResult::Lost
    } else {
        RunResult::InProgress
    };

    let player_position = snapshot
        .entities
        .iter()
        .find(|entity| entity.entity_type == 1)
        .and_then(screen_position);

    let room = if snapshot.entity_read_status == "available" {
        let threats: Vec<ThreatObservation> = snapshot
            .entities
            .iter()
            .filter(|entity| entity.entity_type == 9 || entity.entity_type == 10)
            .filter_map(|entity| {
                Some(ThreatObservation {
                    position: screen_position(entity)?,
                    velocity: None,
                    is_projectile: entity.entity_type == 9,
                    dangerous: true,
                })
            })
            .collect();
        let pickups: Vec<PickupObservation> = snapshot
            .entities
            .iter()
            .filter(|entity| entity.entity_type == 5)
            .filter_map(|entity| {
                Some(PickupObservation {
                    position: screen_position(entity)?,
                    collectible_id: None,
                    useful: true,
                    reachable: true,
                })
            })
            .collect();
        let has_enemy = snapshot
            .entities
            .iter()
            .any(|entity| entity.entity_type == 10);
        Some(RoomObservation {
            clear: Some(!has_enemy),
            boss_room: false,
            floor: None,
            threats,
            pickups,
            doors: Vec::<DoorObservation>::new(),
        })
    } else {
        None
    };

    GameObservation {
        frame: snapshot.frame,
        character: character.to_owned(),
        alive,
        result,
        player_position,
        health_units: None,
        room,
        active_item: player.and_then(|value| value.actives.iter().flatten().next().cloned()),
        // Collectible vector offsets still need independent ID verification.
        inventory_ids: Vec::new(),
    }
}

/// One complete read -> decide step for the browser integration layer.
pub fn observe_and_decide(agent: &mut Agent, snapshot: &RunSnapshot) -> Decision {
    let observation = snapshot_to_observation(snapshot, &agent.mission().character);
    agent.step(&observation)
}
