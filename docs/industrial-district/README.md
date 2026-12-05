# Industrial District and connected-city playtest

The playable package includes the Industrial District art pass, the local street links and street-transition assets, and the connected driving changes tested with that map. The Industrial update adds a North Peaks panorama, district signage, storefronts, freight and refinery yards, and warmer dusk lighting. Harbor Freight and Cold Storage retain their named missions, interaction coordinates, and interior access. The five old cargo collision locations now correspond to visible cargo or to a relocated crate or forklift with clearance at the old location.

![Industrial District in the connected city](industrial-district.png)

## Local verification

- `python tools/package_main_game.py` checks the package against its inventory.
- `node qa/check-published-package.cjs` launches the packaged game in Chromium.
- `node qa/check-citywide-driving.cjs` runs the connected-city driving regression. Set `ROOKIE_DRIVE_MODE=expansion` to run the focused A/C/D routes.

The playtest covered all 50 road segments in both travel directions, eight focused Industrial routes in both directions, a depot reverse exit, and all 30 isolated A/C/D intersection turns. Warehouse foot entry and exit passed. One normal-traffic junction trial was interrupted by moving traffic. The human reference and live world have different block depths. The game retains the existing road network and mission coordinates.
