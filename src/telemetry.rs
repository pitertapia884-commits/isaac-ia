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
pub struct RunSnapshot {
    pub game: u32,
    pub players: Vec<PlayerSnapshot>,
    pub frame: u32,
    pub shake: i32,
    pub pause: u32,
}
