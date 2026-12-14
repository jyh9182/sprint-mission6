"""가상 강사 10명의 에디토리얼 일러스트 프로필 SVG 생성기(v2). 실존 인물이 아니다.
사용: python3 -I scripts/generate-instructor-avatars.py public/assets/instructors
"""
import sys
from pathlib import Path

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)


def shade(hex_color, f):
    """f<1 어둡게, f>1 밝게."""
    h = hex_color.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    if f < 1:
        r, g, b = (int(c * f) for c in (r, g, b))
    else:
        r, g, b = (int(c + (255 - c) * (f - 1)) for c in (r, g, b))
    return f'#{r:02x}{g:02x}{b:02x}'


BGS = {
    'sage': ('#e4ece6', '#cbd9d0'),
    'blue': ('#e6eaf2', '#cdd5e3'),
    'cream': ('#f3ece2', '#e3d5c2'),
    'blush': ('#f4e7e1', '#e6cfc5'),
    'lavender': ('#ece8f1', '#d7d0e2'),
}
SKINS = {'fair': '#f4d9c6', 'light': '#eec7aa', 'medium': '#e0b18f', 'tan': '#cc9670', 'deep': '#b47f5c'}

# 이름, 헤어, 머리색, 피부, 옷 종류, 옷 색, 안쪽 색, 배경, 눈, 안경, 귀걸이
PEOPLE = [
    ('kim-minjun', 'short', '#2c2320', 'light', 'crew', '#b98e5e', None, 'sage', 'open', False, False),
    ('lee-seoyeon', 'long', '#231c19', 'fair', 'turtle', '#e8dfd2', None, 'blush', 'smile', False, True),
    ('park-dohyun', 'textured', '#1d1a19', 'medium', 'tee', '#2f343b', None, 'blue', 'open', False, False),
    ('choi-yuna', 'bob', '#3b2a22', 'fair', 'collar', '#2f3e55', '#f4f1ea', 'cream', 'open', False, False),
    ('jung-hajun', 'curly', '#1f1916', 'tan', 'cardigan', '#b5694b', '#efe6d8', 'cream', 'smile', False, False),
    ('han-soyul', 'bun', '#4a3426', 'light', 'turtle', '#7a3b42', None, 'lavender', 'open', False, True),
    ('yoon-jaewon', 'sidepart', '#5d5650', 'light', 'collar', '#e9e4da', '#2f3e55', 'blue', 'open', True, False),
    ('kang-yerin', 'wavy', '#7a5a40', 'fair', 'crew', '#5f7a64', None, 'blush', 'smile', False, True),
    ('oh-taemin', 'buzz', '#1b1817', 'medium', 'tee', '#3f5a4c', None, 'sage', 'open', False, False),
    ('song-gaeun', 'bobbangs', '#171414', 'light', 'cardigan', '#6b6a4a', '#ece6da', 'lavender', 'open', True, True),
]

FACE = 'M64 88C64 60 78 46 96 46C114 46 128 60 128 88C128 110 117 128 96 132C75 128 64 110 64 88Z'


def hair_back(style):
    return {
        'long': 'M58 92C56 54 74 36 96 36C118 36 136 54 134 92L138 168C126 176 110 172 96 170C82 172 66 176 54 168Z',
        'wavy': 'M56 94C54 54 74 36 96 36C118 36 138 54 136 94C138 118 146 132 140 152C146 166 132 178 118 172C108 178 84 178 74 172C60 178 46 166 52 152C46 132 54 118 56 94Z',
        'bob': 'M58 90C56 56 74 38 96 38C118 38 136 56 134 90L136 126C130 136 120 138 112 134H80C72 138 62 136 56 126Z',
        'bobbangs': 'M58 90C56 56 74 38 96 38C118 38 136 56 134 90L136 122C130 132 120 134 112 130H80C72 134 62 132 56 122Z',
        'bun': '',
    }.get(style, '')


