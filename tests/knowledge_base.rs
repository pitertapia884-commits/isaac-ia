use isaac_ia::enemy_knowledge::EnemyKnowledgeBase;
use isaac_ia::knowledge::KnowledgeBase;
use isaac_ia::world_knowledge::WorldKnowledgeBase;

const STARTER_DATA: &str = include_str!("../knowledge/items.json");
const ENEMY_DATA: &str = include_str!("../knowledge/enemies.json");
const WORLD_DATA: &str = include_str!("../knowledge/world.json");

#[test]
fn starter_knowledge_loads_and_has_source_backed_records() {
    let database = KnowledgeBase::from_json(STARTER_DATA).unwrap();
    assert_eq!(database.items.len(), 6);
    assert_eq!(database.synergies.len(), 6);
    assert_eq!(database.collectible(1).unwrap().name, "The Sad Onion");
    assert_eq!(database.collectible(4).unwrap().name, "Cricket's Head");
    assert_eq!(database.collectible(5).unwrap().name, "My Reflection");
    assert_eq!(database.collectible(6).unwrap().name, "Number One");
}

#[test]
fn item_search_is_case_insensitive() {
    let database = KnowledgeBase::from_json(STARTER_DATA).unwrap();
    let results = database.search_name("REFLECTION");
    assert_eq!(results.len(), 1);
    assert_eq!(results[0].id, 5);
}

#[test]
fn effect_and_synergy_queries_return_documented_matches() {
    let database = KnowledgeBase::from_json(STARTER_DATA).unwrap();
    assert_eq!(database.items_with_effect("homing_tears")[0].id, 3);
    assert_eq!(database.items_with_effect("boomerang_tears")[0].id, 5);
    assert_eq!(database.synergies_for_item(3)[0].id, "spoon-bender-abyss");
    assert_eq!(database.synergies_for_item(5)[0].id, "my-reflection-abyss");
}

#[test]
fn duplicate_item_ids_of_the_same_kind_are_rejected() {
    let json = r#"{
        "schemaVersion": 1,
        "targetGame": "Repentance+",
        "sourceSnapshot": "test",
        "items": [
            {"id":1,"kind":"collectible","name":"A","dlc":"rebirth","quality":null,"description":"A","unlockRequirement":null,"effects":["test"],"statChanges":[],"sources":[{"name":"source","url":"https://example.com/a","scope":"test"}],"confidence":"test","livePortVerified":false},
            {"id":1,"kind":"collectible","name":"B","dlc":"rebirth","quality":null,"description":"B","unlockRequirement":null,"effects":["test"],"statChanges":[],"sources":[{"name":"source","url":"https://example.com/b","scope":"test"}],"confidence":"test","livePortVerified":false}
        ],
        "synergies": []
    }"#;
    let error = KnowledgeBase::from_json(json).unwrap_err();
    assert!(error.contains("duplicate item key"));
}

#[test]
fn enemy_catalog_schema_loads_and_empty_catalog_is_explicit() {
    let database = EnemyKnowledgeBase::from_json(ENEMY_DATA).unwrap();
    assert_eq!(database.target_build, "Repentance+ 1.9.7.22");
    assert!(database.entities.is_empty());
    assert!(database.verified_entities().is_empty());
}

#[test]
fn enemy_catalog_rejects_unverified_facts_marked_as_target_build_verified() {
    let json = r#"{
        "schemaVersion":1,
        "targetBuild":"Repentance+ 1.9.7.22",
        "sourceSnapshot":"test",
        "entities":[{
            "entityKey":"test-boss","name":"Test Boss","category":"boss",
            "gameEntityId":null,"variants":[],"behaviorSummary":"Moves",
            "movementPatterns":[],"attackPatterns":[],"phases":[],
            "sources":[{"name":"Wiki","url":"https://example.com/boss","revisionId":"1","license":"CC BY-SA 4.0","scope":"test"}],
            "verificationStatus":"pending","targetBuildVerified":true
        }]
    }"#;
    let error = EnemyKnowledgeBase::from_json(json).unwrap_err();
    assert!(error.contains("cannot be build-verified"));
}


#[test]
fn world_catalog_schema_loads_and_empty_catalog_is_explicit() {
    let database = WorldKnowledgeBase::from_json(WORLD_DATA).unwrap();
    assert_eq!(database.target_build, "Repentance+ 1.9.7.22");
    assert!(database.stages.is_empty());
    assert!(database.room_types.is_empty());
    assert!(database.generation_rules.is_empty());
    assert!(database.verified_stages().is_empty());
}

#[test]
fn world_catalog_rejects_unverified_stages_marked_for_target_build() {
    let json = r#"{
        "schemaVersion":1,
        "targetBuild":"Repentance+ 1.9.7.22",
        "sourceSnapshot":"test",
        "stages":[{
            "stageKey":"test-floor","name":"Test Floor",
            "chapter":null,"floorOrder":null,"route":null,"variants":[],
            "theme":null,"description":null,"visualCues":[],
            "environmentalHazards":[],"typicalEnemies":[],"possibleBosses":[],
            "sources":[{"name":"Wiki","url":"https://example.com/floor","revisionId":"1","license":"CC BY-SA 4.0","scope":"test"}],
            "verificationStatus":"pending","targetBuildVerified":true
        }],
        "roomTypes":[],
        "generationRules":[]
    }"#;
    let error = WorldKnowledgeBase::from_json(json).unwrap_err();
    assert!(error.contains("cannot be build-verified"));
}
