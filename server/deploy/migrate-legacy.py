#!/usr/bin/env python3
"""One-time, backed-up migration from the previous deployment identity."""
from datetime import datetime, timezone
from pathlib import Path
import json
import os
import subprocess
import time
import urllib.request

OLD = Path('/opt/workoutpal-demo')
NEW = Path('/opt/repbreak-demo')
assert OLD.is_dir() and NEW.is_dir()
os.umask(0o077)

def compose(root, project, *args, **kwargs):
    return subprocess.run(['docker','compose','-p',project,'-f',str(root/'deploy/compose.ec2.yml'),'--env-file',str(root/'.env'),*args],check=True,**kwargs)
def old(*args, **kwargs):
    return compose(OLD,'workoutpal-demo',*args,**kwargs)
def new(*args, **kwargs):
    return compose(NEW,'repbreak-demo',*args,**kwargs)
def sql(project, query):
    if project=='old':
        result=old('exec','-T','db','psql','-U','workoutpal','-d','workoutpal_demo','-At','-v','ON_ERROR_STOP=1','-c',query,capture_output=True,text=True)
    else:
        result=new('exec','-T','db','psql','-U','repbreak','-d','repbreak_demo','-At','-v','ON_ERROR_STOP=1','-c',query,capture_output=True,text=True)
    return result.stdout.strip()

values=dict(line.split('=',1) for line in (OLD/'.env').read_text().splitlines() if '=' in line and not line.startswith('#'))
old_admin=values['ADMIN_EMAIL']
for key in ['ADMIN_EMAIL','ADMIN_DISPLAY_NAME','APPLE_BUNDLE_ID','GOOGLE_PLAY_PACKAGE_NAME']:
    values[key]=values[key].replace('WorkoutPal','RepBreak').replace('workoutpal','repbreak')
assert not (NEW/'.env').exists(), 'Refusing to overwrite an existing target environment.'
fd=os.open(NEW/'.env',os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
with os.fdopen(fd,'w') as file:
    file.write(''.join(f'{k}={v}\n' for k,v in values.items()))
subprocess.run(['python3',str(NEW/'deploy/prepare-host.py')],check=True)
new('build','api')
new('up','-d','--wait','db')
assert sql('new',"SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")=='0', 'Target database is not empty.'
assert sql('old','SELECT count(*) FROM premium_entitlements')=='0', 'Store entitlements require a separate reviewed migration.'
stamp=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
backups=NEW/'backups'
backups.mkdir(mode=0o700,exist_ok=True)
backup=backups/('pre-rebrand-'+stamp+'.dump')
site=Path('/etc/nginx/sites-available/siteclinch.conf')
site_before=subprocess.check_output(['sudo','python3','-c',f'from pathlib import Path;print(Path({str(site)!r}).read_text(),end="")'])
(backups/('nginx-pre-rebrand-'+stamp+'.conf')).write_bytes(site_before)
counts_sql="SELECT json_build_object('users',(SELECT count(*) FROM users),'sessions',(SELECT count(*) FROM session_logs),'score',(SELECT coalesce(sum(score),0) FROM session_logs),'snapshots',(SELECT count(*) FROM mobile_sync_snapshots),'migrations',(SELECT count(*) FROM migrations))"
try:
    old('stop','api')
    before=json.loads(sql('old',counts_sql))
    with backup.open('wb') as file:
        old('exec','-T','db','pg_dump','-U','workoutpal','-d','workoutpal_demo','--format=custom','--no-owner','--no-acl',stdout=file)
    with backup.open('rb') as file:
        new('exec','-T','db','pg_restore','-U','repbreak','-d','repbreak_demo','--no-owner','--no-acl','--exit-on-error',stdin=file)
    literal=lambda value:"'"+value.replace("'","''")+"'"
    sql('new',"UPDATE users SET email=replace(email,'@workoutpal.test','@repbreak.test') WHERE email LIKE 'demo.%@workoutpal.test';")
    sql('new','UPDATE users SET email='+literal(values['ADMIN_EMAIL'])+',display_name='+literal(values['ADMIN_DISPLAY_NAME'])+' WHERE email='+literal(old_admin)+';')
    sql('new',"UPDATE mobile_sync_snapshots s SET payload=jsonb_set(jsonb_set(s.payload,'{account,email}',to_jsonb(u.email)),'{account,displayName}',to_jsonb(u.display_name)) FROM users u WHERE s.owner_id=u.id;")
    after=json.loads(sql('new',counts_sql))
    assert before==after, (before,after)
    new('up','-d','--wait','--wait-timeout','180','api')
    subprocess.run(['sudo','python3',str(NEW/'deploy/install-route.py')],check=True)
    for attempt in range(5):
        try:
            with urllib.request.urlopen('https://siteclinch.com/demos/repbreak/health',timeout=10) as response:
                assert json.load(response)['database']=='up'
            break
        except Exception:
            if attempt==4:raise
            time.sleep(1)
    print(json.dumps({'migrated':after,'backup':str(backup),'oldDatabaseRetainedForRollback':True}))
except BaseException:
    new('stop','api')
    old('up','-d','--wait','api')
    restore='from pathlib import Path;import sys;Path('+repr(str(site))+').write_bytes(sys.stdin.buffer.read())'
    subprocess.run(['sudo','python3','-c',restore],input=site_before,check=True)
    subprocess.run(['sudo','nginx','-t'],check=True)
    subprocess.run(['sudo','systemctl','reload','nginx'],check=True)
    raise
