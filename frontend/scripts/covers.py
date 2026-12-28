#!/usr/bin/env python3
"""
Génère l'image de couverture (1200 x 630) de chaque article publié du blog.

    python3 scripts/covers.py            # crée les images manquantes
    python3 scripts/covers.py --toutes   # régénère toutes les images

Les images sont écrites dans public/images/articles/<slug>.png et le champ
`image` de l'article est mis à jour dans src/data/blogData.json.

Champs facultatifs d'un article, utilisés pour la couverture :
  - chiffreCle      : grand chiffre affiché (ex. "71,9 Md€")
  - chiffreLegende  : légende courte sous le chiffre (ex. "d'intérêts prévus en 2027")

Chaque article reçoit une combinaison différente de fond et de motif,
calculée à partir de son slug : deux articles n'ont pas la même image.
Dépendance : Pillow (pip install pillow).
"""
import hashlib
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFont

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DONNEES = os.path.join(RACINE, 'src', 'data', 'blogData.json')
SORTIE = os.path.join(RACINE, 'public', 'images', 'articles')
SITE = 'https://dettefrancaise.fr'
L, H = 1200, 630

# Palette du site (src/styles/site.css)
BLANC, NOIR, ROUGE, TRAME, GRIS = '#ffffff', '#000000', '#d4211b', '#f2f2f2', '#5c5c5c'
THEMES = [
    {'fond': BLANC, 'texte': NOIR, 'accent': ROUGE, 'motif': NOIR, 'doux': '#d6d6d6'},
    {'fond': NOIR, 'texte': BLANC, 'accent': ROUGE, 'motif': BLANC, 'doux': '#3a3a3a'},
    {'fond': ROUGE, 'texte': BLANC, 'accent': NOIR, 'motif': BLANC, 'doux': '#e8605b'},
    {'fond': TRAME, 'texte': NOIR, 'accent': ROUGE, 'motif': NOIR, 'doux': '#cfcfcf'},
]

POLICES = {
    'titre': ['/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'],
    'chiffre': ['/usr/share/fonts/opentype/inter/InterDisplay-Black.otf',
                '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',
                '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'],
    'petit': ['/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'],
}


def police(nom, taille):
    for chemin in POLICES[nom]:
        if os.path.exists(chemin):
            return ImageFont.truetype(chemin, taille)
    return ImageFont.load_default(taille)


def graine(slug):
    return int(hashlib.sha256(slug.encode()).hexdigest(), 16)


def couper(draw, texte, fonte, largeur):
    lignes, ligne = [], ''
    for mot in texte.split():
        essai = (ligne + ' ' + mot).strip()
        if draw.textlength(essai, font=fonte) <= largeur:
            ligne = essai
        else:
            if ligne:
                lignes.append(ligne)
            ligne = mot
    if ligne:
        lignes.append(ligne)
    return lignes


# ---------- Motifs (zone droite : x de 760 à 1140, y de 150 à 540) ----------
def motif_barres(d, t, r):
    n, x0, base, larg = 9, 770, 540, 34
    v = 120
    for i in range(n):
        v = max(60, min(380, v + r.randint(-10, 45)))
        couleur = t['accent'] if i == n - 1 else t['motif']
        d.rectangle([x0 + i * 41, base - v, x0 + i * 41 + larg, base], fill=couleur)
    d.line([760, base + 2, 1140, base + 2], fill=t['motif'], width=3)


def motif_courbe(d, t, r):
    pts, y = [], 470
    for i in range(13):
        y = max(170, min(520, y - r.randint(-12, 38)))
        pts.append((770 + i * 30, y))
    d.polygon(pts + [(1130, 540), (770, 540)], fill=t['doux'])
    d.line(pts, fill=t['motif'], width=6, joint='curve')
    x, y = pts[-1]
    d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=t['accent'])
    d.line([760, 542, 1140, 542], fill=t['motif'], width=3)


def motif_points(d, t, r):
    colonnes, lignes, pas = 10, 10, 38
    rouges = set(r.sample(range(colonnes * lignes), r.randint(8, 22)))
    for i in range(colonnes * lignes):
        cx, cy = 790 + (i % colonnes) * pas, 175 + (i // colonnes) * pas
        couleur = t['accent'] if i in rouges else t['doux']
        d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=couleur)


def motif_anneau(d, t, r):
    cx, cy, ray = 950, 345, 175
    part = r.randint(55, 85)
    d.ellipse([cx - ray, cy - ray, cx + ray, cy + ray], fill=t['doux'])
    d.pieslice([cx - ray, cy - ray, cx + ray, cy + ray], -90, -90 + part * 3.6, fill=t['accent'])
    ri = 105
    d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=t['fond'])


