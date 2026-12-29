use serde::{Deserialize, Serialize};
use std::collections::HashSet;

/// Separate, versioned knowledge about hostile entities. Candidate facts remain
/// pending until checked against the exact target build and the live web port.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EnemyKnowledgeBase {
    pub schema_version: u32,
    pub target_build: String,
    pub source_snapshot: String,
    pub entities: Vec<EnemyRecord>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EnemyRecord {
    pub entity_key: String,
    pub name: String,
    pub category: String,
    pub game_entity_id: Option<String>,
    pub variants: Vec<String>,
    pub behavior_summary: Option<String>,
    pub movement_patterns: Vec<String>,
    pub attack_patterns: Vec<AttackPattern>,
    pub phases: Vec<BossPhase>,
    pub vulnerabilities: Vec<String>,
    pub resistances: Vec<String>,
    pub sources: Vec<EnemySource>,
    pub verification_status: String,
    pub target_build_verified: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AttackPattern {
    pub name: String,
    pub telegraph: Option<String>,
    pub behavior: Option<String>,
    pub danger_area: Option<String>,
    pub counterplay: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BossPhase {
    pub name: String,
    pub trigger: Option<String>,
    pub observable_cues: Vec<String>,
    pub attacks: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EnemySource {
    pub name: String,
    pub url: String,
    pub revision_id: Option<String>,
    pub license: String,
    pub scope: String,
}

impl EnemyKnowledgeBase {
    pub fn from_json(json: &str) -> Result<Self, String> {
        let database: Self = serde_json::from_str(json)
            .map_err(|error| format!("invalid enemy knowledge JSON: {error}"))?;
        database.validate()?;
        Ok(database)
    }

    pub fn validate(&self) -> Result<(), String> {
        if self.schema_version == 0 || self.target_build.trim().is_empty() {
            return Err("schemaVersion and targetBuild are required".into());
        }
        if self.source_snapshot.trim().is_empty() {
            return Err("sourceSnapshot is required".into());
        }
        let mut keys = HashSet::new();
        let mut ids = HashSet::new();
        for entity in &self.entities {
            if entity.entity_key.trim().is_empty() || entity.name.trim().is_empty() {
                return Err("every enemy needs an entityKey and name".into());
            }
            if !keys.insert(entity.entity_key.as_str()) {
                return Err(format!("duplicate enemy key: {}", entity.entity_key));
            }
            if !matches!(
                entity.category.as_str(),
                "monster" | "champion" | "boss" | "mini_boss" | "unknown"
            ) {
                return Err(format!("{} has an unsupported category", entity.name));
            }
            if let Some(id) = entity.game_entity_id.as_deref() {
                if !ids.insert((entity.category.as_str(), id)) {
                    return Err(format!(
                        "duplicate enemy game ID: {}:{}",
                        entity.category, id
                    ));
                }
            }
            if entity.target_build_verified && entity.verification_status != "verified" {
                return Err(format!(
                    "{} cannot be build-verified while status is not verified",
                    entity.name
                ));
            }
            if entity.verification_status == "verified"
                && entity
                    .behavior_summary
                    .as_deref()
                    .unwrap_or("")
                    .trim()
                    .is_empty()
            {
                return Err(format!(
                    "{} is verified but has no behavior summary",
                    entity.name
                ));
            }
            for pattern in &entity.attack_patterns {
                if pattern.name.trim().is_empty() {
                    return Err(format!(
                        "{} contains an unnamed attack pattern",
                        entity.name
                    ));
                }
            }
            for phase in &entity.phases {
                if phase.name.trim().is_empty() {
                    return Err(format!("{} contains an unnamed boss phase", entity.name));
                }
            }
            if entity.sources.is_empty()
                || entity.sources.iter().any(|source| {
                    source.name.trim().is_empty()
                        || !source.url.starts_with("https://")
                        || source.license.trim().is_empty()
                        || source.scope.trim().is_empty()
                })
            {
                return Err(format!(
                    "{} needs complete HTTPS source and license provenance",
                    entity.name
                ));
            }
        }
        Ok(())
    }

    pub fn search_name(&self, query: &str) -> Vec<&EnemyRecord> {
        let query = query.trim().to_lowercase();
        if query.is_empty() {
            return Vec::new();
        }
        self.entities
            .iter()
            .filter(|entity| entity.name.to_lowercase().contains(&query))
            .collect()
    }

    pub fn verified_entities(&self) -> Vec<&EnemyRecord> {
        self.entities
            .iter()
            .filter(|entity| {
                entity.target_build_verified && entity.verification_status == "verified"
            })
            .collect()
    }
}
