#!/usr/bin/env python3
"""Retire the previous identity only after the new public smoke test passes."""
from pathlib import Path
import json
import subprocess
import urllib.request

root=Path('/opt/repbreak-demo')
site=Path('/etc/nginx/sites-available/siteclinch.conf')
legacy=Path('/opt/workoutpal-demo')
with urllib.request.urlopen('https://siteclinch.com/demos/repbreak/health',timeout=20) as response:
    assert json.load(response)['database']=='up'
original=site.read_text()
marker='    include /etc/nginx/snippets/workoutpal-demo.conf;'
assert original.count(marker)==1
assert 'include /etc/nginx/snippets/repbreak-demo.conf;' in original
try:
    site.write_text(original.replace(marker+'\n','',1))
    subprocess.run(['nginx','-t'],check=True)
    subprocess.run(['systemctl','reload','nginx'],check=True)
except BaseException:
    site.write_text(original)
    subprocess.run(['nginx','-t'],check=True)
    subprocess.run(['systemctl','reload','nginx'],check=True)
    raise
subprocess.run(['docker','compose','-p','workoutpal-demo','-f',str(legacy/'deploy/compose.ec2.yml'),'--env-file',str(legacy/'.env'),'down'],check=True)
archive=root/'backups/legacy-deployment'
assert not archive.exists()
legacy.rename(archive)
snippet=Path('/etc/nginx/snippets/workoutpal-demo.conf')
if snippet.exists():snippet.rename(root/'backups/legacy-nginx.conf')
assert marker not in site.read_text() and not legacy.exists()
print('Legacy containers and network retired. Old volume and source/env/database backups retained for rollback.')
