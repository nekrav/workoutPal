#!/usr/bin/env python3
"""Build the existing Bootstrap landing page for standalone repbreak.com hosting."""
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import re
import shutil
import tarfile
import tempfile

source = Path(__file__).resolve().parents[1] / 'src/public/landing'
release = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
output = Path(tempfile.mkdtemp(prefix='repbreak-landing-'))
assets = output / 'landing-assets'
assets.mkdir()
for name in ['landing.css', 'landing.js', 'bootstrap.min.css', 'bootstrap.bundle.min.js', 'bootstrap-LICENSE.txt', 'mark.svg',
             'app-home.png', 'app-plan.png', 'app-reminders.png', 'app-library.png',
             'app-session.png', 'app-celebration.png', 'app-stats.png']:
    shutil.copy2(source / name, assets / name)
def build_page(source_path, destination, canonical):
    html = source_path.read_text().replace('__BASE__', '')
    html = html.replace(
        '</head>',
        f'<link rel="canonical" href="{canonical}">\n'
        f'<meta property="og:url" content="{canonical}">\n</head>',
    )
    html = re.sub(
        r'(/landing-assets/[^"\s]+)"',
        lambda match: match[1] + '?v=' + release + '"',
        html,
    )
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(html)


build_page(source / 'index.html', output / 'index.html', 'https://repbreak.com/')
build_page(
    source / 'privacy/index.html',
    output / 'privacy/index.html',
    'https://repbreak.com/privacy/',
)
(output / 'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: https://repbreak.com/sitemap.xml\n')
(output / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://repbreak.com/</loc></url><url><loc>https://repbreak.com/privacy/</loc></url></urlset>\n')
manifest = {str(p.relative_to(output)): hashlib.sha256(p.read_bytes()).hexdigest() for p in output.rglob('*') if p.is_file()}
archive = Path('/tmp/repbreak-domain-landing.tar.gz')
with tarfile.open(archive, 'w:gz') as bundle:
    for path in output.iterdir():
        bundle.add(path, arcname=path.name)
metadata = {'release': release, 'archive': str(archive), 'manifest': manifest}
Path('/tmp/repbreak-domain-release.json').write_text(json.dumps(metadata, indent=2))
print(json.dumps(metadata, indent=2))
