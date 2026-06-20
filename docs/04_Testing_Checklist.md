# Testing Checklist - VR Color Circle

## A. Functional Tests
- [ ] Start game in Easy mode.
- [ ] Start game in Hard mode.
- [ ] Place correct color into correct slot -> accepted.
- [ ] Place wrong color -> rejected and play wrong SFX.
- [ ] Complete all colors in Level 1 -> unlock Level 2.
- [ ] Complete all colors in Level 2 -> unlock Level 3.
- [ ] Complete all colors in Level 3 -> victory state.
- [ ] Hard mode timer reaches 0 -> fail state.
- [ ] Easy Level 1-3 keeps a clear lane and fixed targets.
- [ ] Hard Level 1 shows sparse pegs and fixed targets.
- [ ] Hard Level 2 shows peg, bumper, triangle kickers, and a slow target roulette.
- [ ] Hard Level 3 has more obstacles than Level 2 and a faster target roulette.
- [ ] Peg collisions deflect the ball without trapping it.
- [ ] Bumper collisions produce a visibly stronger bounce without a score/time penalty.
- [ ] Triangle kicker collisions produce a stronger, offset-dependent bounce without randomness or penalty.
- [ ] Correct-color hits use the moving target's world position and still score once.
- [ ] Completed roulette targets disappear and the level completes after all required colors.

## B. Audio Tests
- [ ] Background music loops.
- [ ] Pick SFX plays on grab.
- [ ] Correct/Wrong SFX plays correctly.
- [ ] Win/Lose SFX plays at end state.

## C. VR Interaction Tests
- [ ] Grab object is stable and smooth.
- [ ] Snap position is accurate on slot.
- [ ] No accidental trigger spam when object enters collider.

## D. Performance Tests
- [ ] Stable frame time in headset.
- [ ] No major stutter during grab/drop.
- [ ] Scene stays within performance budget.

## E. Regression
- [ ] Re-test all levels after script changes.
- [ ] Re-test all audio events after scene changes.
- [ ] Switching Hard -> Easy rebuilds the level with no leftover obstacle or roulette group.
- [ ] Re-entering a Hard level does not duplicate obstacles or target groups.
