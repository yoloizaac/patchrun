"""Independent, dependency-free cross-check run in Daytona's Python sandbox."""
from collections import deque
import json
import sys


def search(grid, remove=None):
    spots = {v: (x, y) for y, row in enumerate(grid)
             for x, v in enumerate(row) if v in 'RCG'}

    def free(p):
        x, y = p
        return (0 <= y < len(grid) and 0 <= x < len(grid[y])
                and (grid[y][x] != '#' or p == remove))

    initial = spots['R'], spots['C']
    queue = deque([(initial, '', 0)])
    seen = {initial}
    closest = float('inf')
    best = ''
    tested = 0
    while queue:
        ((rx, ry), (cx, cy)), path, pushes = queue.popleft()
        tested += 1
        distance = abs(cx - spots['G'][0]) + abs(cy - spots['G'][1])
        if distance == 0:
            return dict(won=True, states=tested, path=path, pushes=pushes)
        if distance < closest:
            best, closest = path, distance
        for direction, dx, dy in [('R', 1, 0), ('D', 0, 1), ('L', -1, 0), ('U', 0, -1)]:
            robot = rx + dx, ry + dy
            push = robot == (cx, cy)
            crate = (cx + dx, cy + dy) if push else (cx, cy)
            nxt = robot, crate
            if free(robot) and free(crate) and nxt not in seen:
                seen.add(nxt)
                queue.append((nxt, path + direction, pushes + push))
    return dict(won=False, states=tested, path=best)


def verify(grid, level, cell):
    before = search(grid)
    if before['won']:
        raise ValueError('Original board already works')
    tested = solutions = 0
    after = None
    for y, row in enumerate(grid):
        for x, value in enumerate(row):
            if value != '#':
                continue
            tested += 1
            candidate = search(grid, (x, y))
            if not candidate['won']:
                continue
            solutions += 1
            if chr(65 + x) + str(y + 1) != cell:
                continue
            # A winning path must cross the sole edit on an unsolvable board.
            after = dict(tile=y * len(row) + x, cell=cell, **candidate, crossed=True)
    if after is None:
        raise ValueError('This patch cannot fix the level')
    return dict(level=level, before=before, tested=tested, solutions=solutions, after=after)


if __name__ == '__main__':
    print(json.dumps(verify(**json.loads(sys.argv[1]))))
