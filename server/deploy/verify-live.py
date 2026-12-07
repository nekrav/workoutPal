#!/usr/bin/env python3
"""Public HTTPS deployment smoke test. Credentials stay in memory, never logs."""
import datetime as dt
import http.cookiejar
import json
import os
from pathlib import Path
import re
import secrets
import shlex
import subprocess
from typing import Any
import urllib.error
import urllib.parse
import urllib.request

BASE = 'https://siteclinch.com/demos/repbreak'
SSH = ['ssh', '-i', str(Path.home()/'Documents/AppDev/BetterBets/sharedflow.pem'), '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', 'ubuntu@3.147.117.136']
remote = "from pathlib import Path;import json;d=dict(x.split('=',1) for x in Path('/opt/repbreak-demo/.env').read_text().splitlines() if '=' in x);print(json.dumps({k:d[k] for k in ['ADMIN_EMAIL','ADMIN_PASSWORD','DEMO_ACCOUNT_PASSWORD']}))"
creds = json.loads(subprocess.check_output(SSH + ['python3 -c ' + shlex.quote(remote)], text=True))
checks = []

def call(path, method='GET', body=None, token=None, status=200, opener=None, form=False) -> tuple[Any, Any]:
    headers = {}
    data = None
    if body is not None:
        data = (urllib.parse.urlencode(body) if form else json.dumps(body)).encode()
        headers['Content-Type'] = 'application/x-www-form-urlencoded' if form else 'application/json'
    if token:
        headers['Authorization'] = 'Bearer ' + token
    request = urllib.request.Request(BASE+path, data=data, headers=headers, method=method)
    try:
        response = (opener.open if opener else urllib.request.urlopen)(request, timeout=25)
    except urllib.error.HTTPError as error:
        response = error
    content = response.read()
    if response.code != status:
        raise RuntimeError(f'{method} {path}: expected {status}, got {response.code}')
    decoded = json.loads(content) if 'application/json' in response.headers.get('Content-Type','') and content else content.decode()
    return decoded, response

health,_ = call('/health')
assert health['database']=='up'
checks.append('public HTTPS health + PostgreSQL up')
doc,_ = call('/docs-json')
assert doc['servers'][0]['url']=='/demos/repbreak'
css,_ = call('/docs/swagger-ui.css')
assert len(css)>1000
checks.append('Swagger subpath and assets')

admin,_ = call('/v1/auth/login','POST',{'email':creds['ADMIN_EMAIL'],'password':creds['ADMIN_PASSWORD']})
admin_token = admin['token']
for name in ['maya','liam','sofia','noah']:
    session,_ = call('/v1/auth/login','POST',{'email':f'demo.{name}@repbreak.test','password':creds['DEMO_ACCOUNT_PASSWORD']})
    board,_ = call('/v1/leaderboard?scope=week',token=session['token'])
    assert board['currentUserEntry']['name']=='DEMO · '+name.title()
    stats,_ = call('/v1/sessions/stats',token=session['token'])
    assert stats['completedSessions']>0 and stats['totalScore']>0
checks.append('all four demo logins, stats and personal leaderboard entries')

