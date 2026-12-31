//! `show RECORDS PLACE...`: saved positions in words, one after another.
use pikapro_data::{gen9::DEX, *};
use singles::{feat::*, pair};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let b = std::fs::read(&a[1]).unwrap(); let z = std::mem::size_of::<Feat>(); let rec = z + 164;
    for k in &a[2..] { let r = &b[k.parse::<usize>().unwrap() * rec..]; let f: Feat = unsafe { std::ptr::read_unaligned(r.as_ptr() as *const Feat) }; let p = pair::all(&f).1; println!("#{k}");
        for s in 0..2 { println!("  side {s}: field {:?} active {:?}", f.fld[s].iter().take_while(|x| **x > 0).collect::<Vec<_>>(), f.act[s].iter().take_while(|x| **x > 0).map(|&x| if x >= ENC_ { format!("m{}", x - ENC_) } else if x >= VOL + 128 { format!("lock/{}", x) } else if x >= VOL { format!("v{}", x - VOL) } else { format!("{}{:+}", ["atk", "def", "spa", "spd", "spe", "acc", "eva"][((x - BOO) / 13) as usize], (x - BOO) as i32 % 13 - 6) }).collect::<Vec<_>>());
            for i in 0..6 { let n = f.num[s][i]; if n[1] <= 0.0 { continue } let mut l = String::new();
                for &x in f.mon[s][i].iter().take_while(|x| **x > 0) { l += &if x < ITM { DEX.species[(x - SPE) as usize].name.to_string() } else if x < ABI { DEX.items.get((x - ITM) as usize).map_or("no item".into(), |q| q.name.to_string()) } else if x < TER { DEX.abilities[(x - ABI) as usize].name.to_string() } else if x < TED { format!("t{}", Type::TERA[(x - TER) as usize].name()) } else if x < MOV { "TERA'D".into() } else if x < STA { DEX.moves[(x - MOV) as usize].name.to_string() } else { format!("st{}", x - STA) }; l += ", " }
                println!("    {:3.0}% {l} spe {:.0}; hits {}", n[1] * 100.0, n[7] * 256.0, (0..6).filter(|j| f.num[1 - s][*j][1] > 0.0).map(|j| format!("{:.0}{}", 100.0 * p.best[s][i][j], if s == 0 { ["<", "=", ">"][(p.fast[0][i][j] + 1) as usize] } else { ["<", "=", ">"][(1 - p.fast[0][j][i]) as usize] })).collect::<Vec<_>>().join(" ")) } } }
}
const ENC_: u16 = VOL + 128 + 900 + 900;
