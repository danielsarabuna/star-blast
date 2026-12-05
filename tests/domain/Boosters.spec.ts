import { describe, expect, it } from 'vitest';
import { BoosterType } from '../../assets/scripts/common/types/BoosterTypes';
import { GameFlowState } from '../../assets/scripts/common/types/GameStateTypes';
import { assertDefined, createTestSession } from '../helpers/BoardTestBuilder';

describe('Boosters (Bomb & Teleport)', () => {
  it('Bomb clears radius R cleanly at corner without OOB, triggers chain Super tiles, consumes charge but not move', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: [
        'B G P R Y',
        'G P R Y B',
        'P R Y B G',
        'R H B G P',
        'Y B G P R',
      ],
      seed: 99,
      config: { boosterBombRadius: 1, maxMoves: 20 },
    });

    expect(controller.activateBooster(BoosterType.Bomb)).toBe(true);
    expect(controller.getFlowState()).toBe(GameFlowState.BoosterTargeting);

    const result = controller.handleTileClick({ col: 0, row: 0 });
    assertDefined(result);
    expect(result.finalProgress.movesLeft).toBe(20);
    expect(result.finalProgress.boosters[BoosterType.Bomb]).toBe(2);

    const blastStep = result.steps.find((s) => s.type === 'blast_waves');
    expect(blastStep).toBeDefined();
    if (blastStep && blastStep.type === 'blast_waves') {
      expect(blastStep.waves).toHaveLength(2);
      expect(blastStep.waves[0].triggerType).toBe('booster_bomb');
      expect(blastStep.scoreDelta).toBe(31);
    }
  });

  it('Teleport swaps two tiles, cancels on re-click without spending charge, and switches cleanly to Bomb', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: ['B G R', 'G R B', 'R B B'],
      seed: 99,
    });

    const initialCells = controller.getBoardSnapshot().cells;
    const tileA = initialCells[0][2];
    const tileB = initialCells[2][0];
    assertDefined(tileA);
    assertDefined(tileB);

    expect(controller.activateBooster(BoosterType.Teleport)).toBe(true);
    expect(controller.handleTileClick({ col: 0, row: 2 })).toBeNull();
    expect(controller.getFlowState()).toBe(GameFlowState.TeleportFirstSelected);

    expect(controller.handleTileClick({ col: 0, row: 2 })).toBeNull();
    expect(controller.getFlowState()).toBe(GameFlowState.BoosterTargeting);
    expect(controller.getProgress().boosters[BoosterType.Teleport]).toBe(5);

    expect(controller.activateBooster(BoosterType.Bomb)).toBe(true);
    expect(controller.getActiveBooster()).toBe(BoosterType.Bomb);
    expect(controller.activateBooster(BoosterType.Teleport)).toBe(true);
    expect(controller.getProgress().boosters[BoosterType.Teleport]).toBe(5);
    expect(controller.getProgress().boosters[BoosterType.Bomb]).toBe(3);

    expect(controller.handleTileClick({ col: 0, row: 2 })).toBeNull();
    const swapResult = controller.handleTileClick({ col: 2, row: 0 });
    assertDefined(swapResult);
    expect(swapResult.finalProgress.boosters[BoosterType.Teleport]).toBe(4);
    expect(swapResult.finalProgress.movesLeft).toBe(37);

    const swappedCells = controller.getBoardSnapshot().cells;
    const newAtA = swappedCells[0][2];
    const newAtB = swappedCells[2][0];
    assertDefined(newAtA);
    assertDefined(newAtB);
    expect(newAtA.id).toBe(tileB.id);
    expect(newAtB.id).toBe(tileA.id);
  });

  it('triggers auto-shuffle when Teleport swap creates a deadlock', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: ['B G B', 'G B G', 'G B B'],
      seed: 99,
    });

    controller.activateBooster(BoosterType.Teleport);
    controller.handleTileClick({ col: 0, row: 0 });
    const result = controller.handleTileClick({ col: 1, row: 0 });

    assertDefined(result);
    expect(result.steps.some((s) => s.type === 'board_shuffled')).toBe(true);
    expect(result.finalProgress.shufflesUsed).toBe(1);
  });

  it('rejects activating a booster with 0 remaining charges', () => {
    const { controller } = createTestSession({
      rowsTopToBottom: ['B B G', 'G R Y'],
      seed: 99,
      config: {
        initialBoosters: { [BoosterType.Teleport]: 0, [BoosterType.Bomb]: 0 },
      },
    });

    expect(controller.activateBooster(BoosterType.Bomb)).toBe(false);
    expect(controller.activateBooster(BoosterType.Teleport)).toBe(false);
    expect(controller.getFlowState()).toBe(GameFlowState.Idle);
  });
});