def hair_front(style):
    return {
        'short': 'M62 88C58 58 74 38 98 38C121 38 136 55 131 86C128 72 122 63 113 58C104 66 86 68 72 62C67 69 64 77 62 88Z',
        'sidepart': 'M62 90C58 58 74 38 97 38C121 38 136 56 131 88C129 74 124 64 116 58C98 56 80 60 70 70C66 76 64 82 62 90Z',
        'textured': 'M62 86C58 60 68 44 80 40L84 32 90 38 96 28 101 37 108 30 111 39 119 36 119 45C131 52 135 68 131 86C126 72 118 62 106 58C92 64 78 64 70 62C66 68 64 76 62 86Z',
        'buzz': 'M64 82C64 58 78 44 96 44C114 44 128 58 128 82C122 70 110 62 96 62C82 62 70 70 64 82Z',
        'long': 'M96 42C78 42 62 56 61 92L60 150C68 148 70 126 70 104C70 78 80 60 96 52C112 60 122 78 122 104C122 126 124 148 132 150L131 92C130 56 114 42 96 42Z',
        'wavy': 'M96 42C76 42 60 58 60 92C58 112 62 132 56 150C70 146 72 122 72 104C72 80 82 62 96 54C110 62 120 80 120 104C120 122 122 146 136 150C130 132 134 112 132 92C132 58 116 42 96 42Z',
        'bob': 'M96 42C76 42 60 58 61 92L62 122C68 120 70 108 70 96C70 76 82 60 98 56C110 62 120 76 122 96C122 108 124 120 130 122L131 92C132 58 116 42 96 42Z',
        'bobbangs': 'M96 40C76 40 60 56 61 92L62 120C68 118 69 104 69 92C70 82 72 76 76 74C90 78 106 78 120 74C123 80 123 90 123 92C123 104 124 118 130 120L131 92C132 56 116 40 96 40Z',
        'bun': 'M63 88C61 60 76 44 96 44C116 44 131 60 129 88C125 72 114 60 98 58C86 62 72 68 63 88Z',
    }.get(style, '')


def curly():
    pts = [(66, 74, 12), (70, 58, 13), (82, 46, 14), (98, 42, 15), (114, 46, 14), (125, 58, 13), (128, 74, 11), (90, 52, 12), (106, 52, 12)]
    return ''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x, y, r in pts)


def clothes(kind, c, inner):
    dark = shade(c, .82)
    body = f'<path d="M16 224C20 180 50 156 96 154C142 156 172 180 176 224Z" fill="url(#cloth)"/>'
    if kind == 'crew':
        return body + f'<path d="M78 156C82 166 110 166 114 156" fill="none" stroke="{dark}" stroke-width="4" stroke-linecap="round"/>'
    if kind == 'tee':
        return body + f'<path d="M80 156C84 168 108 168 112 156" fill="none" stroke="{dark}" stroke-width="3" stroke-linecap="round"/><path d="M44 190C48 204 48 214 46 224M148 190C144 204 144 214 146 224" stroke="{dark}" stroke-width="2" fill="none" opacity=".5"/>'
    if kind == 'turtle':
        return body + f'<path d="M80 144C80 138 112 138 112 144V158C112 166 80 166 80 158Z" fill="{shade(c, .93)}"/><path d="M81 150C90 154 102 154 111 150M81 156C90 160 102 160 111 156" stroke="{dark}" stroke-width="1.2" fill="none" opacity=".55"/>'
    if kind == 'collar':
        return (body + f'<path d="M84 154L96 178L108 154" fill="{inner}"/>'
                f'<path d="M83 148L70 170L92 176L96 162Z" fill="{shade(c, 1.1)}" stroke="{dark}" stroke-width="1.2" stroke-linejoin="round"/>'
                f'<path d="M109 148L122 170L100 176L96 162Z" fill="{shade(c, 1.1)}" stroke="{dark}" stroke-width="1.2" stroke-linejoin="round"/>'
                f'<circle cx="96" cy="190" r="2" fill="{dark}"/><circle cx="96" cy="206" r="2" fill="{dark}"/>')
    if kind == 'cardigan':
        return (body + f'<path d="M80 156C84 170 108 170 112 156L104 224H88Z" fill="{inner}"/>'
                f'<path d="M80 156L90 224M112 156L102 224" stroke="{dark}" stroke-width="3" fill="none"/>'
                f'<circle cx="99" cy="196" r="2" fill="{dark}"/><circle cx="98" cy="212" r="2" fill="{dark}"/>')
    return body


def eyes(kind):
    if kind == 'smile':
        return '<path d="M76 92Q82 87 88 92M104 92Q110 87 116 92" fill="none" stroke="#2a201b" stroke-width="2.6" stroke-linecap="round"/>'
    return ('<ellipse cx="82" cy="92" rx="3.2" ry="3.8" fill="#2a201b"/><ellipse cx="110" cy="92" rx="3.2" ry="3.8" fill="#2a201b"/>'
            '<circle cx="83.2" cy="90.6" r="1" fill="#fff"/><circle cx="111.2" cy="90.6" r="1" fill="#fff"/>')


