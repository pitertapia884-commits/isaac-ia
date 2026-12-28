use isaac_ia::agent::{Agent, Mission, RunResult, VictoryGoal};
use isaac_ia::bridge::{observe_and_decide, snapshot_to_observation};
use isaac_ia::telemetry::{
    ActiveItem, EntityPosition, EntitySnapshot, PlayerSnapshot, RunSnapshot,
};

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
        entities: vec![],
        entity_read_status: "unavailable".into(),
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

#[test]
fn bridge_maps_player_enemy_projectile_and_pickup_entities() {
    let mut sample = snapshot(false);
    sample.entity_read_status = "available".into();
    sample.entities = vec![
        EntitySnapshot {
            ptr: 0x9000,
            entity_type: 1,
            variant: 0,
            subtype: 0,
            position: EntityPosition { x: 480.0, y: 270.0 },
            screen_position: Some(EntityPosition { x: 480.0, y: 270.0 }),
        },
        EntitySnapshot {
            ptr: 0xa000,
            entity_type: 10,
            variant: 2,
            subtype: 0,
            position: EntityPosition { x: 620.0, y: 270.0 },
            screen_position: Some(EntityPosition { x: 620.0, y: 270.0 }),
        },
        EntitySnapshot {
            ptr: 0xb000,
            entity_type: 9,
            variant: 0,
            subtype: 0,
            position: EntityPosition { x: 450.0, y: 250.0 },
            screen_position: Some(EntityPosition { x: 450.0, y: 250.0 }),
        },
        EntitySnapshot {
            ptr: 0xc000,
            entity_type: 5,
            variant: 100,
            subtype: 1,
            position: EntityPosition { x: 520.0, y: 300.0 },
            screen_position: Some(EntityPosition { x: 520.0, y: 300.0 }),
        },
    ];

    let observation = snapshot_to_observation(&sample, "Isaac");
    assert_eq!(
        observation.player_position,
        Some(isaac_ia::agent::Position { x: 480.0, y: 270.0 })
    );
    let room = observation.room.unwrap();
    assert_eq!(room.clear, Some(false));
    assert_eq!(room.threats.len(), 2);
    assert!(room.threats.iter().any(|threat| threat.is_projectile));
    assert!(room.threats.iter().any(|threat| !threat.is_projectile));
    assert_eq!(room.pickups.len(), 1);
    assert_eq!(room.pickups[0].position.x, 520.0);
}
