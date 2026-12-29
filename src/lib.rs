pub mod agent;
pub mod bridge;
pub mod enemy_knowledge;
pub mod knowledge;
pub mod telemetry;

/// Starts ISAAC AI and validates the local knowledge required by the agent.
pub fn run() {
    let knowledge = include_str!("../knowledge/items.json");
    let enemies = include_str!("../knowledge/enemies.json");
    match knowledge::KnowledgeBase::from_json(knowledge) {
        Ok(database) => {
            println!("ISAAC AI v0.2.0 — decision engine ready");
            println!(
                "Knowledge loaded: {} items, {} synergies",
                database.items.len(),
                database.synergies.len()
            );
            match enemy_knowledge::EnemyKnowledgeBase::from_json(enemies) {
                Ok(enemy_database) => println!(
                    "Enemy knowledge loaded: {} candidates, {} verified for target build",
                    enemy_database.entities.len(),
                    enemy_database.verified_entities().len()
                ),
                Err(error) => {
                    eprintln!("Could not load enemy knowledge: {error}");
                    std::process::exit(1);
                }
            }
            println!("Runtime adapters pending: live perception and game input.");
        }
        Err(error) => {
            eprintln!("Could not load ISAAC AI knowledge: {error}");
            std::process::exit(1);
        }
    }
}
