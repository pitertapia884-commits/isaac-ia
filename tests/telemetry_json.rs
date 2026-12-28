use isaac_ia::telemetry::{
    ActiveItem, CollectibleCount, EntityPosition, EntitySnapshot, PlayerSnapshot, PocketItem,
    RunSnapshot,
};

#[test]
fn telemetry_json_round_trip() {
    let snapshot = RunSnapshot {
        game: 1234,
        players: vec![PlayerSnapshot {
            ptr: 5678,
            dead: false,
            character_type: 0,
            bombs: 5,
            golden_bomb: false,
            damage_cooldown: 0,
            actives: vec![
                Some(ActiveItem {
                    id: 105,
                    charge: 3,
                    battery: 0,
                    subcharge: 0,
                    max: 6,
                    timed: false,
                    special: false,
                }),
                None,
            ],
            pockets: vec![Some(PocketItem { id: 42, kind: 1 }), None],
            trinkets: [12, 0],
            collectible_counts: vec![
                CollectibleCount { id: 1, count: 7 },
                CollectibleCount { id: 7, count: 1 },
            ],
            collectibles: 8,
        }],
        entities: vec![EntitySnapshot {
            ptr: 0x9000,
            entity_type: 10,
            variant: 2,
            subtype: 0,
            position: EntityPosition { x: 620.0, y: 270.0 },
            screen_position: Some(EntityPosition { x: 520.0, y: 220.0 }),
        }],
        entity_read_status: "available".into(),
        frame: 604,
        shake: 0,
        pause: 0,
    };

    let json = serde_json::to_string(&snapshot).unwrap();
    let decoded: RunSnapshot = serde_json::from_str(&json).unwrap();

    assert_eq!(decoded, snapshot);
    assert!(json.contains("\"type\":0"));
    assert!(json.contains("\"goldenBomb\":false"));
}
