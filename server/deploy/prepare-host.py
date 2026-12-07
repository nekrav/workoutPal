#!/usr/bin/env python3
"""Bootstrap secrets only for this isolated demo; never overwrite existing ones."""
import json
import os
from pathlib import Path
import secrets

root = Path('/opt/repbreak-demo')
assert root.is_dir(), 'Create the isolated deployment directory first.'
env = root / '.env'
if not env.exists():
    values = {
        'DATABASE_PASSWORD': secrets.token_hex(24),
        'JWT_SECRET': secrets.token_hex(48),
        'JWT_EXPIRES_IN': '7d',
        'ADMIN_EMAIL': 'admin@repbreak.example.com',
        'ADMIN_PASSWORD': secrets.token_urlsafe(32),
        'ADMIN_DISPLAY_NAME': 'RepBreak Demo Admin',
        'DEMO_ACCOUNT_PASSWORD': secrets.token_urlsafe(24),
        'APPLE_BUNDLE_ID': 'com.milleniumgroup.repbreak',
        'GOOGLE_PLAY_PACKAGE_NAME': 'com.repbreak',
    }
    fd = os.open(env, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w') as out:
        out.write(''.join(f'{key}={value}\n' for key, value in values.items()))
else:
    values = dict(line.split('=', 1) for line in env.read_text().splitlines() if '=' in line and not line.startswith('#'))
    assert all(values.get(key) for key in ['DATABASE_PASSWORD','JWT_SECRET','ADMIN_PASSWORD','DEMO_ACCOUNT_PASSWORD'])
    os.chmod(env, 0o600)
accounts = [f'demo.{name}@repbreak.test' for name in ['maya','liam','sofia','noah']]
credentials = root / 'demo-accounts.txt'
fd = os.open(credentials, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, 'w') as out:
    out.write('RepBreak isolated demo — synthetic test accounts only\n')
    out.write('API: https://siteclinch.com/demos/repbreak\n\n')
    out.write('\n'.join(accounts) + '\n\nShared demo password: ' + values['DEMO_ACCOUNT_PASSWORD'] + '\n')
    out.write('\nSign out of the mobile offline-admin account before using these server accounts.\n')
print(json.dumps({'secretsReady': True, 'credentialsFile': str(credentials), 'accounts': accounts}))
