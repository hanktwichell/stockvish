//! `stress ENGINE REQUESTS ENGINES CORES MS PV DECISIONS`: does the engine answer within its budget on a crowded machine?
//! Starts ENGINES copies of the engine program, all held to the first CORES processors (`taskset`), and has each answer
//! DECISIONS requests at once with the others. REQUESTS is a folder of files of protocol lines as the Showdown harness
//! writes them (one decision: `oppdid`, `position` and `go`, or `teampreview`, then `isready`); their move times are
//! replaced by MS and PV. The clock is the harness's: from writing the request to reading `readyok`.
//! Prints, for moves, replacements (a quarter of MS) and previews: how many, how many over budget, the worst.
use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};
use std::time::Instant;

fn retime(line: &str, ms: u64) -> String {
    let mut w: Vec<String> = vec![];
    // the state is JSON and may hold anything; only what follows its last brace is settings
    let (head, tail) = match line.rfind('}') { Some(i) => line.split_at(i + 1), None => ("", line) };
    let mut it = tail.split(' ').peekable();
    while let Some(x) = it.next() { w.push(x.to_string()); if x == "movetime" { it.next(); w.push(ms.to_string()) } }
    format!("{head}{}", w.join(" "))
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("stress ENGINE REQUESTS ENGINES CORES MS PV DECISIONS"); std::process::exit(2); }
    let (engines, cores, ms, pv, want): (usize, usize, u64, u64, usize) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap(), a[7].parse().unwrap());
    let mut files: Vec<_> = std::fs::read_dir(&a[2]).unwrap().map(|e| e.unwrap().path()).collect();
    files.sort();
    // each file as its requests: (kind, text); kind 0 a move, 1 a preview, 2 neither
    let reqs: Vec<Vec<(u8, String)>> = files.iter().map(|f| {
        let mut v = vec![]; let mut cur = String::new(); let mut kind = 2;
        for l in std::fs::read_to_string(f).unwrap().lines() {
            let cmd = l.split(' ').next().unwrap_or("");
            if matches!(cmd, "vgc" | "quit") { continue; }
            if cmd == "go" { kind = 0; cur += &retime(l, ms) } else if cmd == "teampreview" { kind = 1; cur += &retime(l, pv) } else { cur += l }
            cur.push('\n');
            if cmd == "isready" { v.push((kind, std::mem::take(&mut cur))); kind = 2 }
        }
        v
    }).collect();
    let t0 = Instant::now();
    let all: Vec<Vec<(u8, f64, f64, bool)>> = std::thread::scope(|sc| {
        let hs: Vec<_> = (0..engines).map(|e| { let (reqs, a) = (&reqs, &a); sc.spawn(move || {
            let mut ch = Command::new("taskset").args(["-c", &format!("0-{}", cores - 1), &a[1]]).env("MG_SEED", format!("{}", 100 + e)).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().expect("taskset and the engine");
            let mut to = ch.stdin.take().unwrap();
            let mut from = BufReader::new(ch.stdout.take().unwrap());
            let mut line = String::new();
            let mut until = |from: &mut BufReader<std::process::ChildStdout>, word: &str, left: &mut f64, fell: &mut bool| loop {
                line.clear();
                if from.read_line(&mut line).unwrap() == 0 { panic!("the engine stopped") }
                if let Some(i) = line.find(" left ") { if let Some(x) = line[i + 6..].split_whitespace().next().and_then(|x| x.parse::<f64>().ok()) { *left = x } }
                if line.contains("bestmove default") || line.contains("info error") { *fell = true }
                if line.trim() == word { break; }
            };
            let (mut l, mut f) = (0.0, false);
            to.write_all(b"vgc\n").unwrap(); to.flush().unwrap();
            until(&mut from, "vgcok", &mut l, &mut f);
            let mut out = vec![];
            let list = &reqs[e % reqs.len()];
            let mut i = 0;
            while out.len() < want {
                let (kind, text) = &list[i % list.len()]; i += 1;
                let (mut left, mut fell) = (f64::NAN, false);
                let t = Instant::now();
                to.write_all(text.as_bytes()).unwrap(); to.flush().unwrap();
                until(&mut from, "readyok", &mut left, &mut fell);
                let took = t.elapsed().as_secs_f64() * 1e3;
                if *kind < 2 { out.push((*kind, took, left, fell)) }
            }
            to.write_all(b"quit\n").ok(); drop(to); ch.wait().ok();
            out
        }) }).collect();
        hs.into_iter().map(|h| h.join().unwrap()).collect()
    });
    let v: Vec<(u8, f64, f64, bool)> = all.into_iter().flatten().collect();
    println!("{engines} engines on {cores} processors, {ms} ms a move, {pv} ms a preview, {} decisions in {:.0} s, {} fell back", v.len(), t0.elapsed().as_secs_f64(), v.iter().filter(|x| x.3).count());
    // a replacement is told by the time the engine says it had left: it works to a quarter of the move time
    for (name, kind, budget) in [("moves and replacements", 0u8, ms as f64), ("previews", 1, pv as f64)] {
        let mut t: Vec<f64> = v.iter().filter(|x| x.0 == kind).map(|x| x.1).collect();
        if t.is_empty() { continue; }
        t.sort_by(|a, b| a.total_cmp(b));
        let over = t.iter().filter(|x| **x > budget).count();
        let q = |p: f64| t[((t.len() - 1) as f64 * p) as usize];
        let worst_left = v.iter().filter(|x| x.0 == kind && !x.2.is_nan()).map(|x| x.2).fold(f64::INFINITY, f64::min);
        println!("{name}: {} decisions, {over} over {budget:.0} ms; slowest {:.0} ms ({:+.0}), 99.9% within {:.0}, 99% within {:.0}, median {:.0}; least time left by the engine's own clock {worst_left:.0} ms", t.len(), t[t.len() - 1], t[t.len() - 1] - budget, q(0.999), q(0.99), q(0.5));
    }
}
