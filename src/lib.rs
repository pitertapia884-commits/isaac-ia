pub mod agent;
pub mod bridge;
pub mod knowledge;
pub mod telemetry;

/// Starts ISAAC AI and validates the local knowledge required by the agent.
pub fn run() {
    let knowledge = include_str!("../knowledge/items.json");
    match knowledge::KnowledgeBase::from_json(knowledge) {
        Ok(database) => {
            println!("ISAAC AI v0.2.0 — decision engine ready");
            println!(
                "Knowledge loaded: {} items, {} synergies",
                database.items.len(),
                database.synergies.len()
            );
            println!("Runtime adapters pending: live perception and game input.");
        }
        Err(error) => {
            eprintln!("Could not load ISAAC AI knowledge: {error}");
            std::process::exit(1);
        }
    }
}
