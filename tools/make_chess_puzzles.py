"""Lichess 공개 체스 문제(CC0)에서 games/chess-puzzles.json 에 넣을 문제를 고름.

사용법: zstdcat lichess_db_puzzle.csv.zst | python3 tools/make_chess_puzzles.py > games/chess-puzzles.json
"""
import csv
import json
import random
import sys

PER_BAND = 180            # 점수 100점 구간마다 고를 수
BANDS = range(400, 2200, 100)
MAX_MOVES = 8             # 상대의 첫 수까지 합친 길이
THEMES = ["smotheredMate", "backRankMate", "doubleCheck", "discoveredAttack", "fork", "pin", "skewer", "trappedPiece",
          "hangingPiece", "deflection", "attraction", "capturingDefender", "promotion", "advancedPawn", "sacrifice",
          "exposedKing", "mateIn1", "mateIn2", "mateIn3", "endgame"]


def main():
    rng = random.Random(20261224)
    pools = {}
    for row in csv.DictReader(sys.stdin):
        rating, moves = int(row["Rating"]), row["Moves"].split()
        band = rating // 100 * 100
        if band not in BANDS or int(row["Popularity"]) < 90 or int(row["NbPlays"]) < 1000 or int(row["RatingDeviation"]) > 80:
            continue
        if len(moves) > MAX_MOVES or any(len(m) == 5 and m[4] != "q" for m in moves):
            continue
        themes = [t for t in THEMES if t in row["Themes"].split()]
        if not themes:
            continue
        pools.setdefault(band, {}).setdefault(themes[0], []).append(
            [row["PuzzleId"], row["FEN"], " ".join(moves), rating, " ".join(themes)])
    out = []
    for band in BANDS:
        groups = list(pools.get(band, {}).values())
        for g in groups:
            rng.shuffle(g)
        picked = []
        while groups and len(picked) < PER_BAND:   # 주제를 돌아가며 하나씩
            for g in list(groups):
                if len(picked) == PER_BAND:
                    break
                picked.append(g.pop())
                if not g:
                    groups.remove(g)
        out += picked
    out.sort(key=lambda p: (p[3], p[0]))
    sys.stdout.write('{"source":"https://database.lichess.org/#puzzles","license":"CC0","puzzles":[\n')
    sys.stdout.write(",\n".join(json.dumps(p, separators=(",", ":")) for p in out) + "\n]}\n")


if __name__ == "__main__":
    main()
