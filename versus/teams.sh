#!/bin/bash
# Every team of ours as one paste file: the 11 of teams/showdown-teams.txt, then teams/added/*, comments left out.
cd "$(dirname "$0")/.." && for f in teams/showdown-teams.txt teams/added/*.txt; do grep -v '^#' "$f"; echo; done
