# Teams round robin (Dec 20)

The Teams agent's 8 teams (`teams.txt`, as they stood on Dec 20 at 15:00 UTC) against its 17 gauntlet lists
(`gauntlet.txt`), in this repo's sim, played by `search:20` on both sides, closed sheets, 340 games a team:

    ./target/release/teameval teams.txt gauntlet.txt games=340 threads=4 player=search:20 seed=1 matrix=rr_search20_matrix.tsv

`rr_search20.txt` is the ranking (win rate ± one standard deviation). `rr_search20_matrix.tsv` gives wins/games for each
team against each list. The `tyranitar-sand` rated here is the Teams agent's earlier build
(Tyranitar / Excadrill / Gholdengo / Sneasler / Dragapult / Staraptor), replaced on its branch at 57e0f24.
