//! Prints the value network's output on the first N rows of a vgen file: `vcheck WEIGHTS.json DATA.bin N`
//! (to check the engine reads `train_vnet.py`'s weights as the trainer does).
use vgc::search::vnet::{VNet, IDS, ROW, XROW};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(&a[1]).unwrap()).unwrap();
    let net = VNet::from_json(&v).expect("weights");
    let bytes = std::fs::read(&a[2]).unwrap();
    let f: Vec<f32> = bytes.chunks(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect();
    let n: usize = a[3].parse().unwrap();
    for row in f.chunks(XROW + 2).take(n) {
        let ids: [u16; IDS] = std::array::from_fn(|i| row[2 + ROW + i] as u16);
        println!("{:.5}", net.value_encoded(&row[2..], Some(&ids)));
    }
}
