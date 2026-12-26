# ROOKIE · Harbor City 2026.12.25 RC3

## Play

Serve `published-game-capture` over HTTP. Open `/mystery.html` for The Great Harbor City Mystery. Pick a family member and start at Precinct 9. The original campaign remains at `/index.html`. Each adventure retains its own saves.

## What changed

* Nine connected cases span three story days, from Brooks’s missing lunch through the Grand Parade. The clue board keeps each case’s discoveries together and lets players revisit earlier clues.
* The action button chooses the mission or ordinary action before updating its label. Approaching a clue no longer causes competing caption updates every frame.
* The renderer checks whether a wall or piece of furniture is visible before doing room-specific work. Only relevant station images request canvas transforms.
* Road queries outside the bounding rectangle of the station’s fixed walls and furniture skip those 146 tests. The remaining collision checks, their order, handling and traffic rules are unchanged.

* Precinct drawing routines can start in any order without editing frozen graphics objects.

* The Motor Pool floor and bay markings now appear in campaign and free exploration, including after a slow image load.

## Known limitation

Occasional long frames during driving remain under investigation. Testing included desktop Chrome and emulated touch screens.

## Verification and recovery

Run `python tools/package_main_game.py` and serve the resulting checkout. Check the opening, a doorway, a vehicle, the map, optional dispatch, a wrong answer, the parade and a reload after credits. Verify a phone-sized view in both orientations. The original engine and all 57 Outbreak files must match the base revision.

The integration parent is `bbb36f78c0f6b56eaaade9792a4007290411e11a`. The standalone RC3 inventory is `published-game-capture/PLAYABLE-PACKAGE.json`. Its SHA-256 with LF line endings is `7c55d8798a9685c677057b96d801f1d31851777b1ceeec89e99524168ea63d6e`. Keep the published backup branch and prior releases intact.
