# Ladder Mega Gardevoir + Talonflame opponent (Dec 21, 2026)

The pairing our two-Mega team (`teams/garchomp-z-floette.txt`) does worst against on the ladder. In the v1.3 games up to 21:20 UTC it is **1-14** when the opponent leads Mega Gardevoir + Talonflame (rating gap says 6.3 wins). Most of those games are one six: Gardevoir / Talonflame / Indeedee-F / Basculegion / Regidrago / Pikachu; the rest swap a member or two. Floette Goodstuff has met this lead only once in v1.3 (a win), so the ladder does not say how the two teams compare here.

- `k01-gardevoir-talonflame-pikachu.txt`: that six, rebuilt from 14 ladder games with `scripts/ladder-opponents.py`. 8 of 30 item and move slots come from usage data (Pikachu was hardly seen); every spread is guessed. Gardevoir's ability is Trace, because it only ever showed our abilities.

**What happens.** Talonflame's Gale Wings Tailwind (12 of the 15 games) goes before our moves. Mega Gardevoir then outspeeds everything and uses Hyper Voice into both our Pokémon: a guaranteed OHKO on Dragapult (125-149%) and on Mega Garchomp-Z (102-121%), even at spread damage. Hyper Voice made 12 of the KOs on Dragapult and 10 on Garchomp in those 15 games. Our engine led Dragapult + Garchomp in 6 of them.

No team was tuned against this list. Not in the 47 lists or holdout-dec.

**Why the engine leads into it (Engine session, `engine/docs/ENGINE.md`, "team preview can't see Tailwind").** Team preview scores each pairing with 3-turn games between greedy players, which almost never use status moves, so Tailwind, Trick Room, Protect and Follow Me are missing from it. The search itself sees the double KO on turn 1, when the leads are already down. In their simulations against this list, Dragapult + Garchomp won 0 of 24 games where preview expected 56%. Rillaboom + Sneasler did best (81%, 3 pairings of 12 games), a hint only. **This also means our Engine ratings undervalue Tailwind and Trick Room leads on both sides.**
