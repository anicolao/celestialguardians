/** Concise original summaries; pattern IDs follow the pinned upstream catalogue. */
export const descriptions: Record<string, string> = {
  BIG_FOUR_WINDS: 'Pungs or kongs of all four winds.',
  BIG_THREE_DRAGONS: 'Pungs or kongs of all three dragons.',
  ALL_GREEN: 'Only 2, 3, 4, 6, 8 bamboo and green dragons.',
  NINE_GATES: 'A concealed one-suit 1112345678999 base completed by any tile in that suit.',
  FOUR_KONGS: 'Four declared kongs and a pair.',
  SEVEN_SHIFTED_PAIRS: 'Seven consecutive pairs in one numbered suit.',
  THIRTEEN_ORPHANS: 'Every terminal and honor, with one duplicated as the pair.',
  ALL_TERMINALS: 'Only numbered ones and nines, in pungs/kongs and a pair.',
  LITTLE_FOUR_WINDS: 'Three wind pungs/kongs and the fourth wind as the pair.',
  LITTLE_THREE_DRAGONS: 'Two dragon pungs/kongs and the third dragon as the pair.',
  ALL_HONORS: 'Only wind and dragon tiles.',
  FOUR_CONCEALED_PUNGS: 'Four pungs/kongs formed without an exposed discard claim.',
  PURE_TERMINAL_CHOWS: 'Two 123 and two 789 chows in one suit, with a pair of fives.',
  QUADRUPLE_CHOW: 'Four identical same-suit chows.',
  FOUR_PURE_SHIFTED_PUNGS: 'Four same-suit pungs/kongs whose ranks increase by one.',
  FOUR_PURE_SHIFTED_CHOWS:
    'Four same-suit chows whose starting ranks increase consistently by one or two.',
  THREE_KONGS: 'Three declared kongs.',
  ALL_TERMINALS_AND_HONORS: 'A combination of honors and numbered terminals only.',
  SEVEN_PAIRS: 'Seven pairs; four identical tiles may form two pairs.',
  GREATER_HONORS_AND_KNITTED_TILES:
    'All seven honors and seven distinct tiles from a knitted suit assignment.',
  ALL_EVEN_PUNGS: 'Pungs/kongs and a pair using only ranks 2, 4, 6 and 8.',
  FULL_FLUSH: 'Every tile belongs to one numbered suit, without honors.',
  PURE_TRIPLE_CHOW: 'Three identical chows in one suit.',
  PURE_SHIFTED_PUNGS: 'Three same-suit pungs/kongs of consecutive ranks.',
  UPPER_TILES: 'Only ranks 7, 8 and 9.',
  MIDDLE_TILES: 'Only ranks 4, 5 and 6.',
  LOWER_TILES: 'Only ranks 1, 2 and 3.',
  PURE_STRAIGHT: '123, 456 and 789 chows in one suit.',
  THREE_SUITED_TERMINAL_CHOWS: '123 and 789 in two suits, with a pair of fives in the third.',
  PURE_SHIFTED_CHOWS:
    'Three same-suit chows with starting ranks increasing consistently by one or two.',
  ALL_FIVES: 'Every meld and the pair contain a five.',
  TRIPLE_PUNG: 'Same-rank pungs/kongs in all three numbered suits.',
  THREE_CONCEALED_PUNGS: 'Three concealed pungs/kongs.',
  LESSER_HONORS_AND_KNITTED_TILES:
    'Fourteen distinct honors and tiles from a 147/258/369 knitted suit assignment.',
  KNITTED_STRAIGHT: '147 in one suit, 258 in another, and 369 in the third, plus a meld and pair.',
  UPPER_FOUR: 'Only ranks 6 through 9.',
  LOWER_FOUR: 'Only ranks 1 through 4.',
  BIG_THREE_WINDS: 'Pungs/kongs of three winds.',
  MIXED_STRAIGHT: '123, 456 and 789 chows in three different suits.',
  REVERSIBLE_TILES: 'Only 1, 2, 3, 4, 5, 8, 9 circles; 2, 4, 5, 6, 8, 9 bamboo; and white dragons.',
  MIXED_TRIPLE_CHOW: 'The same chow ranks in all three numbered suits.',
  MIXED_SHIFTED_PUNGS: 'Consecutive-rank pungs/kongs, one in each numbered suit.',
  CHICKEN_HAND: 'A legal ordinary hand with no other non-flower scoring pattern.',
  LAST_TILE_DRAW: 'Win by drawing the final wall tile.',
  LAST_TILE_CLAIM: 'Win on the discard following the final wall draw.',
  OUT_WITH_REPLACEMENT_TILE: 'Win on a kong replacement draw.',
  ROBBING_THE_KONG: 'Win on a tile being added to an exposed pung.',
  TWO_CONCEALED_KONGS: 'Two concealed kongs.',
  ALL_PUNGS: 'Four pungs/kongs and a pair.',
  HALF_FLUSH: 'One numbered suit together with honors.',
  MIXED_SHIFTED_CHOWS: 'Three chows in different suits with consecutive starting ranks.',
  ALL_TYPES: 'All three numbered suits, at least one wind, and at least one dragon.',
  MELDED_HAND: 'Four exposed melds, then complete the pair on a discard.',
  TWO_DRAGON_PUNGS: 'Pungs/kongs of two dragons.',
  OUTSIDE_HAND: 'Every meld and the pair contain a terminal or honor.',
  FULLY_CONCEALED_HAND: 'A self-drawn win without exposed melds.',
  TWO_MELDED_KONGS: 'Two exposed kongs.',
  LAST_TILE: 'Win on the fourth copy when the other three copies are publicly visible.',
  DRAGON_PUNG: 'A pung/kong of a dragon.',
  PREVALENT_WIND: 'A pung/kong matching the current hand’s prevailing wind.',
  SEAT_WIND: 'A pung/kong matching your current seat wind.',
  CONCEALED_HAND: 'Win on a discard without having exposed any meld.',
  ALL_CHOWS: 'Four chows and a numbered pair.',
  TILE_HOG: 'All four copies of one face used without declaring a kong.',
  DOUBLE_PUNG: 'Same-rank pungs/kongs in two numbered suits.',
  TWO_CONCEALED_PUNGS: 'Two concealed pungs/kongs.',
  CONCEALED_KONG: 'A kong declared entirely from your concealed hand.',
  ALL_SIMPLES: 'Only numbered tiles from ranks 2 through 8.',
  PURE_DOUBLE_CHOW: 'Two identical chows in one suit.',
  MIXED_DOUBLE_CHOW: 'Same-rank chows in two different numbered suits.',
  SHORT_STRAIGHT: 'Two same-suit chows forming six consecutive ranks.',
  TWO_TERMINAL_CHOWS: '123 and 789 in one suit.',
  PUNG_OF_TERMINALS_OR_HONORS:
    'A terminal or wind pung/kong not already excluded by a higher pattern.',
  MELDED_KONG: 'An exposed kong.',
  ONE_VOIDED_SUIT: 'Numbered tiles use only two of the three suits.',
  NO_HONORS: 'No winds or dragons.',
  EDGE_WAIT: 'A unique wait on 3 to complete 123 or 7 to complete 789.',
  CLOSED_WAIT: 'A unique wait on the middle tile of a chow.',
  SINGLE_WAIT: 'A unique wait on the tile completing the pair.',
  SELF_DRAWN: 'The winning tile was acquired on your own drawing turn.',
  FLOWER_TILES: 'One bonus point per revealed flower or season; excluded from the minimum.',
};
export function tags(id: string) {
  return [
    ...new Set(
      [
        /CHOW|STRAIGHT/.test(id)
          ? 'Chows'
          : /PUNG|KONG/.test(id)
            ? 'Pungs & kongs'
            : /WIND|DRAGON|HONOR/.test(id)
              ? 'Honors'
              : /PAIR|ORPHAN|KNITTED/.test(id)
                ? 'Special hands'
                : /WAIT|DRAW|TILE_CLAIM|ROBBING|REPLACEMENT|MELDED_HAND|CONCEALED_HAND/.test(id)
                  ? 'Winning context'
                  : 'Tile composition',
        /CONCEALED/.test(id) ? 'Concealment' : '',
      ].filter(Boolean),
    ),
  ];
}
