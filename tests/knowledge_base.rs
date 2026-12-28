use isaac_ia::knowledge::KnowledgeBase;

const STARTER_DATA: &str = include_str!("../knowledge/items.json");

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
