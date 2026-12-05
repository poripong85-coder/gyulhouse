"""admin.html 을 Code.gs 안의 ADMIN_HTML 로 넣어서, 붙여 넣을 파일을 Code.gs 하나로 만든다."""
import pathlib, re
here = pathlib.Path(__file__).parent
code = (here / "Code.gs").read_text(encoding="utf-8")
html = (here / "admin.html").read_text(encoding="utf-8")
lit = html.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")
block = "// ==ADMIN_HTML_START==\nconst ADMIN_HTML = `" + lit + "`;\n// ==ADMIN_HTML_END=="
code = re.sub(r"// ==ADMIN_HTML_START==.*?// ==ADMIN_HTML_END==", lambda m: block, code, flags=re.S)
(here / "Code.gs").write_text(code, encoding="utf-8")
print("Code.gs 에 admin.html 을 넣었어요:", len(code), "bytes")
