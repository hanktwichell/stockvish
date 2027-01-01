//! Positions kept between programs, as starting points for self-play (`gen starts=FILE`): each a check sum of the position's debug
//! print and its bytes. Only for programs built from the same source by the same compiler; the check sum refuses anything else.
use vgc::state::Battle;
const N: usize = std::mem::size_of::<Battle>();
fn sum(b: &Battle) -> u64 { format!("{b:?}").bytes().fold(0xcbf29ce484222325, |h, c| (h ^ c as u64).wrapping_mul(0x100000001b3)) }
pub fn write(b: &Battle, out: &mut Vec<u8>) {
    out.extend(sum(b).to_le_bytes());
    let mut raw = vec![0u8; N];
    // copies the value's memory (padding included, whose content does not matter)
    unsafe { std::ptr::copy_nonoverlapping(b as *const Battle as *const u8, raw.as_mut_ptr(), N) };
    out.extend(raw);
}
pub fn load(path: &str) -> Vec<Battle> {
    let d = std::fs::read(path).unwrap_or_else(|e| panic!("{path}: {e}"));
    assert!(d.len() % (N + 8) == 0, "{path}: not positions of this build");
    d.chunks(N + 8).map(|c| {
        let b = unsafe { std::ptr::read_unaligned(c[8..].as_ptr() as *const Battle) };
        assert!(sum(&b) == u64::from_le_bytes(c[..8].try_into().unwrap()), "{path}: a position does not match its check sum");
        b
    }).collect()
}
