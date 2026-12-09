"""Build the connected cruiser from the adapter and its per-vehicle tuning."""
from pathlib import Path
import hashlib
import json
import re

GAME = Path(__file__).resolve().parents[1] / 'published-game-capture'

def digest(file):
    return hashlib.sha256(file.read_bytes().replace(b'\r\n', b'\n')).hexdigest()

adapter = (GAME / 'precinct-cruiser.js').read_text(encoding='utf-8')
profiles = json.loads((GAME / 'vehicle-handling.json').read_text(encoding='utf-8'))
injected = '/* CONNECTED_HANDLING */null'
assert adapter.count(injected) == 1
bound = adapter.replace(injected, 'Object.freeze(' + json.dumps(profiles, separators=(',', ':')) + ')')
compiled = GAME / 'precinct-cruiser.compiled.js'
compiled.write_text(bound, encoding='utf-8', newline='\n')

bundle = GAME / 'game-v115.bundle.js'
code = bundle.read_text(encoding='utf-8')
header = re.search(r'/\* (?:Connected-world adapter\. The builder inserts the ORIGINAL updateCar controller\.|Main-campaign Unit 9 handling and its connected-world adapter\.)', code)
assert header
end = code.index('/* ROOKIE V115 — Seamless Precinct Campus', header.end())
code = code[:header.start()] + bound.rstrip() + '\n\n' + code[end:]
bundle.write_text(code, encoding='utf-8', newline='\n')

runtime = ('connected-traffic.js', 'connected-drivetrain.js', 'connected-engine-audio.js', 'vehicle-condition.js', 'wild-arcade-collisions.js', 'connected-pursuit.js',
           'connected-audio.js', 'cruiser-visuals.js', 'v127-citywide-art.js', 'midtown-art.js')
index = GAME / 'index.html'
page, count = re.subn(r'game-v115\.bundle\.js\?v=[0-9a-f]+',
                      bundle.name + '?v=' + digest(bundle)[:12],
                      index.read_text(encoding='utf-8'))
assert count == 1
tag = '<script src="./vehicle-condition.js?v=' + digest(GAME / 'vehicle-condition.js')[:12] + '"></script>'
if 'vehicle-condition.js?v=' not in page:
    before = '<script src="./cruiser-visuals.js'
    assert page.count(before) == 1
    page = page.replace(before, tag + '\n' + before)
for name in ('connected-drivetrain.js', 'connected-engine-audio.js'):
    if name + '?v=' not in page:
        before = '<script src="./vehicle-condition.js'
        assert page.count(before) == 1
        tag = '<script src="./' + name + '?v=' + digest(GAME / name)[:12] + '"></script>'
        page = page.replace(before, tag + '\n' + before)
for name in runtime:
    page,count = re.subn(re.escape(name) + r'\?v=[0-9a-f]+',
                         name + '?v=' + digest(GAME / name)[:12], page)
    assert count == 1,name
index.write_text(page, encoding='utf-8', newline='\n')

manifest = GAME / 'PLAYABLE-PACKAGE.json'
package = json.loads(manifest.read_text(encoding='utf-8'))
for name in (index.name, 'v115-campus.js', bundle.name, compiled.name,
             'precinct-cruiser.js', 'vehicle-handling.json', 'connected-main.js',
             'assets/police-driving/interceptor-rigid/manifest.json', *runtime):
    package['files'][name] = digest(GAME / name)
manifest.write_text(json.dumps(package, indent=2)+'\n', encoding='utf-8', newline='\n')
