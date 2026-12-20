#[test]
fn sizes() {
    eprintln!("Battle {} Mon {} Volatiles {}", std::mem::size_of::<vgc::state::Battle>(), std::mem::size_of::<vgc::state::Mon>(), std::mem::size_of::<vgc::state::Volatiles>());
}
