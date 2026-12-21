#!/usr/bin/env python3
"""Fabrique les pages du récap hebdo à partir des fichiers hebdo/*.md.

Lancé automatiquement par GitHub Actions avant chaque publication.
Produit : hebdo/<numéro>.html, hebdo/index.html, hebdo/index.json et sitemap.xml.
Aucune dépendance : seulement la bibliothèque standard de Python.
"""
import html
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
HEBDO = ROOT / "hebdo"
SITE = "https://castellipaul75-afk.github.io/Ai.news/"
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
        "septembre", "octobre", "novembre", "décembre"]


def date_fr(iso):
    try:
        d = date.fromisoformat(iso)
    except ValueError:
        return iso
    return f"{d.day} {MOIS[d.month - 1]} {d.year}"


def inline(text):
    """Gras, italique et liens ; tout le reste est échappé."""
    t = html.escape(text, quote=False)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)",
               lambda m: f'<a href="{html.escape(m.group(2))}" target="_blank" rel="noopener">{m.group(1)}</a>', t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])", r"<em>\1</em>", t)
    return t


def markdown(md):
    """Sous-ensemble de Markdown : ## titres, paragraphes, > citations, - listes."""
    out, para, quote, items = [], [], [], []

    def flush():
        if para:
            out.append(f"<p>{inline(' '.join(para))}</p>")
            para.clear()
        if quote:
            out.append(f"<blockquote>{inline(' '.join(quote))}</blockquote>")
            quote.clear()
        if items:
            out.append("<ul>" + "".join(f"<li>{inline(i)}</li>" for i in items) + "</ul>")
            items.clear()

    for raw in md.splitlines():
        line = raw.strip()
        if not line:
            flush()
        elif line.startswith("## "):
            flush()
            out.append(f"</section><section class=\"sujet\"><h2>{inline(line[3:])}</h2>")
        elif line.startswith("### "):
            flush()
            out.append(f"<h3>{inline(line[4:])}</h3>")
        elif line.startswith(">"):
            if para or items:
                flush()
            quote.append(line.lstrip("> ").strip())
        elif line.startswith(("- ", "* ")):
            if para or quote:
                flush()
            items.append(line[2:])
        else:
            if quote or items:
                flush()
            para.append(line)
    flush()
    body = "<section>" + "".join(out) + "</section>"
    return body.replace("<section></section>", "")


def parse(path):
    text = path.read_text(encoding="utf-8")
    meta, body = {}, text
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", text, re.S)
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip().lower()] = v.strip().strip('"')
        body = m.group(2)
    slug = path.stem.lower()
    return {
        "slug": slug,
        "title": meta.get("titre") or f"Récap IA {slug}",
        "week": meta.get("semaine", ""),
        "date": meta.get("date", ""),
        "intro": meta.get("intro", ""),
        "count": len(re.findall(r"^## ", body, re.M)),
        "url": f"hebdo/{slug}.html",
        "body": body,
    }


HEAD = """<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#070505">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{ogtype}">
<meta property="og:site_name" content="AI News Center">
<meta property="og:locale" content="fr_FR">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{site}icons/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="../manifest.webmanifest">
<link rel="icon" href="../icons/favicon-64.png">
<link rel="apple-touch-icon" href="../icons/apple-touch-180.png">
<link rel="stylesheet" href="../css/app.css">
<script type="application/ld+json">{jsonld}</script>
</head>
<body>
<div class="page">
  <header>
    <a class="brand" href="../"><img src="../icons/logo-256.png" alt="" width="44" height="44"><span>AI News <em>Center</em></span></a>
    <a class="btn holo" href="../">Voir l'actu du jour</a>
  </header>
"""
FOOT = """
</div>
<script src="../js/assistant.js"></script>
</body>
</html>
"""


