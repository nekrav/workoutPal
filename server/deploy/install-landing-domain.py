#!/usr/bin/env python3
"""Run as root on EC2: install a standalone RepBreak landing vhost, then TLS.
Only touches repbreak.com resources; leaves the mobile API and other vhosts alone.
Usage: python3 install-landing-domain.py http|https RELEASE_NAME
"""
import pathlib
import re
import shutil
import subprocess
import sys

mode, release = sys.argv[1:]
assert mode in ('http', 'https')
assert re.fullmatch(r'[A-Za-z0-9_-]+', release)
root = pathlib.Path('/var/www/repbreak')
config = pathlib.Path('/etc/nginx/sites-available/repbreak.conf')
enabled = pathlib.Path('/etc/nginx/sites-enabled/repbreak.conf')
marker = '# Managed RepBreak standalone landing page'
previous = config.read_text() if config.exists() else None
if previous is not None and not previous.startswith(marker):
    raise RuntimeError('Refusing to overwrite an unrecognized vhost')
(root / 'acme').mkdir(parents=True, exist_ok=True)
(root / 'backups').mkdir(exist_ok=True)
release_dir = root / 'releases' / release
assert (release_dir / 'index.html').is_file(), 'Missing release index'
assert (release_dir / 'landing-assets/bootstrap.min.css').is_file(), 'Missing Bootstrap'
current = root / 'current'
old_target = current.readlink() if current.is_symlink() else None
if current.exists() and not current.is_symlink():
    raise RuntimeError('Refusing to replace a non-symlink current directory')
temporary = root / 'current-next'
if temporary.is_symlink():
    temporary.unlink()
temporary.symlink_to(release_dir)
temporary.replace(current)

challenge = '''    location ^~ /.well-known/acme-challenge/ {
        root /var/www/repbreak/acme;
        default_type text/plain;
        try_files $uri =404;
    }
'''
static = '''    root /var/www/repbreak/current;
    index index.html;
    access_log /var/log/nginx/repbreak.access.log;
    error_log /var/log/nginx/repbreak.error.log;
    add_header X-Content-Type-Options nosniff always;
    add_header X-Frame-Options DENY always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'" always;
    location / { try_files $uri $uri/ =404; }
    location = /index.html { add_header Cache-Control "no-cache"; }
    location /landing-assets/ { expires 1h; try_files $uri =404; }
    location ~ /\\. { deny all; }
'''
# Keep security headers inherited in index location (adding one would override them).
static = static.replace('    location = /index.html { add_header Cache-Control "no-cache"; }\n', '')
if mode == 'http':
    text = marker + '\nserver {\n    listen 80;\n    server_name repbreak.com www.repbreak.com;\n' + challenge + static + '}\n'
else:
    assert pathlib.Path('/etc/letsencrypt/live/repbreak.com/fullchain.pem').is_file()
    tls = '''    listen 443 ssl;
    ssl_certificate /etc/letsencrypt/live/repbreak.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/repbreak.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
'''
    text = marker + '\nserver {\n    listen 80;\n    server_name repbreak.com www.repbreak.com;\n' + challenge + '    location / { return 301 https://repbreak.com$request_uri; }\n}\n'
    text += 'server {\n' + tls + '    server_name www.repbreak.com;\n    return 301 https://repbreak.com$request_uri;\n}\n'
    text += 'server {\n' + tls + '    server_name repbreak.com;\n' + static + '}\n'
if previous:
    shutil.copy2(config, root / 'backups' / (release + '-' + mode + '.conf'))
was_enabled = enabled.is_symlink()
try:
    config.write_text(text)
    config.chmod(0o644)
    if not was_enabled:
        enabled.symlink_to(config)
    subprocess.run(['nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
except Exception:
    if previous is not None:
        config.write_text(previous)
    else:
        config.unlink(missing_ok=True)
    if not was_enabled:
        enabled.unlink(missing_ok=True)
    current.unlink(missing_ok=True)
    if old_target:
        current.symlink_to(old_target)
    subprocess.run(['nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
    raise
print('Installed', mode, 'vhost for repbreak.com; release', release)
