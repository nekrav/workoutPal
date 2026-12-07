#!/usr/bin/env python3
"""Install only the RepBreak include, with nginx validation and rollback."""
from datetime import datetime, timezone
from pathlib import Path
import subprocess

site = Path('/etc/nginx/sites-available/siteclinch.conf')
snippet = Path('/etc/nginx/snippets/repbreak-demo.conf')
source = Path('/opt/repbreak-demo/deploy/nginx-repbreak.conf')
old_site = site.read_text()
old_snippet = snippet.read_bytes() if snippet.exists() else None
marker = '    include /etc/nginx/snippets/repbreak-demo.conf;'
anchor = '    server_name siteclinch.com www.siteclinch.com;'
assert anchor in old_site and 'listen 443 ssl' in old_site
stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
backup = site.with_name(site.name + '.repbreak-backup-' + stamp)
backup.write_text(old_site)
try:
    snippet.write_bytes(source.read_bytes())
    snippet.chmod(0o644)
    if marker not in old_site:
        site.write_text(old_site.replace(anchor, anchor + '\n\n' + marker, 1))
    subprocess.run(['nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
except BaseException:
    site.write_text(old_site)
    if old_snippet is None:
        snippet.unlink(missing_ok=True)
    else:
        snippet.write_bytes(old_snippet)
    subprocess.run(['nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
    raise
assert marker in site.read_text()
assert snippet.read_bytes() == source.read_bytes()
print('RepBreak route installed; backup: ' + str(backup))