def page_issue(it, prev, nxt):
    url = SITE + it["url"]
    desc = it["intro"] or f"Les infos IA à retenir de la semaine, sélectionnées et commentées : {it['count']} sujets."
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": it["title"], "description": desc,
          "datePublished": it["date"], "inLanguage": "fr-FR", "url": url, "image": SITE + "icons/og-image.png",
          "author": {"@type": "Organization", "name": "AI News Center", "url": SITE},
          "publisher": {"@type": "Organization", "name": "AI News Center", "logo": {"@type": "ImageObject", "url": SITE + "icons/icon-512.png"}}}
    e = html.escape
    nav = "".join([
        f'<a class="btn" href="{e(prev["slug"])}.html">Récap précédent</a>' if prev else "",
        '<a class="btn" href="./">Tous les récaps</a>',
        f'<a class="btn" href="{e(nxt["slug"])}.html">Récap suivant</a>' if nxt else "",
    ])
    wk = re.search(r"[sS](\d+)$", it["week"] or "")
    sub = ", ".join(x for x in [f"semaine {int(wk.group(1))}" if wk else "", f"publié le {date_fr(it['date'])}" if it["date"] else ""] if x)
    return (HEAD.format(title=e(it["title"]) + " | AI News Center", desc=e(desc), url=url, ogtype="article", site=SITE,
                        jsonld=json.dumps(ld, ensure_ascii=False).replace("</", "<\\/"))
            + f"""  <main class="issue">
    <p class="kicker"><a href="./">Récap hebdo</a>{(" &nbsp;" + e(sub)) if sub else ""}</p>
    <h1>{e(it["title"])}</h1>
    {f'<p class="lede">{inline(it["intro"])}</p>' if it["intro"] else ""}
    {markdown(it["body"])}
    <nav class="issue-nav">{nav}</nav>
  </main>""" + FOOT)


def page_index(issues):
    e = html.escape
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Récap hebdo de l'IA", "url": SITE + "hebdo/", "inLanguage": "fr-FR"}
    items = "".join(f"""
    <a class="issue-card" href="{e(i['slug'])}.html">
      <span class="issue-when">{e(date_fr(i['date']) if i['date'] else i['week'])}</span>
      <strong>{e(i['title'])}</strong>
      {f'<span>{e(i["intro"])}</span>' if i['intro'] else ''}
      <span class="issue-count">{i['count']} sujet{'s' if i['count'] > 1 else ''}</span>
    </a>""" for i in issues)
    empty = '<p class="lede">Le premier récap hebdo arrive bientôt.</p>'
    return (HEAD.format(title="Récap hebdo de l'IA : l'essentiel de la semaine commenté | AI News Center",
                        desc="Chaque semaine, une sélection des actualités de l'intelligence artificielle à retenir, avec un avis personnel sur chaque sujet.",
                        url=SITE + "hebdo/", ogtype="website", site=SITE, jsonld=json.dumps(ld, ensure_ascii=False))
            + f"""  <main>
    <h1>Récap hebdo</h1>
    <p class="lede">Chaque semaine, les infos IA à retenir, choisies et commentées à la main.</p>
    <div class="issue-list">{items or empty}</div>
  </main>""" + FOOT)


def sitemap(issues):
    urls = [(SITE, "hourly", "1.0", None), (SITE + "apropos.html", "monthly", "0.6", None), (SITE + "hebdo/", "weekly", "0.8", None)]
    urls += [(SITE + i["url"], "monthly", "0.7", i["date"]) for i in issues]
    rows = "".join(
        f"  <url><loc>{html.escape(u)}</loc>{f'<lastmod>{d}</lastmod>' if d else ''}<changefreq>{c}</changefreq><priority>{p}</priority></url>\n"
        for u, c, p, d in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}</urlset>\n'


def main():
    files = sorted(p for p in HEBDO.glob("*.md") if not p.name.startswith(("_", ".")) and p.name.lower() != "readme.md")
    issues = sorted((parse(p) for p in files), key=lambda i: (i["date"], i["slug"]), reverse=True)
    for k, it in enumerate(issues):
        prev = issues[k + 1] if k + 1 < len(issues) else None
        nxt = issues[k - 1] if k > 0 else None
        (HEBDO / f"{it['slug']}.html").write_text(page_issue(it, prev, nxt), encoding="utf-8")
    (HEBDO / "index.html").write_text(page_index(issues), encoding="utf-8")
    (HEBDO / "index.json").write_text(json.dumps(
        [{k: v for k, v in i.items() if k != "body"} for i in issues], ensure_ascii=False, indent=1), encoding="utf-8")
    (ROOT / "sitemap.xml").write_text(sitemap(issues), encoding="utf-8")
    print(f"{len(issues)} récap(s) hebdo publié(s)")


if __name__ == "__main__":
    main()
