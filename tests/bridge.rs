use isaac_ia::agent::{Agent, Mission, RunResult, VictoryGoal};
use isaac_ia::bridge::{observe_and_decide, snapshot_to_observation};
use isaac_ia::telemetry::{ActiveItem, PlayerSnapshot, RunSnapshot};

fn player(dead: bool) -> PlayerSnapshot {
    PlayerSnapshot {
        ptr: 0x4000,
        dead,
        character_type: 4,
        bombs: 2,
        golden_bomb: false,
        damage_cooldown: 0,
        actives: vec![
            Some(ActiveItem {
                id: 36,
                charge: 0,
                battery: 0,
                subcharge: 0,
                max: 0,
                timed: false,
                special: false,
            }),
            None,
            None,
            None,
        ],
        pockets: vec![None; 4],
        trinkets: [0, 0],
        collectible_counts: vec![],
        collectibles: 0,
    }
}

fn snapshot(dead: bool) -> RunSnapshot {
    RunSnapshot {
        game: 0x2000,
        players: vec![player(dead)],
        frame: 1234,
        shake: 0,
        pause: 0,
    }
}

#[test]
fn bridge_maps_known_telemetry_and_keeps_unverified_fields_unknown() {
    let observation = snapshot_to_observation(&snapshot(false), "???");

    assert_eq!(observation.frame, 1234);
    assert_eq!(observation.character, "???");
    assert!(observation.alive);
    assert_eq!(observation.result, RunResult::InProgress);
    assert_eq!(observation.active_item.unwrap().id, 36);
    assert_eq!(observation.player_position, None);
    assert_eq!(observation.health_units, None);
    assert_eq!(observation.room, None);
    assert!(observation.inventory_ids.is_empty());
}

#[test]
fn bridge_marks_a_confirmed_dead_player_as_a_lost_run() {
    let observation = snapshot_to_observation(&snapshot(true), "???");
    assert!(!observation.alive);
    assert_eq!(observation.result, RunResult::Lost);
}

#[test]
fn bridge_runs_one_agent_decision_from_a_browser_snapshot() {
    let mission = Mission {
        character: "???".into(),
        goal: VictoryGoal::MegaSatan,
    };
    let mut agent = Agent::new(mission);
    let decision = observe_and_decide(&mut agent, &snapshot(false));
    assert_eq!(decision.frame, 1234);
    assert_eq!(agent.experiences().len(), 0);
}
