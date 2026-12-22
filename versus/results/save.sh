#!/bin/bash
# Snapshot of the running match: the complete lines of games.jsonl (to carry on elsewhere, copy it back to games.jsonl)
cd "$(dirname "$0")" && grep '}$' games.jsonl > saved.jsonl && wc -l saved.jsonl
