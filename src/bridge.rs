use crate::agent::{Agent, Decision, GameObservation, RunResult};
use crate::telemetry::RunSnapshot;

/// Converts verified browser telemetry into the agent's common observation model.
///
/// Unknown fields deliberately remain None. The current port telemetry does not
/// yet validate player coordinates, health, room contents, or collectible IDs.
pub fn snapshot_to_observation(snapshot: &RunSnapshot, character: &str) -> GameObservation {
    let player = snapshot.players.first();
    let alive = player.map(|value| !value.dead).unwrap_or(true);
    let result = if player.is_some_and(|value| value.dead) {
        RunResult::Lost
    } else {
        RunResult::InProgress
    };

    GameObservation {
        frame: snapshot.frame,
        character: character.to_owned(),
        alive,
        result,
        player_position: None,
        health_units: None,
        room: None,
        active_item: player.and_then(|value| value.actives.iter().flatten().next().cloned()),
        // The vector offsets are not yet proven to be game collectible IDs.
        inventory_ids: Vec::new(),
    }
}

/// One complete read -> decide step for the browser integration layer.
pub fn observe_and_decide(agent: &mut Agent, snapshot: &RunSnapshot) -> Decision {
    let observation = snapshot_to_observation(snapshot, &agent.mission().character);
    agent.step(&observation)
}
