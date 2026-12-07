"""Original RepBreak navigation artwork and reproducible static exports.
Run: uv run --with resvg-py --with pillow python design/navigation-icons/generate.py
Only writes inside design/navigation-icons and src/assets/navigation.
"""
from pathlib import Path
from io import BytesIO
import hashlib
import json
import resvg_py
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
DESIGN = ROOT / 'design/navigation-icons'
ASSETS = ROOT / 'src/assets/navigation'
SOURCES = DESIGN / 'svg'
for directory in (ASSETS, SOURCES):
    directory.mkdir(parents=True, exist_ok=True)
SLATE = '#718096'
GREEN = '#58CC02'
GREEN_EDGE = '#46A302'
BLUE = '#1CB0F6'
BLUE_EDGE = '#1899D6'


def path(d, **attrs):
    return '<path d="' + d + '" ' + ' '.join(f'{k.replace("_", "-")}="{v}"' for k, v in attrs.items()) + '/>'


def rect(x, y, w, h, r=1.4, **attrs):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" ' + ' '.join(f'{k.replace("_", "-")}="{v}"' for k,v in attrs.items()) + '/>'


def artwork(name, active):
    ink = BLUE_EDGE if active else SLATE
    green = GREEN if active else 'none'
    blue = BLUE if active else 'none'
    white = '#FFFFFF' if active else SLATE
    # Coordinates below were drawn for this set, not imported from an icon library.
    if name == 'home':
        body = path('M6.3 12.2V21.6Q6.3 23 7.8 23H20.2Q21.7 23 21.7 21.6V12.2L14 5.6Z', fill=green, stroke=GREEN_EDGE if active else ink)
        body += path('M3.8 12.9L12.4 5.3Q14 3.9 15.6 5.3L24.2 12.9', stroke=ink)
        # Open door remains a true transparent counter in both states.
        body += path('M11.1 23V17.7Q11.1 16.5 12.3 16.5H15.7Q16.9 16.5 16.9 17.7V23', stroke=GREEN_EDGE if active else ink)
    elif name == 'plans':
        body = rect(4.6, 6.1, 18.8, 17.2, 3, fill=blue, stroke=ink)
        if active:
            body += path('M5.7 11V9.1Q5.7 7.2 7.6 7.2H20.4Q22.3 7.2 22.3 9.1V11Z', fill=GREEN, stroke='none')
        body += path('M5.2 11.3H22.8M9.2 4.3V7.9M18.8 4.3V7.9', stroke=ink)
        body += path('M9.5 17.1L12.4 19.6L18.6 14.7', stroke=white, stroke_width=2.2)
    elif name == 'library':
        body = path('M8 4.5H21.5Q23 4.5 23 6V23H8Q5 23 5 20V7.5Q5 4.5 8 4.5Z', fill=blue, stroke=ink)
        body += path('M5.1 20Q5.1 17.5 8 17.5H22.7', stroke=ink)
        body += path('M11.4 11H18.6', stroke=white, stroke_width=2)
        body += rect(10.1,8.2,2.6,5.6,0.9,fill=white,stroke='none')
        body += rect(17.3,8.2,2.6,5.6,0.9,fill=white,stroke='none')
    elif name == 'reminders':
        body = path('M11.2 22.5Q14 25.2 16.8 22.5', stroke=ink)
        body += path('M14 3.5V5.3', stroke=ink)
        body += path('M7 12.3Q7 5.8 14 5.8Q21 5.8 21 12.3V15.2Q21 17 23 19Q23.6 20 22.1 20H5.9Q4.4 20 5 19Q7 17 7 15.2Z', fill=green, stroke=GREEN_EDGE if active else ink)
        body += path('M10.4 12.2Q10.4 9.8 12.4 9', stroke=white, stroke_width=1.9)
    elif name == 'stats':
        body = ''
        for x,y,h in [(4.2,16,7),(11.9,11,12),(19.6,5,18)]:
            body += rect(x,y,4.2,h,1.35,fill=(GREEN if x==19.6 else BLUE) if active else 'none',stroke=(GREEN_EDGE if x==19.6 else ink) if active else ink)
    elif name == 'ranks':
        body = path('M7.4 7H3.8V9.5Q3.8 14 9.4 14.8M20.6 7H24.2V9.5Q24.2 14 18.6 14.8', stroke=ink)
        body += path('M14 17.7V22.5M9.5 23H18.5', stroke=ink)
        body += path('M7.1 4.9H20.9L20.1 11.7Q19.4 17.6 14 18Q8.6 17.6 7.9 11.7Z', fill=green, stroke=GREEN_EDGE if active else ink)
        body += path('M11.2 10.6L13.4 12.5L16.9 8.9', stroke=white, stroke_width=1.9)
    else:
        raise ValueError(name)
    # Home door is knocked out with a mask, retaining the surrounding silhouette.
    defs = ''
    if name == 'home' and active:
        defs = '<defs><mask id="door"><rect width="28" height="28" fill="white"/><path d="M12.15 24V17.7Q12.15 17.55 12.3 17.55H15.7Q15.85 17.55 15.85 17.7V24Z" fill="black"/></mask></defs>'
        body = '<g mask="url(#door)">' + body + '</g>'
    title = f'RepBreak {name} — {"active" if active else "inactive"}'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" role="img" aria-labelledby="title"><title id="title">{title}</title>{defs}<g fill="none" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">{body}</g></svg>\n'


