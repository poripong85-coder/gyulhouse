"""귤 하우스 페이지(claude.ai 아티팩트 원본)를 일반 호스팅용 site/index.html 로 만든다.

사용법:
  python3 build_site.py 원본.html [신청받을_웹앱_주소] [리틀리_주소]
"""
import sys, pathlib, re

src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
submit_url = sys.argv[2] if len(sys.argv) > 2 else ""
meetup_url = sys.argv[3] if len(sys.argv) > 3 else ""

for url in (submit_url, meetup_url):
    if url and not url.startswith("https://"):
        sys.exit("주소는 https:// 로 시작해야 해요: " + url)

cut = src.index('<div class="wrap">')
head_part, body_part = src[:cut], src[cut:]
body_part = body_part.replace("const SUBMIT_URL = '';", "const SUBMIT_URL = '%s';" % submit_url, 1)
body_part = body_part.replace("  meetup: ''", "  meetup: '%s'" % meetup_url, 1)
body_part = body_part.replace("const SUBMIT_MODE = 'link';", "const SUBMIT_MODE = 'fetch';", 1)

reset = (":root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}"
         "body{margin:0;font:14px/1.5 system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}")
og = ('<meta name="description" content="중문을 똑똑 두드리면 귤이 문을 열고 나와 집 안을 안내해 줘요. 귤껍질 작가의 첫 집, 온라인 집들이.">\n'
      '<meta property="og:type" content="website">\n'
      '<meta property="og:title" content="귤 하우스 · 온라인 집들이">\n'
      '<meta property="og:description" content="중문을 똑똑 두드리면 귤이 나와 집 안을 안내해 줘요.">\n'
      '<meta property="og:image" content="og.png">\n')
out = ('<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
       + og + '<style>' + reset + '</style>\n' + head_part.strip() + '\n</head>\n<body>\n'
       + body_part.strip() + '\n</body>\n</html>\n')
dest = pathlib.Path(__file__).parent / "site" / "index.html"
dest.write_text(out, encoding="utf-8")
print("만들었어요:", dest, "| 신청 주소", "있음" if submit_url else "없음(미리보기)", "| 리틀리", "있음" if meetup_url else "없음")