user_id = None
try:
    signup,_ = call('/v1/auth/signup','POST',{'email':f'qa-{secrets.token_hex(6)}@repbreak.test','password':secrets.token_urlsafe(24),'displayName':'Temporary Deployment QA'},status=201)
    account = {key:signup['account'][key] for key in ['id','email','displayName']}
    user_id = account['id']
    token = signup['token']
    now = dt.datetime.now(dt.timezone.utc)
    iso = lambda value:value.isoformat(timespec='milliseconds').replace('+00:00','Z')
    completed = now-dt.timedelta(minutes=2)
    exercise = {'id':'qa-exercise','name':'Deployment check','description':'Synthetic smoke test','steps':[],'durationMinutes':1,'muscleGroups':['chest'],'createdAt':iso(completed),'updatedAt':iso(completed),'difficultyLevel':'beginner'}
    payload = {'schemaVersion':1,'generatedAt':iso(now),'account':account,'profile':{'dailyGoal':2,'onboardingAssessment':None,'themeMode':'dark','weeklyMuscleFocus':[]},'progress':{'dayActivity':[],'recentSessions':[{'id':'qa-session','exerciseId':exercise['id'],'exerciseName':exercise['name'],'plannedSeconds':60,'actualSeconds':60,'quantity':12,'xp':9999,'score':9999,'status':'completed','startedAt':iso(completed-dt.timedelta(seconds=60)),'completedAt':iso(completed),'logDate':completed.date().isoformat()}],'exerciseMastery':[],'recoveryCheckIns':[{'id':'qa-recovery','sessionId':'qa-session','exerciseId':exercise['id'],'painLevel':'none','energyLevel':'same','quantity':12,'createdAt':iso(completed)}]},'plans':[],'reminders':[],'exercises':[exercise]}
    call('/v1/sync/workout-data','POST',payload,token=token)
    call('/v1/sync/workout-data','POST',payload,token=token)
    read,_ = call('/v1/sync/workout-data',token=token)
    assert read['progress']['recentSessions'][0]['quantity']==12
    stats,_ = call('/v1/sessions/stats',token=token)
    assert stats['completedSessions']==1 and stats['totalScore']==10
    call('/v1/sync/workout-data','POST',payload,status=401)
    call('/v1/sync/workout-data','POST',payload,token=session['token'],status=403)
    call('/v1/admin/users',token=token,status=403)
    payload['generatedAt']=iso(now+dt.timedelta(seconds=1))
    payload['progress']['recentSessions'][0]['quantity']=18
    payload['progress']['recoveryCheckIns'][0]['quantity']=18
    call('/v1/sync/workout-data','POST',payload,token=token)
    read,_=call('/v1/sync/workout-data',token=token)
    assert read['progress']['recentSessions'][0]['quantity']==18
    checks.append('signup, authenticated sync readback, replay dedupe, late reps and ownership guards')

    jar = http.cookiejar.CookieJar()
    browser = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    login,_=call('/admin/login',opener=browser)
    assert 'action="/demos/repbreak/admin/login"' in login
    html,response=call('/admin/login','POST',{'email':creds['ADMIN_EMAIL'],'password':creds['ADMIN_PASSWORD']},opener=browser,form=True)
    assert response.url.startswith(BASE+'/admin') and 'Dashboard' in html
    assert any(c.name=='admin_session' and c.path=='/demos/repbreak/' and c.secure for c in jar)
    html,_=call('/admin/users/'+user_id,opener=browser)
    assert 'Mobile app sync' in html and 'Deployment check' in html
    assert re.search(r'(?:href|action)="/admin',html) is None
    checks.append('admin form login, redirects, rendered sync view and scoped Secure cookie')
finally:
    if user_id:
        call('/v1/admin/users/'+user_id,'DELETE',token=admin_token,status=204)
        call('/v1/admin/users/'+user_id,token=admin_token,status=404)
        checks.append('temporary QA account and data deleted; deletion verified')

boards = {}
for scope in ['week','allTime']:
    board,_=call('/v1/leaderboard?scope='+scope)
    demos=[row for row in board['entries'] if row['name'].startswith('DEMO · ')]
    assert len(demos)==4
    boards[scope]=demos
for site in ['https://siteclinch.com/','https://aiorc.tech/','https://shared-flow.com/','https://forexgambit.com/']:
    with urllib.request.urlopen(site,timeout=25) as response:
        assert response.status==200
        checks.append(site+' HTTP 200')

out = Path.home()/'.hermes/profiles/ttherm/workspace/repbreak-demo-accounts.txt'
out.parent.mkdir(parents=True,exist_ok=True)
remote_read = "from pathlib import Path;print(Path('/opt/repbreak-demo/demo-accounts.txt').read_text(),end='')"
content = subprocess.check_output(SSH+['python3 -c '+shlex.quote(remote_read)])
fd = os.open(out,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
with os.fdopen(fd,'wb') as file:
    file.write(content)
print(json.dumps({'checks':checks,'leaderboards':boards,'demoCredentialsFile':str(out)},indent=2))