def avatar(p):
    name, style, hair, skin_key, kind, cloth, inner, bg_key, eye, glasses, earrings = p
    skin = SKINS[skin_key]
    skin_dk = shade(skin, .86)
    bg1, bg2 = BGS[bg_key]
    hair_hi = shade(hair, 1.25)
    lip = shade(skin, .68)
    brow = shade(hair, .9) if hair != '#5d5650' else '#4a4540'

    back = hair_back(style)
    back_svg = f'<path d="{back}" fill="url(#hair)"/>' if back else ''
    if style == 'bun':
        back_svg = f'<circle cx="96" cy="34" r="17" fill="url(#hair)"/><path d="M84 30Q96 22 108 30" stroke="{hair_hi}" stroke-width="2" fill="none" opacity=".6"/>'
    if style == 'curly':
        front_svg = f'<g fill="url(#hair)">{curly()}</g>'
    else:
        front_svg = f'<path d="{hair_front(style)}" fill="url(#hair)"/>'
        if style in ('short', 'sidepart', 'long', 'wavy', 'bob', 'bobbangs', 'bun'):
            front_svg += f'<path d="M80 50Q96 44 114 52" stroke="{hair_hi}" stroke-width="2.5" fill="none" opacity=".45" stroke-linecap="round"/>'

    glass = ('<g fill="none" stroke="#3a332e" stroke-width="2"><rect x="72" y="84" width="20" height="16" rx="7"/>'
             '<rect x="100" y="84" width="20" height="16" rx="7"/><path d="M92 91Q96 88 100 91M72 90L65 88M120 90L127 88"/></g>') if glasses else ''
    ear_ring = '<circle cx="64" cy="106" r="2.4" fill="#d4b15f"/><circle cx="128" cy="106" r="2.4" fill="#d4b15f"/>' if earrings else ''

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 224" width="192" height="224">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{bg1}"/><stop offset="1" stop-color="{bg2}"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".38" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{hair_hi}"/><stop offset=".55" stop-color="{hair}"/></linearGradient>
<linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{shade(cloth, 1.06)}"/><stop offset="1" stop-color="{shade(cloth, .88)}"/></linearGradient>
<linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{shade(skin, 1.04)}"/><stop offset="1" stop-color="{shade(skin, .95)}"/></linearGradient>
<radialGradient id="blush"><stop offset="0" stop-color="#e48c7e" stop-opacity=".38"/><stop offset="1" stop-color="#e48c7e" stop-opacity="0"/></radialGradient>
</defs>
<rect width="192" height="224" fill="url(#bg)"/>
<rect width="192" height="224" fill="url(#glow)"/>
{back_svg}
<path d="M84 118H108V152C104 158 88 158 84 152Z" fill="{skin_dk}"/>
{clothes(kind, cloth, inner)}
<ellipse cx="64" cy="94" rx="5.5" ry="8.5" fill="{skin_dk}"/><ellipse cx="128" cy="94" rx="5.5" ry="8.5" fill="{skin_dk}"/>
{ear_ring}
<path d="{FACE}" fill="url(#skin)"/>
<path d="M78 124C86 132 106 132 114 124C108 130 100 133 96 133C92 133 84 130 78 124Z" fill="{skin_dk}" opacity=".5"/>
{front_svg}
<path d="M75 82Q82 78 89 81M103 81Q110 78 117 82" fill="none" stroke="{brow}" stroke-width="2.4" stroke-linecap="round"/>
{eyes(eye)}
<path d="M96 96Q93 104 95 107Q97 108 99 107" fill="none" stroke="{skin_dk}" stroke-width="1.8" stroke-linecap="round"/>
<circle cx="78" cy="106" r="9" fill="url(#blush)"/><circle cx="114" cy="106" r="9" fill="url(#blush)"/>
<path d="M88 114Q96 121 104 114Q96 117 88 114Z" fill="{lip}"/>
{glass}
</svg>
'''


for p in PEOPLE:
    (OUT / f'{p[0]}.svg').write_text(avatar(p), encoding='utf-8')
print('generated', len(PEOPLE))
