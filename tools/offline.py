"""Bundle the playable demo from this tree. Use python3 tools/offline.py [output.html]."""
from pathlib import Path
import re
import sys, base64, json

root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
version = re.search(r'<meta name="version" content="([^"]+)"',html)[1]
out = Path(sys.argv[1]) if len(sys.argv)>1 else root.parent / f"Freeride-{version}-Offline.html"
if out.resolve() == root / 'index.html':
    raise ValueError('Choose a separate file for the demo.')

def embed(match):
    path = root / match[1]
    code = path.read_text(encoding='utf-8')
    tag = 'script' if path.suffix=='.js' else 'style'
    code = code.replace('</'+tag, '<\\/'+tag)
    return f'<{tag}>\n{code}\n</{tag}>'

html = re.sub(r'^<link [^\n]*https://fonts\.[^\n]+|^<script>/\* Test helpers[^\n]+', '', html, flags=re.M)
html = html.replace('<title>Freeride</title>', '''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src data:; connect-src 'none'">
<title>Freeride · Offline</title>
<script>window.FREERIDE_DEMO=true;</script>''')
html = html.replace('<input type="password" id="riderPass"', '<input type="hidden" disabled id="riderPass"')
html = html.replace('<div id="acctInfo"></div>','<div id="acctInfo">Offline demo · 100,000 Steez per new name</div>')
html = re.sub(r'<div id="nameInfo">.*?</div>', '<div id="nameInfo">0 takes you to the lodge. Ride through the door with W, then walk to the bar with W. Order with F and leave with X.</div>',html)
html = re.sub(r'<link rel="stylesheet" href="(css/[^"?]+)\?[^"]*">', embed, html)
html = re.sub(r'<script src="(js/[^"?]+)\?[^"]*"></script>',embed,html)
assert '<script src=' not in html and '<link ' not in html
audio = {p.stem:'data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (root / "music").glob('*.mp3')}
html=html.replace('window.FREERIDE_DEMO=true;', 'window.FREERIDE_DEMO=true;window.LODGE_AUDIO='+json.dumps(audio)+';')
out.write_text(html, encoding='utf-8')
print(out)
