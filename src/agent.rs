use serde::{Deserialize, Serialize};

use crate::telemetry::ActiveItem;

/// A high-level instruction given by the user before a run.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Mission {
    pub character: String,
    pub goal: VictoryGoal,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VictoryGoal {
    Mom,
    Isaac,
    Satan,
    BlueBaby,
    TheLamb,
    MegaSatan,
    Delirium,
    Mother,
    Beast,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RunResult {
    InProgress,
    Won,
    Lost,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Position {
    pub x: f32,
    pub y: f32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ThreatObservation {
    pub position: Position,
    pub velocity: Option<Position>,
    pub is_projectile: bool,
    pub dangerous: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PickupObservation {
    pub position: Position,
    pub collectible_id: Option<u32>,
    pub useful: bool,
    pub reachable: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DoorKind {
    Normal,
    Boss,
    Treasure,
    Shop,
    Angel,
    Devil,
    Secret,
    Unknown,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DoorObservation {
    pub position: Position,
    pub kind: DoorKind,
    pub open: bool,
    pub leads_toward_goal: Option<bool>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RoomObservation {
    pub clear: Option<bool>,
    pub boss_room: bool,
    pub floor: Option<u32>,
    pub threats: Vec<ThreatObservation>,
    pub pickups: Vec<PickupObservation>,
    pub doors: Vec<DoorObservation>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameObservation {
    pub frame: u32,
    pub character: String,
    pub alive: bool,
    pub result: RunResult,
    pub player_position: Option<Position>,
    pub health_units: Option<u32>,
    pub room: Option<RoomObservation>,
    pub active_item: Option<ActiveItem>,
    pub inventory_ids: Vec<u32>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum StrategicGoal {
    Survive,
    ClearRoom,
    CollectUsefulPickup,
    ReachMissionTarget,
    VerifyOutcome,
    WaitForReliableObservation,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", tag = "type", content = "value")]
pub enum Action {
    Wait,
    ObserveAgain,
    MoveToward(Position),
    MoveAwayFrom(Position),
    FireToward(Position),
    EnterDoor(Position),
    CollectPickup(Position),
    UseActiveItem,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Decision {
    pub frame: u32,
    pub goal: StrategicGoal,
    pub action: Action,
    pub reason: String,
    pub confidence: f32,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ExperienceRecord {
    pub frame: u32,
    pub action: String,
    pub outcome: ExperienceOutcome,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ExperienceOutcome {
    NoHealthChange,
    TookDamage,
    RunWon,
    RunLost,
}

/// First executable decision engine. It is independent from browser input and
/// visual capture so adapters can evolve without changing the policy layer.
#[derive(Debug, Clone)]
pub struct Agent {
    mission: Mission,
    previous_health: Option<u32>,
    previous_frame: Option<u32>,
    previous_action: Option<String>,
    experiences: Vec<ExperienceRecord>,
}

impl Agent {
    pub fn new(mission: Mission) -> Self {
        Self {
            mission,
            previous_health: None,
            previous_frame: None,
            previous_action: None,
            experiences: Vec::new(),
        }
    }

    pub fn mission(&self) -> &Mission {
        &self.mission
    }

    pub fn experiences(&self) -> &[ExperienceRecord] {
        &self.experiences
    }

    /// Evaluate the previous action and produce the next high-level decision.
    pub fn step(&mut self, observation: &GameObservation) -> Decision {
        self.evaluate_previous_observation(observation);
        let decision = self.decide(observation);
        self.previous_frame = Some(observation.frame);
        self.previous_health = observation.health_units;
        self.previous_action = Some(format!("{:?}", decision.action));
        decision
    }

    fn evaluate_previous_observation(&mut self, observation: &GameObservation) {
        let (Some(frame), Some(action)) = (self.previous_frame, self.previous_action.take()) else {
            return;
        };

        let outcome = match observation.result {
            RunResult::Won => ExperienceOutcome::RunWon,
            RunResult::Lost => ExperienceOutcome::RunLost,
            RunResult::InProgress => match (self.previous_health, observation.health_units) {
                (Some(previous), Some(current)) if current < previous => {
                    ExperienceOutcome::TookDamage
                }
                _ => ExperienceOutcome::NoHealthChange,
            },
        };

        self.experiences.push(ExperienceRecord {
            frame,
            action,
            outcome,
        });
    }

    fn decide(&self, observation: &GameObservation) -> Decision {
        if observation.result != RunResult::InProgress || !observation.alive {
            return self.decision(
                observation.frame,
                StrategicGoal::VerifyOutcome,
                Action::Wait,
                "La partida terminó; no se deben emitir más acciones.",
                1.0,
            );
        }

        let Some(room) = observation.room.as_ref() else {
            return self.decision(
                observation.frame,
                StrategicGoal::WaitForReliableObservation,
                Action::ObserveAgain,
                "No hay datos fiables de la habitación; primero hay que observar.",
                1.0,
            );
        };

        if let Some(projectile) = room
            .threats
            .iter()
            .find(|threat| threat.is_projectile && threat.dangerous)
        {
            if observation.player_position.is_some() {
                return self.decision(
                    observation.frame,
                    StrategicGoal::Survive,
                    Action::MoveAwayFrom(projectile.position),
                    "Hay un proyectil peligroso identificado; priorizar la evasión.",
                    0.75,
                );
            }
        }

        if let Some(enemy) = room.threats.iter().find(|threat| !threat.is_projectile) {
            return self.decision(
                observation.frame,
                StrategicGoal::ClearRoom,
                Action::FireToward(enemy.position),
                "Hay una amenaza identificada; atacar antes de avanzar.",
                0.65,
            );
        }

        if room.clear == Some(false) {
            return self.decision(
                observation.frame,
                StrategicGoal::WaitForReliableObservation,
                Action::ObserveAgain,
                "La habitación no está despejada, pero no se detectaron amenazas; actualizar percepción.",
                0.9,
            );
        }

        if room.clear == Some(true) {
            if let Some(pickup) = room
                .pickups
                .iter()
                .find(|pickup| pickup.useful && pickup.reachable)
            {
                return self.decision(
                    observation.frame,
                    StrategicGoal::CollectUsefulPickup,
                    Action::CollectPickup(pickup.position),
                    "La habitación está despejada y hay un objeto útil alcanzable.",
                    0.7,
                );
            }

            let door = room
                .doors
                .iter()
                .find(|door| door.open && door.leads_toward_goal == Some(true))
                .or_else(|| {
                    room.doors
                        .iter()
                        .find(|door| door.open && door.kind == DoorKind::Boss)
                })
                .or_else(|| room.doors.iter().find(|door| door.open));

            if let Some(door) = door {
                return self.decision(
                    observation.frame,
                    StrategicGoal::ReachMissionTarget,
                    Action::EnterDoor(door.position),
                    "Elegir una salida abierta que avance hacia el objetivo de la misión.",
                    if door.leads_toward_goal == Some(true) {
                        0.6
                    } else {
                        0.4
                    },
                );
            }
        }

        self.decision(
            observation.frame,
            StrategicGoal::WaitForReliableObservation,
            Action::ObserveAgain,
            "La información disponible no basta para elegir una acción segura.",
            0.5,
        )
    }

    fn decision(
        &self,
        frame: u32,
        goal: StrategicGoal,
        action: Action,
        reason: &str,
        confidence: f32,
    ) -> Decision {
        Decision {
            frame,
            goal,
            action,
            reason: reason.to_owned(),
            confidence,
        }
    }
}
