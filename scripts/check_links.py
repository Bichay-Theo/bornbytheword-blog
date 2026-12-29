import os
import glob
import re
from urllib.parse import unquote

content_dir = r"C:\Users\Boaz\.gemini\antigravity\scratch\bornbytheword-blog\content"
public_dir = r"C:\Users\Boaz\.gemini\antigravity\scratch\bornbytheword-blog\public"

LANGS = {"am", "sw", "shi", "kab", "tmh", "mas", "yo"}

all_md_files = glob.glob(os.path.join(content_dir, "**", "*.md"), recursive=True)

valid_post_slugs = set()
valid_page_slugs = set()
arabic_posts = set()
translations = []

for f in all_md_files:
    basename = os.path.basename(f)
    if basename.endswith(".draft"):
        continue
    is_page = os.path.basename(os.path.dirname(f)) == "pages"

    m = re.match(r"(.*)\.([a-z]{2,3})\.md$", basename)
    if m and m.group(2) in LANGS:
        slug, lang = m.groups()
        if not is_page:
            translations.append((f, slug, lang))
            valid_post_slugs.add(slug)
        else:
            valid_page_slugs.add(slug)
    else:
        slug = basename[:-3].replace(" ", "-")
        if not is_page:
            arabic_posts.add(slug)
            valid_post_slugs.add(slug)
        else:
            valid_page_slugs.add(slug)

errors = []

for f, slug, lang in translations:
    if slug not in arabic_posts:
        errors.append(
            f"[Translation Error] Translation {os.path.basename(f)} has no base Arabic post for slug '{slug}'"
        )

link_re = re.compile(r"(!?\[[^\]]*\])\(([^)]+)\)|(?:href|src)=[\"']([^\"']+)[\"']")
STATIC_ROUTES = {"/", "/atlas", "/atlas/", "/timeline", "/timeline/"} | {f"/{l}" for l in LANGS} | {f"/{l}/" for l in LANGS}

for f in sorted(all_md_files):
    with open(f, "r", encoding="utf-8") as file:
        content = file.read()
    rel_name = os.path.relpath(f, content_dir)

    for m in link_re.finditer(content):
        is_img = bool(m.group(1) and m.group(1).startswith("!"))
        url = (m.group(2) or m.group(3) or "").strip()
        if not url or url.startswith(("#", "mailto:", "logosref:")):
            continue
        if url.startswith("https://bichay-theo.github.io/bornbytheword-blog"):
            url = url[len("https://bichay-theo.github.io/bornbytheword-blog"):] or "/"
        elif url.startswith(("http://", "https://")):
            continue
        if url.startswith("/bornbytheword-blog"):
            url = url[len("/bornbytheword-blog"):] or "/"

        clean = unquote(url.split("#")[0].split("?")[0]).strip()
        if not clean:
            continue

        if is_img or clean.startswith("/images/"):
            local_path = os.path.join(public_dir, clean.lstrip("/"))
            if not os.path.exists(local_path):
                errors.append(f"[Image Error] Missing image '{url}' in {rel_name}")
        elif not clean.startswith("/"):
            errors.append(f"[Relative Link Error] Missing leading '/' on '{url}' in {rel_name}")
        else:
            if clean in STATIC_ROUTES:
                continue
            stripped = clean.strip("/")
            if stripped.startswith("p/"):
                page_slug = stripped[2:]
                if page_slug not in valid_page_slugs:
                    errors.append(f"[Link Error] Broken page link '{url}' in {rel_name}")
            elif stripped not in valid_post_slugs:
                errors.append(f"[Link Error] Broken internal link '{url}' in {rel_name}")

if not errors:
    print("All checks passed! No broken links or missing images found.")
else:
    print("Found errors:")
    for e in errors:
        print(e)
    raise SystemExit(1)
