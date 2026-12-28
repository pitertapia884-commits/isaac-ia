use serde::{Deserialize, Serialize};
use std::collections::HashSet;

/// Versioned, source-backed reference data used by the decision layer.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KnowledgeBase {
    pub schema_version: u32,
    pub target_game: String,
    pub source_snapshot: String,
    pub items: Vec<ItemRecord>,
    pub synergies: Vec<SynergyRecord>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ItemRecord {
    pub id: u32,
    pub kind: String,
    pub name: String,
    pub dlc: String,
    pub quality: Option<u8>,
    pub description: String,
    pub unlock_requirement: Option<String>,
    pub effects: Vec<String>,
    pub stat_changes: Vec<StatChange>,
    pub sources: Vec<SourceReference>,
    pub confidence: String,
    pub live_port_verified: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StatChange {
    pub stat: String,
    pub operation: String,
    pub value: f64,
    pub unit: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceReference {
    pub name: String,
    pub url: String,
    pub scope: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SynergyRecord {
    pub id: String,
    pub participants: Vec<SynergyParticipant>,
    pub description: String,
    pub conditions: Vec<String>,
    pub sources: Vec<SourceReference>,
    pub confidence: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SynergyParticipant {
    pub kind: String,
    pub id: Option<u32>,
    pub name: String,
}

impl KnowledgeBase {
    /// Parse a knowledge file and reject structurally incomplete or ambiguous data.
    pub fn from_json(json: &str) -> Result<Self, String> {
        let database: Self = serde_json::from_str(json)
            .map_err(|error| format!("invalid knowledge JSON: {error}"))?;
        database.validate()?;
        Ok(database)
    }

    pub fn validate(&self) -> Result<(), String> {
        if self.schema_version == 0 {
            return Err("schemaVersion must be greater than zero".into());
        }
        if self.target_game.trim().is_empty() || self.source_snapshot.trim().is_empty() {
            return Err("targetGame and sourceSnapshot are required".into());
        }

        let mut item_keys = HashSet::new();
        for item in &self.items {
            if item.id == 0 || item.kind.trim().is_empty() || item.name.trim().is_empty() {
                return Err("every item needs a positive ID, kind, and name".into());
            }
            if !item_keys.insert((item.kind.as_str(), item.id)) {
                return Err(format!("duplicate item key: {}:{}", item.kind, item.id));
            }
            if item.description.trim().is_empty() || item.effects.is_empty() {
                return Err(format!(
                    "{} must include a description and at least one effect tag",
                    item.name
                ));
            }
            if item.quality.is_some_and(|quality| quality > 4) {
                return Err(format!(
                    "{} has an invalid quality (expected 0..=4)",
                    item.name
                ));
            }
            if item
                .stat_changes
                .iter()
                .any(|change| change.stat.trim().is_empty() || !change.value.is_finite())
            {
                return Err(format!("{} contains an invalid stat change", item.name));
            }
            validate_sources(&item.sources, &item.name)?;
        }

        let mut synergy_ids = HashSet::new();
        for synergy in &self.synergies {
            if synergy.id.trim().is_empty() || !synergy_ids.insert(synergy.id.as_str()) {
                return Err(format!("missing or duplicate synergy ID: {}", synergy.id));
            }
            if synergy.participants.len() < 2 || synergy.description.trim().is_empty() {
                return Err(format!(
                    "{} needs at least two participants and a description",
                    synergy.id
                ));
            }
            for participant in &synergy.participants {
                if participant.kind.trim().is_empty() || participant.name.trim().is_empty() {
                    return Err(format!("{} contains an incomplete participant", synergy.id));
                }
                if participant
                    .id
                    .is_some_and(|id| !item_keys.contains(&(participant.kind.as_str(), id)))
                {
                    return Err(format!(
                        "{} references an unknown participant ID",
                        synergy.id
                    ));
                }
            }
            validate_sources(&synergy.sources, &synergy.id)?;
        }

        Ok(())
    }

    pub fn collectible(&self, id: u32) -> Option<&ItemRecord> {
        self.items
            .iter()
            .find(|item| item.kind == "collectible" && item.id == id)
    }

    pub fn items_with_effect(&self, effect: &str) -> Vec<&ItemRecord> {
        self.items
            .iter()
            .filter(|item| item.effects.iter().any(|tag| tag == effect))
            .collect()
    }

    pub fn synergies_for_item(&self, id: u32) -> Vec<&SynergyRecord> {
        self.synergies
            .iter()
            .filter(|synergy| {
                synergy
                    .participants
                    .iter()
                    .any(|participant| participant.id == Some(id))
            })
            .collect()
    }

    pub fn search_name(&self, query: &str) -> Vec<&ItemRecord> {
        let query = query.trim().to_lowercase();
        if query.is_empty() {
            return Vec::new();
        }
        self.items
            .iter()
            .filter(|item| item.name.to_lowercase().contains(&query))
            .collect()
    }
}

fn validate_sources(sources: &[SourceReference], record_name: &str) -> Result<(), String> {
    if sources.is_empty()
        || sources
            .iter()
            .any(|source| source.name.trim().is_empty() || !source.url.starts_with("https://"))
    {
        return Err(format!(
            "{record_name} needs at least one named HTTPS source"
        ));
    }
    Ok(())
}
