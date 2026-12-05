import { describe, expect, it } from 'vitest';
import { BoosterType } from '../../assets/scripts/common/types/BoosterTypes';
import { GameFlowState } from '../../assets/scripts/common/types/GameStateTypes';
import { TileKind } from '../../assets/scripts/common/types/TileTypes';
import { FloodFillMatchFinder } from '../../assets/scripts/domain/services/FloodFillMatchFinder';
import {
  assertDefined,
  buildGridFromStrings,
  createTestSession,
} from '../helpers/BoardTestBuilder';

describe('GameSessionController FSM & End-to-End Scenarios', () => {
  it('locks input during Resolving and ignores single-tile clicks without spending moves', () => {
    const { controller, bus } = createTestSession({
      rowsTopToBottom: ['R B B', 'G Y P', 'Y P G'],
    });

    const invalidClicks: number[] = [];
    bus.subscribe('InvalidTileClicked', () => invalidClicks.push(1));

    expect(controller.handleTileClick({ col: 0, row: 2 })).toBeNull();
    expect(invalidClicks).toHaveLength(1);
    expect(controller.getProgress().movesLeft).toBe(37);
    expect(controller.getFlowState()).toBe(GameFlowState.Idle);

    const result = controller.handleTileClick({ col: 1, row: 2 });
    expect(result).not.toBeNull();
    expect(controller.getFlowState()).toBe(GameFlowState.Resolving);

    expect(controller.handleTileClick({ col: 0, row: 0 })).toBeNull();
    expect(controller.activateBooster(BoosterType.Bomb)).toBe(false);

    controller.completePresentation();
    expect(controller.getFlowState()).toBe(GameFlowState.Idle);
  });

  it('prioritizes Victory over OutOfMoves when targetScore is reached on the very last move', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: ['B B B', 'G R Y'],
      config: { maxMoves: 1, targetScore: 7 },
    });

    const result = controller.handleTileClick({ col: 0, row: 1 });
    assertDefined(result);
    expect(result.finalProgress.movesLeft).toBe(0);
    expect(result.finalProgress.score).toBe(7);
    expect(result.outcome).toEqual({ status: 'won' });

    controller.completePresentation();
    expect(controller.getFlowState()).toBe(GameFlowState.Won);
  });

  it('loses with out_of_moves when moves hit 0 below targetScore', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: ['B B G', 'G R Y'],
      config: { maxMoves: 1, targetScore: 100 },
    });

    const result = controller.handleTileClick({ col: 0, row: 1 });
    assertDefined(result);
    expect(result.outcome).toEqual({ status: 'lost', reason: 'out_of_moves' });

    controller.completePresentation();
    expect(controller.getFlowState()).toBe(GameFlowState.Lost);
  });

  it('spawns Super tile at click origin BEFORE gravity so it falls naturally', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: ['B G R', 'B R G', 'B G R', 'B R G', 'B G R'],
    });

    const result = controller.handleTileClick({ col: 0, row: 4 });
    assertDefined(result);

    const spawnStep = result.steps.find((s) => s.type === 'super_tile_spawned');
    expect(spawnStep).toBeDefined();

    const landedTile = controller.getBoardSnapshot().cells[0][0];
    assertDefined(landedTile);
    expect(landedTile.kind).toBe(TileKind.Super);
  });

  it('loses with deadlock_after_max_shuffles on the 4th deadlock when maxShuffles = 3', () => {
    let shuffleCalls = 0;
    let deadlockChecks = 0;

    const { controller } = createTestSession({
      rowsTopToBottom: ['B G B', 'G B G', 'B G B'],
      seed: 5,
      config: {
        maxShuffles: 3,
        maxMoves: 20,
        targetScore: 500,
        initialBoosters: { [BoosterType.Teleport]: 10, [BoosterType.Bomb]: 0 },
      },
      turnDeps: {
        shuffleStrategy: {
          shuffle: () => {
            shuffleCalls += 1;
            return [];
          },
        },
        deadlockDetector: {
          isDeadlock: () => {
            deadlockChecks += 1;
            return deadlockChecks % 2 === 1;
          },
        },
      },
    });

    for (let i = 1; i <= 3; i++) {
      controller.activateBooster(BoosterType.Teleport);
      controller.handleTileClick({ col: 0, row: 0 });
      const res = controller.handleTileClick({ col: 0, row: 2 });
      assertDefined(res);
      expect(res.outcome).toEqual({ status: 'ongoing' });
      expect(res.finalProgress.shufflesUsed).toBe(i);
      expect(res.steps.some((s) => s.type === 'board_shuffled')).toBe(true);
      controller.completePresentation();
    }

    expect(shuffleCalls).toBe(3);

    controller.activateBooster(BoosterType.Teleport);
    controller.handleTileClick({ col: 0, row: 0 });
    const finalRes = controller.handleTileClick({ col: 0, row: 2 });
    assertDefined(finalRes);
    expect(finalRes.outcome).toEqual({
      status: 'lost',
      reason: 'deadlock_after_max_shuffles',
    });
    controller.completePresentation();
    expect(controller.getFlowState()).toBe(GameFlowState.Lost);
  });

  it('produces bit-for-bit identical deterministic replays for the same seed', () => {
    const playSeed = (seed: number): number[] => {
      const { controller } = createTestSession({ seed });
      const finder = new FloodFillMatchFinder();
      const scores: number[] = [];

      for (let turn = 0; turn < 12; turn++) {
        if (controller.getFlowState() !== GameFlowState.Idle) {
          break;
        }
        const snap = controller.getBoardSnapshot();
        let clicked = false;
        for (let c = 0; c < snap.cols && !clicked; c++) {
          for (let r = 0; r < snap.rows && !clicked; r++) {
            const tile = snap.cells[c][r];
            if (tile === null) {
              continue;
            }
            if (tile.kind === TileKind.Super) {
              controller.handleTileClick({ col: c, row: r });
              controller.completePresentation();
              scores.push(controller.getProgress().score);
              clicked = true;
            } else {
              const grid = buildGridFromStrings(
                Array.from({ length: snap.rows }, (_, vr) => {
                  const rowIdx = snap.rows - 1 - vr;
                  return Array.from({ length: snap.cols }, (_, cc) => {
                    const cell = snap.cells[cc][rowIdx];
                    if (!cell || cell.kind === TileKind.Super) {
                      return 'H';
                    }
                    return cell.color[0].toUpperCase();
                  }).join('');
                })
              );
              if (finder.findGroup(grid, { col: c, row: r }).length >= 2) {
                controller.handleTileClick({ col: c, row: r });
                controller.completePresentation();
                scores.push(controller.getProgress().score);
                clicked = true;
              }
            }
          }
        }
      }
      return scores;
    };

    const run1 = playSeed(20261203);
    const run2 = playSeed(20261203);
    expect(run1.length).toBeGreaterThan(5);
    expect(run1).toEqual(run2);
  });

  it('publishes BoosterModeChanged only after transitioning to Resolving and supports cancelling booster mode', () => {
    const { controller, bus } = createTestSession({
      rowsTopToBottom: ['B G R', 'G R B', 'R B G'],
      config: { maxMoves: 10 },
    });

    const statesAtClear: GameFlowState[] = [];
    bus.subscribe('BoosterModeChanged', (ev) => {
      if (ev.activeBooster === null) {
        statesAtClear.push(controller.getFlowState());
      }
    });

    expect(controller.activateBooster(BoosterType.Bomb)).toBe(true);
    controller.cancelBooster();
    expect(controller.getFlowState()).toBe(GameFlowState.Idle);

    expect(controller.activateBooster(BoosterType.Bomb)).toBe(true);
    const res = controller.handleTileClick({ col: 1, row: 1 });
    assertDefined(res);
    expect(res.finalProgress.movesLeft).toBe(10);
    expect(statesAtClear).toEqual([GameFlowState.Idle, GameFlowState.Resolving]);
  });

  it('detonates Super tile on direct click, handles still-deadlocked shuffle as loss, and ignores post-dispose calls', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: ['B H G', 'R Y B', 'G R Y'],
      config: { maxMoves: 10, targetScore: 500 },
    });

    const superRes = controller.handleTileClick({ col: 1, row: 2 });
    assertDefined(superRes);
    expect(superRes.steps.some((s) => s.type === 'blast_waves')).toBe(true);
    expect(superRes.finalProgress.movesLeft).toBe(9);
    controller.completePresentation();

    controller.dispose();
    expect(controller.activateBooster(BoosterType.Bomb)).toBe(false);
    expect(controller.handleTileClick({ col: 0, row: 0 })).toBeNull();

    const { controller: stuckController } = createTestSession({
      rowsTopToBottom: ['B G B', 'G B G', 'B G B'],
      config: {
        maxShuffles: 3,
        maxMoves: 10,
        targetScore: 500,
        initialBoosters: { [BoosterType.Teleport]: 3, [BoosterType.Bomb]: 0 },
      },
      turnDeps: {
        shuffleStrategy: { shuffle: () => [] },
        deadlockDetector: { isDeadlock: () => true },
      },
    });

    stuckController.activateBooster(BoosterType.Teleport);
    stuckController.handleTileClick({ col: 0, row: 0 });
    const stuckRes = stuckController.handleTileClick({ col: 0, row: 2 });
    assertDefined(stuckRes);
    expect(stuckRes.outcome).toEqual({
      status: 'lost',
      reason: 'deadlock_after_max_shuffles',
    });
  });
});
