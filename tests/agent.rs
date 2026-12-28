use isaac_ia::agent::{
    Action, Agent, DoorKind, DoorObservation, ExperienceOutcome, GameObservation, Mission,
    PickupObservation, Position, RoomObservation, RunResult, StrategicGoal, ThreatObservation,
    VictoryGoal,
};

fn mission() -> Mission {
    Mission {
        character: "Isaac".into(),
        goal: VictoryGoal::MegaSatan,
    }
}

fn observation(frame: u32) -> GameObservation {
    GameObservation {
        frame,
        character: "Isaac".into(),
        alive: true,
        result: RunResult::InProgress,
        player_position: Some(Position { x: 100.0, y: 100.0 }),
        health_units: Some(6),
        room: Some(RoomObservation {
            clear: Some(true),
            boss_room: false,
            floor: Some(1),
            threats: vec![],
            pickups: vec![],
            doors: vec![],
        }),
        active_item: None,
        inventory_ids: vec![],
    }
}

#[test]
fn agent_waits_when_room_observation_is_missing() {
    let mut agent = Agent::new(mission());
    let mut state = observation(10);
    state.room = None;
    let decision = agent.step(&state);
    assert_eq!(decision.goal, StrategicGoal::WaitForReliableObservation);
    assert_eq!(decision.action, Action::ObserveAgain);
}

#[test]
fn agent_prioritizes_dodging_a_dangerous_projectile() {
    let mut agent = Agent::new(mission());
    let mut state = observation(20);
    state
        .room
        .as_mut()
        .unwrap()
        .threats
        .push(ThreatObservation {
            position: Position { x: 120.0, y: 100.0 },
            velocity: None,
            is_projectile: true,
            dangerous: true,
        });
    let decision = agent.step(&state);
    assert_eq!(decision.goal, StrategicGoal::Survive);
    assert_eq!(
        decision.action,
        Action::MoveAwayFrom(Position { x: 120.0, y: 100.0 })
    );
}

#[test]
fn agent_attacks_a_detected_enemy() {
    let mut agent = Agent::new(mission());
    let mut state = observation(30);
    state
        .room
        .as_mut()
        .unwrap()
        .threats
        .push(ThreatObservation {
            position: Position { x: 140.0, y: 80.0 },
            velocity: None,
            is_projectile: false,
            dangerous: true,
        });
    let decision = agent.step(&state);
    assert_eq!(decision.goal, StrategicGoal::ClearRoom);
    assert_eq!(
        decision.action,
        Action::FireToward(Position { x: 140.0, y: 80.0 })
    );
}

#[test]
fn agent_collects_a_useful_pickup_after_clearing_the_room() {
    let mut agent = Agent::new(mission());
    let mut state = observation(40);
    state
        .room
        .as_mut()
        .unwrap()
        .pickups
        .push(PickupObservation {
            position: Position { x: 80.0, y: 90.0 },
            collectible_id: Some(1),
            useful: true,
            reachable: true,
        });
    let decision = agent.step(&state);
    assert_eq!(decision.goal, StrategicGoal::CollectUsefulPickup);
    assert!(matches!(decision.action, Action::CollectPickup(_)));
}

#[test]
fn agent_uses_a_goal_directed_open_door() {
    let mut agent = Agent::new(mission());
    let mut state = observation(50);
    state
        .room
        .as_mut()
        .unwrap()
        .doors
        .push(DoorObservation {
            position: Position { x: 200.0, y: 100.0 },
            kind: DoorKind::Normal,
            open: true,
            leads_toward_goal: Some(true),
        });
    let decision = agent.step(&state);
    assert_eq!(decision.goal, StrategicGoal::ReachMissionTarget);
    assert!(matches!(decision.action, Action::EnterDoor(_)));
}

#[test]
fn agent_records_damage_as_an_outcome_of_the_previous_decision() {
    let mut agent = Agent::new(mission());
    agent.step(&observation(60));
    let mut second = observation(90);
    second.health_units = Some(4);
    agent.step(&second);
    assert_eq!(agent.experiences().len(), 1);
    assert_eq!(
        agent.experiences()[0].outcome,
        ExperienceOutcome::TookDamage
    );
}

#[test]
fn agent_stops_after_a_terminal_result() {
    let mut agent = Agent::new(mission());
    let mut state = observation(100);
    state.result = RunResult::Won;
    let decision = agent.step(&state);
    assert_eq!(decision.goal, StrategicGoal::VerifyOutcome);
    assert_eq!(decision.action, Action::Wait);
}