NAMES = ['home', 'plans', 'library', 'reminders', 'stats', 'ranks']
LABELS = ['Home', 'Plan', 'Library', 'Alerts', 'Stats', 'Ranks']
manifest = {'nominalSize': 24, 'viewBox': [0,0,28,28], 'palette': {'inactive': SLATE, 'primary': GREEN, 'primaryEdge': GREEN_EDGE, 'blue': BLUE, 'blueEdge': BLUE_EDGE}, 'icons': []}
verification = []
for name,label in zip(NAMES,LABELS):
    item = {'name': name, 'label': label, 'states': {}}
    for active in (False,True):
        stem = name + ('-active' if active else '')
        svg = artwork(name,active)
        source = SOURCES / f'{stem}.svg'
        source.write_text(svg)
        exports = []
        for scale in (1,2,3):
            size = 24*scale
            target = ASSETS / f'{stem}{"" if scale == 1 else f"@{scale}x"}.png'
            target.write_bytes(resvg_py.svg_to_bytes(svg_string=svg,width=size,height=size))
            image = Image.open(target).convert('RGBA')
            alpha = image.getchannel('A')
            bbox = alpha.getbbox()
            assert image.size == (size,size)
            assert alpha.getextrema() == (0,255)
            assert bbox and bbox[0]>0 and bbox[1]>0 and bbox[2]<size and bbox[3]<size, (target,bbox)
            assert all(image.getpixel(p)[3] == 0 for p in [(0,0),(size-1,0),(0,size-1),(size-1,size-1)])
            entry = {'path':str(target.relative_to(ROOT)),'scale':scale,'width':size,'height':size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
            exports.append(entry)
            verification.append({**entry,'mode':image.mode,'alphaExtrema':alpha.getextrema(),'alphaBounds':bbox})
        item['states']['active' if active else 'inactive'] = {'svg':str(source.relative_to(ROOT)),'png':exports}
    assert (ASSETS/f'{name}.png').read_bytes() != (ASSETS/f'{name}-active.png').read_bytes()
    manifest['icons'].append(item)
(DESIGN/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')

# A designed handoff sheet: large optical inspection plus native-size navigation.
W,H = 1440,1040
sheet = Image.new('RGB',(W,H),'#F4F7F5')
draw = ImageDraw.Draw(sheet)
font_path = '/System/Library/Fonts/Supplemental/Arial.ttf'
bold_path = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
def text(x,y,value,size=20,color='#43515A',bold=False):
    draw.text((x,y),value,font=ImageFont.truetype(bold_path if bold else font_path,size),fill=color)
def icon(name,active,x,y,size):
    source = SOURCES/f'{name}{"-active" if active else ""}.svg'
    im = Image.open(BytesIO(resvg_py.svg_to_bytes(svg_path=str(source),width=size,height=size))).convert('RGBA')
    sheet.paste(im,(x,y),im)
text(64,48,'REPBREAK  /  NAVIGATION',18,'#1899D6',True)
text(64,82,'Small marks. Strong habits.',44,'#293B32',True)
text(64,143,'Six original symbols • Rounded 28-unit geometry • Outline / filled states',21)
for i,(name,label) in enumerate(zip(NAMES,LABELS)):
    x=64+i*220
    draw.rounded_rectangle((x,207,x+208,602),radius=22,fill='#FFFFFF',outline='#E0E7E2',width=2)
    text(x+22,227,f'0{i+1}',15,'#718096',True)
    icon(name,False,x+56,273,96)
    text(x+22,390,'OUTLINE',12,'#718096',True)
    draw.rounded_rectangle((x+20,419,x+188,557),radius=18,fill='#DDF4FF')
    icon(name,True,x+56,438,96)
    text(x+22,573,label,17,'#293B32',True)
text(64,638,'AT ACTUAL SIZE',15,'#1899D6',True)
text(64,664,'24 px exports on white and the existing selected-tab blue surface',20)
for row in (0,1):
    y=712+row*103
    draw.rounded_rectangle((64,y,1372,y+87),radius=18,fill='white',outline='#E0E7E2',width=2)
    for i,(name,label) in enumerate(zip(NAMES,LABELS)):
        cx=168+i*220
        if row:
            draw.rounded_rectangle((cx-45,y+10,cx+45,y+76),radius=12,fill='#DDF4FF',outline=BLUE,width=2)
        # Use the shipped 1x file verbatim; no enlarged preview substitution.
        im=Image.open(ASSETS/f'{name}{"-active" if row else ""}.png').convert('RGBA')
        sheet.paste(im,(cx-12,y+20),im)
        text(cx-len(label)*3,y+49,label,11,BLUE_EDGE if row else SLATE,True)
text(64,946,'SLATE  #718096',14,SLATE,True)
text(340,946,'GREEN  #58CC02',14,GREEN_EDGE,True)
text(650,946,'BLUE  #1CB0F6',14,BLUE_EDGE,True)
text(1050,946,'PNG  1x / 2x / 3x',14,'#43515A',True)
text(64,982,'Original vector artwork. Static React Native assets. No icon font or runtime SVG dependency.',16)
sheet.save(DESIGN/'contact-sheet.png')
assert len(verification)==36
report = {'renderer':'resvg-py (Rust resvg), transparent canvas', 'pngCount':len(verification),'svgCount':len(list(SOURCES.glob('*.svg'))),'checks':['24/48/72 pixel dimensions','RGBA transparent canvas with fully opaque marks','transparent corner pixels','nonempty alpha bounds strictly inside canvas','active/inactive PNG bytes differ for each icon'],'exports':verification}
(DESIGN/'verification.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'svgCount':report['svgCount'],'pngCount':report['pngCount'],'contactSheet':str(DESIGN/'contact-sheet.png'),'checks':'All passed'},indent=2))
