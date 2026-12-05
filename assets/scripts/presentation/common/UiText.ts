export const UI_TEXT = {
  boosterBombHint: 'ВЫБЕРИТЕ КЛЕТКУ ДЛЯ ВЗРЫВА',
  boosterTeleportFirstHint: 'ВЫБЕРИТЕ 1-Й ТАЙЛ',
  boosterTeleportSecondHint: 'ВЫБЕРИТЕ 2-Й ТАЙЛ',
  winTitle: 'ПОБЕДА!',
  loseTitle: 'ПРОИГРЫШ',
  winSubtitle: 'ЦЕЛЬ ДОСТИГНУТА!',
  outOfMovesSubtitle: 'ЗАКОНЧИЛИСЬ ХОДЫ',
  deadlockSubtitle: (maxShuffles: number): string =>
    `НЕТ ХОДОВ ПОСЛЕ ${maxShuffles} ПЕРЕМЕШИВАНИЙ`,
  shuffleBanner: (current: number, max: number): string =>
    `ПЕРЕМЕШИВАНИЕ (${current}/${max})`,
};