def motif_bandes(d, t, r):
    y = 180
    for i in range(6):
        long = r.randint(120, 370)
        couleur = t['accent'] if i == r.randint(0, 5) else t['motif']
        d.rectangle([770, y, 770 + long, y + 34], fill=couleur)
        y += 60


def motif_escalier(d, t, r):
    x, y = 770, 530
    pas_x = 46
    for i in range(8):
        h = r.randint(20, 48)
        d.rectangle([x, y - h, x + pas_x, 540], fill=t['doux'])
        d.line([x, y - h, x + pas_x, y - h], fill=t['motif'], width=6)
        if i < 7:
            d.line([x + pas_x, y - h, x + pas_x, y - h - r.randint(0, 6)], fill=t['motif'], width=6)
        y -= h
        x += pas_x
    d.rectangle([x - 18, y - 18, x + 4, y + 4], fill=t['accent'])


MOTIFS = [motif_barres, motif_courbe, motif_points, motif_anneau, motif_bandes, motif_escalier]


def choisir_styles(publies):
    """Attribue un fond et un motif à chaque article, du plus ancien au plus récent.

    L'ordre de préférence vient du slug ; on écarte le fond de l'article
    précédent et les motifs des trois articles précédents, pour que deux
    articles proches dans la liste ne se ressemblent jamais. Un nouvel
    article ne change pas les choix faits pour les anciens.
    """
    styles, fonds, motifs = {}, [], []
    for article in reversed(publies):
        s = graine(article['slug'])
        combos = [(f, m) for f in range(len(THEMES)) for m in range(len(MOTIFS))]
        combos.sort(key=lambda c: hashlib.sha256(f"{s}-{c}".encode()).hexdigest())
        choix = next((c for c in combos if c[0] not in fonds[-1:] and c[1] not in motifs[-3:]), combos[0])
        styles[article['slug']] = choix
        fonds.append(choix[0])
        motifs.append(choix[1])
    return styles


def couverture(article, style):
    s = graine(article['slug'])
    t = THEMES[style[0]]
    motif = MOTIFS[style[1]]
    r = random.Random(s)

    img = Image.new('RGB', (L, H), t['fond'])
    d = ImageDraw.Draw(img)

    # Bandeau haut : filet épais, nom du site, rubrique
    d.rectangle([60, 56, 1140, 62], fill=t['texte'])
    d.text((60, 82), 'DETTEFRANCAISE.FR', font=police('petit', 24), fill=t['texte'])
    rubrique = (article.get('tags') or [article.get('category', '')])[0].upper()
    fp = police('petit', 24)
    d.text((1140 - d.textlength(rubrique, font=fp), 82), rubrique, font=fp, fill=t['accent'])

    motif(d, t, r)

    # Texte à gauche
    largeur = 640
    y = 160
    chiffre = article.get('chiffreCle')
    if chiffre:
        taille = 150
        while taille > 70 and d.textlength(chiffre, font=police('chiffre', taille)) > largeur:
            taille -= 6
        fc = police('chiffre', taille)
        d.text((56, y - 20), chiffre, font=fc, fill=t['accent'] if t['fond'] != ROUGE else t['texte'])
        y += taille + 2
        if article.get('chiffreLegende'):
            fl = police('petit', 30)
            d.text((62, y), article['chiffreLegende'], font=fl, fill=t['texte'])
            y += 60
        y += 18
        taille_titre = 40
    else:
        y += 20
        taille_titre = 64

    titre = article['title']
    while True:
        ft = police('titre', taille_titre)
        lignes = couper(d, titre, ft, largeur)
        if y + len(lignes) * taille_titre * 1.12 <= 560 or taille_titre <= 30:
            break
        taille_titre -= 4
    for ligne in lignes:
        d.text((60, y), ligne, font=ft, fill=t['texte'])
        y += int(taille_titre * 1.12)

    d.rectangle([60, 578, 200, 586], fill=t['accent'])
    return img


def main():
    toutes = '--toutes' in sys.argv
    with open(DONNEES, encoding='utf-8') as f:
        donnees = json.load(f)
    os.makedirs(SORTIE, exist_ok=True)
    publies = [a for a in donnees['articles'] if a.get('status') == 'published']
    faits = 0
    styles = choisir_styles(publies)
    for article in publies:
        fichier = os.path.join(SORTIE, f"{article['slug']}.png")
        url = f"{SITE}/images/articles/{article['slug']}.png"
        if toutes or not os.path.exists(fichier):
            couverture(article, styles[article['slug']]).save(fichier)
            faits += 1
        article['image'] = url
    with open(DONNEES, 'w', encoding='utf-8') as f:
        json.dump(donnees, f, ensure_ascii=False, indent=2)
    print(f'{faits} image(s) générée(s), {len(publies)} article(s) publiés à jour.')


if __name__ == '__main__':
    main()
