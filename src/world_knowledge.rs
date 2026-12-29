use serde::{Deserialize, Serialize};
use std::collections::HashSet;

/// Versioned factual knowledge about stages, floors, room types and generation.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldKnowledgeBase {
    pub schema_version: u32,
    pub target_build: String,
    pub source_snapshot: String,
    pub stages: Vec<StageRecord>,
    pub room_types: Vec<RoomTypeRecord>,
    pub generation_rules: Vec<GenerationRuleRecord>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StageRecord {
    pub stage_key: String,
    pub name: String,
    pub chapter: Option<String>,
    pub floor_order: Option<u8>,
    pub route: Option<String>,
    pub variants: Vec<String>,
    pub theme: Option<String>,
    pub description: Option<String>,
    pub visual_cues: Vec<String>,
    pub environmental_hazards: Vec<String>,
    pub typical_enemies: Vec<String>,
    pub possible_bosses: Vec<String>,
    pub sources: Vec<WorldSource>,
    pub verification_status: String,
    pub target_build_verified: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RoomTypeRecord {
    pub room_key: String,
    pub name: String,
    pub room_category: String,
    pub description: Option<String>,
    pub visual_cues: Vec<String>,
    pub hazards: Vec<String>,
    pub availability_rules: Option<String>,
    pub sources: Vec<WorldSource>,
    pub verification_status: String,
    pub target_build_verified: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GenerationRuleRecord {
    pub rule_key: String,
    pub description: String,
    pub applies_to: Vec<String>,
    pub sources: Vec<WorldSource>,
    pub verification_status: String,
    pub target_build_verified: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldSource {
    pub name: String,
    pub url: String,
    pub revision_id: Option<String>,
    pub license: String,
    pub scope: String,
}

impl WorldKnowledgeBase {
    pub fn from_json(json: &str) -> Result<Self, String> {
        let database: Self = serde_json::from_str(json)
            .map_err(|error| format!("invalid world knowledge JSON: {error}"))?;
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

        let mut stage_keys = HashSet::new();
        for stage in &self.stages {
            if stage.stage_key.trim().is_empty() || stage.name.trim().is_empty() {
                return Err("every stage needs a stageKey and name".into());
            }
            if !stage_keys.insert(stage.stage_key.as_str()) {
                return Err(format!("duplicate stage key: {}", stage.stage_key));
            }
            validate_status(
                &stage.name,
                &stage.verification_status,
                stage.target_build_verified,
            )?;
            if stage.verification_status == "verified"
                && stage.description.as_deref().unwrap_or("").trim().is_empty()
            {
                return Err(format!("{} is verified but has no description", stage.name));
            }
            validate_sources(&stage.name, &stage.sources)?;
        }

        let mut room_keys = HashSet::new();
        for room in &self.room_types {
            if room.room_key.trim().is_empty() || room.name.trim().is_empty() {
                return Err("every room type needs a roomKey and name".into());
            }
            if !room_keys.insert(room.room_key.as_str()) {
                return Err(format!("duplicate room key: {}", room.room_key));
            }
            if !matches!(
                room.room_category.as_str(),
                "normal" | "special" | "secret" | "boss" | "unknown"
            ) {
                return Err(format!("{} has an unsupported room category", room.name));
            }
            validate_status(
                &room.name,
                &room.verification_status,
                room.target_build_verified,
            )?;
            validate_sources(&room.name, &room.sources)?;
        }

        let mut rule_keys = HashSet::new();
        for rule in &self.generation_rules {
            if rule.rule_key.trim().is_empty() || rule.description.trim().is_empty() {
                return Err("every generation rule needs a ruleKey and description".into());
            }
            if !rule_keys.insert(rule.rule_key.as_str()) {
                return Err(format!("duplicate generation rule key: {}", rule.rule_key));
            }
            validate_status(
                &rule.rule_key,
                &rule.verification_status,
                rule.target_build_verified,
            )?;
            validate_sources(&rule.rule_key, &rule.sources)?;
        }
        Ok(())
    }

    pub fn search_stage(&self, query: &str) -> Vec<&StageRecord> {
        let query = query.trim().to_lowercase();
        if query.is_empty() {
            return Vec::new();
        }
        self.stages
            .iter()
            .filter(|stage| stage.name.to_lowercase().contains(&query))
            .collect()
    }

    pub fn verified_stages(&self) -> Vec<&StageRecord> {
        self.stages
            .iter()
            .filter(|stage| {
                stage.target_build_verified && stage.verification_status == "verified"
            })
            .collect()
    }
}

fn validate_status(name: &str, status: &str, target_build_verified: bool) -> Result<(), String> {
    if !matches!(status, "pending" | "verified" | "conflicting") {
        return Err(format!("{name} has an unsupported verification status"));
    }
    if target_build_verified && status != "verified" {
        return Err(format!(
            "{name} cannot be build-verified while status is not verified"
        ));
    }
    Ok(())
}

fn validate_sources(name: &str, sources: &[WorldSource]) -> Result<(), String> {
    if sources.is_empty()
        || sources.iter().any(|source| {
            source.name.trim().is_empty()
                || !source.url.starts_with("https://")
                || source.license.trim().is_empty()
                || source.scope.trim().is_empty()
        })
    {
        return Err(format!(
            "{name} needs complete HTTPS source and license provenance"
        ));
    }
    Ok(())
}
