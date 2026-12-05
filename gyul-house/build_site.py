"""귤 하우스 페이지(claude.ai 아티팩트 원본)를 일반 호스팅용 site/index.html 로 만든다.

사용법:
  python3 build_site.py 원본.html
신청 설문 주소(APPLY_LINKS)와 리틀리 주소(LINKS)는 원본 html 맨 위 설정에서 고쳐요.
"""
import sys, pathlib

src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
cut = src.index('<div class="wrap">')
head_part, body_part = src[:cut], src[cut:]

reset = (":root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}"
         "body{margin:0;font:14px/1.5 system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}")
og = ('<meta name="description" content="중문을 똑똑 두드리면 귤이 문을 열고 나와 집 안을 안내해 줘요. 귤껍질 작가의 첫 집, 온라인 집들이.">\n'
      '<meta property="og:type" content="website">\n'
      '<meta property="og:title" content="귤 하우스 · 온라인 집들이">\n'
      '<meta property="og:description" content="중문을 똑똑 두드리면 귤이 나와 집 안을 안내해 줘요.">\n'
      '<meta property="og:url" content="https://gyulhouse.com/">\n'
      '<meta property="og:image" content="https://gyulhouse.com/og.png">\n'
      '<meta property="og:image:width" content="1200">\n'
      '<meta property="og:image:height" content="630">\n'
      '<meta name="twitter:card" content="summary_large_image">\n'
      '<link rel="icon" href="favicon.svg" type="image/svg+xml">\n'
      '<link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png">\n'
      '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n')
out = ('<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
       + og + '<style>' + reset + '</style>\n' + head_part.strip() + '\n</head>\n<body>\n'
       + body_part.strip() + '\n</body>\n</html>\n')
here = pathlib.Path(__file__).parent
import shutil
for f in ("favicon.svg", "favicon-32.png", "apple-touch-icon.png"):
    shutil.copy(here / "logo" / f, here / "site" / f)
dest = here / "site" / "index.html"
dest.write_text(out, encoding="utf-8")
print("만들었어요:", dest)

# GitHub Pages: 저장소 맨 위 docs/ 폴더에도 같은 파일을 둔다 (Settings → Pages → 브랜치 /docs)
docs = here.parent / "docs"
docs.mkdir(exist_ok=True)
for f in (here / "site").iterdir():
    if f.is_file():
        shutil.copy(f, docs / f.name)
(docs / "CNAME").write_text("gyulhouse.com\n", encoding="utf-8")
(docs / ".nojekyll").write_text("", encoding="utf-8")
print("GitHub Pages 용 docs/ 도 만들었어요:", docs)
