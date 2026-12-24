use tyranitar::{battle::Mon, change::*, team::*};
fn known() -> Vec<Team> { parse_teams(include_str!("../data/teams.txt"), "teams").0 }
fn ours() -> Vec<Team> { parse_teams(include_str!("../teams/ours.txt"), "ours").0 }

#[test]
fn every_change_is_one_set_and_legal() {
    let pool = Pool::new(&[(&known(), 1.0)]); let w = Wide { moves: 0.03, items: 0.03, sets: 4, species: 20, each: 2, megas: 2 };
    for t in ours().iter().take(4) {
        let cs = changes(t, &pool, &w, &|_| true); assert!(cs.len() > 50, "{}: only {}", t.name, cs.len());
        for c in &cs {
            assert!(legal(&c.team, 2), "{}", c.what); assert_eq!(c.team.sets.iter().zip(&t.sets).filter(|(a, b)| a != b).count(), 1, "{}", c.what);
            for s in &c.team.sets { let mut m = s.moves.clone(); m.sort(); m.dedup(); assert_eq!(m.len(), 4, "{}", c.what); assert!(s.spread.legal()); }
        }
        let locked = changes(t, &pool, &w, &|s| s.species == t.sets[0].species); assert!(locked.iter().all(|c| c.slot == 0));
    }
}
#[test]
fn a_team_is_as_good_as_itself() {
    let t = &ours()[0]; let field: Vec<Vec<Mon>> = known().iter().filter(|t| t.sets.len() == 6).take(6).map(|t| t.sets.iter().map(Mon::new).collect()).collect();
    let mut bad = t.clone(); for s in &mut bad.sets { s.moves.truncate(1); }
    let y = compare(&[t, t, &bad], &field, 0..6, 16, 4, 2, 5, false); assert_eq!(y[0], y[1]); let s = score(&y[0], &y[2], 4); assert!(s.gain < 0.0, "{s:?}"); assert_eq!(s.games, 24);
}
