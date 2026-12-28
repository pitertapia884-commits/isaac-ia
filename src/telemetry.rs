use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActiveItem {
    pub id: i32,
    pub charge: i32,
    pub battery: i32,
    pub subcharge: i32,
    pub max: i32,
    pub timed: bool,
    pub special: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PocketItem {
    pub id: i32,
    pub kind: i32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CollectibleCount {
    pub id: i32,
    pub count: i32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerSnapshot {
    pub ptr: u32,
    pub dead: bool,
    #[serde(rename = "type")]
    pub character_type: i32,
    pub bombs: i32,
    pub golden_bomb: bool,
    pub damage_cooldown: i32,
    pub actives: Vec<Option<ActiveItem>>,
    pub pockets: Vec<Option<PocketItem>>,
    pub trinkets: [i32; 2],
    pub collectible_counts: Vec<CollectibleCount>,
    pub collectibles: i32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EntityPosition {
    pub x: f32,
    pub y: f32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EntitySnapshot {
    pub ptr: u32,
    #[serde(rename = "type")]
    pub entity_type: i32,
    pub variant: i32,
    pub subtype: i32,
    pub position: EntityPosition,
    pub screen_position: Option<EntityPosition>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunSnapshot {
    pub game: u32,
    pub players: Vec<PlayerSnapshot>,
    #[serde(default)]
    pub entities: Vec<EntitySnapshot>,
    #[serde(default)]
    pub entity_read_status: String,
    pub frame: u32,
    pub shake: i32,
    pub pause: u32,
}
