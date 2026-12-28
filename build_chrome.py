# -*- coding: utf-8 -*-
"""
מחולל המעטפת האחידה: כותרת עליונה עם ניווט וחיפוש, פירורי לחם,
"ממשיכים לתכנן" בסוף מדריך ופוטר.

כל מה שהמחולל כותב יושב בין סימני <!-- gl-chrome:NAME --> ו-
<!-- /gl-chrome:NAME -->. הרצה חוזרת מחליפה רק את מה שבין הסימנים, ולכן
היא בטוחה ואינה משכפלת דבר. אין לערוך את התוכן שבין הסימנים ידנית.

שלב ניסוי: המחולל חל רק על העמודים ב-PILOT. הרחבה לכל האתר רק אחרי
אישור, על ידי הוספת עמודים לרשימה.

מה הוא משנה בכל עמוד ניסוי:
  1. מחליף את <nav class="navbar"> (לוגו וכפתור חזרה) בכותרת המעטפת.
  2. מעביר את פירורי הלחם מתחת לתמונת השער אל פס מתחת לכותרת.
  3. מוסיף "ממשיכים לתכנן" לפני .back-cta, לפי guides.json.
  4. מוסיף פוטר לפני </body>.
  5. טוען את accessibility-widget.css בלי לחסום את הציור הראשון,
     ומוסיף preload לתמונת השער של העמוד.
בדף הבית: מחליף את הכותרת, מוסיף רשת אזורים, ומחליף את תמונת השער.

שימוש: python3 build_chrome.py
"""
import os, re, json, html

os.chdir(os.path.dirname(os.path.abspath(__file__)))

PILOT = [
    'guide-transport-zones.html',
    'guide-areas-camden.html',
    'guide-winter-christmas.html',
    'guide-attractions.html',
    'planner.html',
]
HOME = 'index.html'
VER = '4'

NAV = [
    ('planner.html', 'בונה המסלול', 'planner'),
    ('guide-areas.html', 'אזורים', 'areas'),
    ('guide-attractions.html', 'אטרקציות', 'attractions'),
    ('guide-transport.html', 'תחבורה', 'transport'),
    ('london-by-month.html', 'לפי חודשים', 'months'),
    ('kosher-map.html', 'כשרות', 'kosher'),
]

# לאיזה פריט ניווט שייך כל עמוד
def section_of(page):
    if page == 'planner.html':
        return 'planner'
    if page.startswith('guide-areas'):
        return 'areas'
    if page.startswith('guide-attractions'):
        return 'attractions'
    if page.startswith(('guide-transport', 'guide-oyster')):
        return 'transport'
    if page.startswith(('london-', 'guide-winter', 'guide-events')):
        return 'months'
    if page.startswith(('guide-kosher', 'kosher-')):
        return 'kosher'
    return ''


def esc(s):
    return html.escape(str(s or ''), quote=True)


def block(name, inner):
    return '<!-- gl-chrome:%s -->\n%s\n<!-- /gl-chrome:%s -->' % (name, inner, name)


def put_block(t, name, inner, insert_fn):
    """מחליף בלוק קיים, או מוסיף אותו בעזרת insert_fn בהרצה הראשונה."""
    pat = re.compile(r'<!-- gl-chrome:%s -->.*?<!-- /gl-chrome:%s -->' % (name, name), re.S)
    new = block(name, inner)
    if pat.search(t):
        return pat.sub(lambda m: new, t, count=1)
    return insert_fn(t, new)


def header_html(page, crumbs):
    sec = section_of(page)
    links = ''.join(
        '<a href="%s"%s>%s</a>' % (href, ' aria-current="page"' if key == sec else '', label)
        for href, label, key in NAV)
    search = ('<form class="gl-search" action="search.html" role="search">'
              '<input type="search" name="q" placeholder="חיפוש: מקום, מדריך, שאלה" aria-label="חיפוש באתר" />'
              '<button type="submit" aria-label="חיפוש"><i class="fas fa-search" aria-hidden="true"></i></button></form>')
    out = ('<header class="gl-site">\n'
           '  <div class="gl-bar">\n'
           '    <a class="gl-logo" href="index.html" aria-label="גו לונדון, דף הבית"><img src="images/logo.png?v=2" alt="גו לונדון" width="72" height="40" /></a>\n'
           '    <nav class="gl-nav" aria-label="ניווט ראשי">%s</nav>\n'
           '    <div class="gl-tools">%s<a class="gl-cta" href="planner.html" data-gl-cta="shell_header">בנו מסלול</a>'
           '<button type="button" class="gl-search-btn gl-menu-btn" aria-label="חיפוש באתר" aria-expanded="false" aria-controls="gl-panel"><i class="fas fa-search" aria-hidden="true"></i></button>'
           '<button type="button" class="gl-menu-btn" aria-label="תפריט" aria-expanded="false" aria-controls="gl-panel"><i class="fas fa-bars" aria-hidden="true"></i></button></div>\n'
           '  </div>\n'
           '  <div class="gl-panel" id="gl-panel">%s<nav aria-label="ניווט ראשי בנייד">%s</nav><a class="gl-cta" href="planner.html" data-gl-cta="shell_menu">בנו מסלול</a></div>\n'
           '</header>') % (links, search, search.replace('class="gl-search"', 'class="gl-search gl-search-m"'), links)
    if crumbs:
        items = []
        for i, (href, label) in enumerate(crumbs):
            if href and i < len(crumbs) - 1:
                items.append('<li><a href="%s">%s</a></li>' % (esc(href), esc(label)))
            else:
                items.append('<li><span aria-current="page">%s</span></li>' % esc(label))
        out += '\n<nav class="gl-crumbs" aria-label="פירורי לחם"><ol>%s</ol></nav>' % ''.join(items)
    return out


FOOTER = '''<footer class="gl-foot">
  <div class="in">
    <div>
      <img src="images/logo.png?v=2" alt="גו לונדון" width="86" height="48" loading="lazy" />
      <p class="about">המדריך הישראלי ללונדון. מידע שנבדק מול מקורות רשמיים, עם תאריך בדיקה גלוי, וכלים לתכנון בעברית.</p>
      <div class="social">
        <a href="https://www.facebook.com/groups/golondonisrael?locale=he_IL" target="_blank" rel="noopener" aria-label="פייסבוק"><i class="fab fa-facebook-f" aria-hidden="true"></i></a>
        <a href="https://www.instagram.com/go.london.group/" target="_blank" rel="noopener" aria-label="אינסטגרם"><i class="fab fa-instagram" aria-hidden="true"></i></a>
        <a href="https://www.tiktok.com/@golondon.il" target="_blank" rel="noopener" aria-label="טיקטוק"><i class="fab fa-tiktok" aria-hidden="true"></i></a>
      </div>
    </div>
    <div><h2>תכנון</h2><a href="planner.html">בונה המסלול</a><a href="london-by-month.html">לונדון לפי חודשים</a><a href="before-you-fly.html">לפני שטסים</a><a href="checklist.html">צ'קליסט</a><a href="guide-mistakes.html">טעויות נפוצות</a></div>
    <div><h2>מדריכים</h2><a href="guide-areas.html">אזורים</a><a href="guide-attractions.html">אטרקציות</a><a href="guide-transport.html">תחבורה</a><a href="guide-stay.html">לינה</a><a href="guide-kosher.html">אוכל כשר</a><a href="guide-kids.html">עם ילדים</a></div>
    <div><h2>גו לונדון</h2><a href="about.html">אודות</a><a href="disclosure.html">גילוי נאות</a><a href="https://www.facebook.com/groups/golondonisrael?locale=he_IL" target="_blank" rel="noopener">הקהילה בפייסבוק</a><a href="contact.html">יצירת קשר</a><a href="search.html">חיפוש באתר</a></div>
  </div>
  <div class="legal"><span>© 2026 גו לונדון</span><a href="terms.html">תקנון</a><a href="privacy.html">מדיניות פרטיות</a><a href="accessibility.html">הצהרת נגישות</a><a href="disclosure.html">גילוי נאות</a></div>
</footer>'''


def load_guides():
    d = json.load(open('guides.json', encoding='utf-8'))['clusters']
    by_url = {}
    for key, c in d.items():
        arts = c.get('articles', [])
        for i, a in enumerate(arts):
            by_url[a['url']] = (key, c, i)
    return d, by_url


def card(kind, title, desc, href, go, cta):
    return ('<a class="gl-nc" href="%s" data-gl-cta="%s"><span class="k">%s</span><span class="t">%s</span>'
            '<span class="d">%s</span><span class="go">%s ←</span></a>') % (esc(href), cta, kind, esc(title), esc(desc), go)


def next_html(page, t):
    clusters, by_url = load_guides()
    cards = []
    # הכרטיס הראשון: תמיד צעד במתכנן, ובמדריך אזור היום המוכן של האזור
    day = re.search(r'href="(planner\.html\?day=[^"]+)"', t)
    if page.startswith('guide-areas-') and day:
        href = re.sub(r'from=[^&"]+', 'from=' + page[:-5].replace('guide-areas-', '') + '_next', html.unescape(day.group(1)))
        cards.append(card('כלי', 'היום המוכן, ישר למתכנן', 'כל המקומות של היום הזה כבר בפנים. משנים, מוסיפים ושומרים או משתפים.', href, 'לפתיחת היום', 'shell_next_planner'))
    else:
        cards.append(card('כלי', 'בונים מסלול לפי ימים', 'מסלול שמרכז כל יום באזור אחד, עם מפה לכל יום ושיתוף בקישור.', 'planner.html?from=shell_next', 'לבונה המסלול', 'shell_next_planner'))
    if page in by_url:
        key, c, i = by_url[page]
        arts = c['articles']
        nxt = arts[(i + 1) % len(arts)]
        cards.append(card('המדריך הבא', nxt['title'], nxt.get('desc', ''), nxt['url'], 'לקריאה', 'shell_next_article'))
        cards.append(card('כל הנושא', c.get('label', 'המדריך המלא'), 'כל המדריכים בנושא הזה, במקום אחד.', c['hub'], 'למדריך הראשי', 'shell_next_hub'))
    elif page == 'guide-attractions.html':
        cards.append(card('לפי אזור', 'לונדון לפי אזורים', 'שנים עשר אזורים, כל אחד יום שלם ברגל עם מסלול מוכן.', 'guide-areas.html', 'לכל האזורים', 'shell_next_article'))
        cards.append(card('בלי לשלם', 'מה אפשר לעשות בחינם', 'מוזיאונים, תצפיות ופארקים בלי דמי כניסה.', 'guide-attractions-free.html', 'לרשימה', 'shell_next_hub'))
    elif page.startswith('guide-areas-'):
        cards.append(card('לפי אזור', 'כל אזורי לונדון', 'שנים עשר מדריכים באותו מבנה, כדי להשוות בין אזורים.', 'guide-areas.html', 'לכל האזורים', 'shell_next_hub'))
        cards.append(card('אוכל כשר', 'מפת הכשרות', '77 מקומות בהשגחה על מפה אחת, עם ניווט ישיר.', 'kosher-map.html', 'למפה', 'shell_next_article'))
    else:
        return ''
    return ('<section class="gl-next" aria-labelledby="gl-next-h"><h2 id="gl-next-h">ממשיכים לתכנן</h2>'
            '<p class="sub">הצעדים שבאים בדרך כלל אחרי העמוד הזה</p><div class="gl-next-grid">%s</div></section>') % ''.join(cards)


def take_breadcrumb(t):
    """מחזיר (טקסט בלי פירורי הלחם המקוריים, רשימת פריטים)."""
    m = re.search(r'<div class="breadcrumb">(.*?)</div>', t, re.S)
    if not m:
        return t, None
    inner = m.group(1)
    items = []
    for part in re.split(r'\s*←\s*', inner.strip()):
        a = re.search(r'<a [^>]*href="([^"]+)"[^>]*>(.*?)</a>', part, re.S)
        if a:
            items.append((html.unescape(a.group(1)), html.unescape(re.sub('<[^>]+>', '', a.group(2))).strip()))
        else:
            items.append((None, html.unescape(re.sub('<[^>]+>', '', part)).strip()))
    t = t[:m.start()] + t[m.end():]
    return t, [x for x in items if x[1]]


def crumbs_from_block(t):
    m = re.search(r'<nav class="gl-crumbs".*?</nav>', t, re.S)
    if not m:
        return None
    out = []
    for li in re.findall(r'<li>(.*?)</li>', m.group(0), re.S):
        a = re.search(r'href="([^"]+)"[^>]*>(.*?)</a>', li)
        if a:
            out.append((html.unescape(a.group(1)), html.unescape(a.group(2))))
        else:
            out.append((None, html.unescape(re.sub('<[^>]+>', '', li)).strip()))
    return out


def head_assets(t):
    if 'chrome.css' not in t:
        t = re.sub(r'(<link rel="stylesheet" href="theme-light\.css[^"]*"\s*/?>)',
                   r'\1\n  <link rel="stylesheet" href="chrome.css?v=%s" />' % VER, t, count=1)
    t = re.sub(r'chrome\.css\?v=\d+', 'chrome.css?v=' + VER, t)
    # קובץ הנגישות משמש כפתור צף בלבד, ולכן לא חוסם את הציור הראשון
    if 'accessibility-widget.css" media="print"' not in t:
        t = re.sub(r'<link rel="stylesheet" href="accessibility-widget\.css"\s*/>',
                   '<link rel="stylesheet" href="accessibility-widget.css" media="print" onload="this.media=\'all\'" />'
                   '<noscript><link rel="stylesheet" href="accessibility-widget.css" /></noscript>', t, count=1)
    if 'chrome.js' not in t:
        t = t.replace('</body>', '<script src="chrome.js?v=%s" defer></script>\n</body>' % VER, 1)
    t = re.sub(r'chrome\.js\?v=\d+', 'chrome.js?v=' + VER, t)
    return t


def hero_preload(t):
    # עמוד שכבר טוען מראש תמונת שער משלו (כמו המתכנן, עם גרסה קטנה לנייד) לא מקבל עוד אחת.
    # preload כפול גרם לנייד להוריד גם את התמונה הגדולה, וה-LCP במתכנן הואט מ-2.7 ל-3.7 שניות.
    t = re.sub(r'\s*<link rel="preload" as="image"[^>]*data-gl-hero />', '', t)
    if re.search(r'<link rel="preload" as="image"(?![^>]*data-gl-hero)[^>]*>', t):
        return t
    m = re.search(r"page-hero::before\s*\{[^}]*?url\('(images/[^']+\.webp)'\)", t, re.S)
    if not m:
        return t
    mob = re.search(r"@media \(max-width: 700px\) \{ \.page-hero::before \{ background-image: image-set\(url\('(images/[^']+\.webp)'\)", t)
    if mob:
        tags = ('<link rel="preload" as="image" href="%s" type="image/webp" fetchpriority="high" media="(max-width: 700px)" data-gl-hero />\n'
                '  <link rel="preload" as="image" href="%s" type="image/webp" fetchpriority="high" media="(min-width: 701px)" data-gl-hero />'
                % (mob.group(1), m.group(1)))
    else:
        tags = '<link rel="preload" as="image" href="%s" type="image/webp" fetchpriority="high" data-gl-hero />' % m.group(1)
    return t.replace('</head>', '  ' + tags + '\n</head>', 1)


def body_class(t, cls):
    m = re.search(r'<body([^>]*)>', t)
    attrs = m.group(1)
    if cls in attrs:
        return t
    if 'class="' in attrs:
        new = attrs.replace('class="', 'class="%s ' % cls, 1)
    else:
        new = attrs + ' class="%s"' % cls
    return t[:m.start()] + '<body%s>' % new + t[m.end():]


# קרדיט לצילומים: כל תמונה בעמודי הניסוי מגיעה מ-images/cc/CREDITS.json,
# עם קישור לקובץ בוויקישיתוף, שם הצלם והרישיון. אין בעמודים האלה תמונה בלי מקור מתועד.
PAGE_PHOTOS = {
    'guide-areas-camden.html': [('תמונת הפתיחה, קמדן לוק', 'camden-lock-hero'), ('שוק הסטייבלס', 'camden-stables-market'),
                                ('הורס טאנל מרקט', 'camden-horse-tunnel-market'), ('האלקטריק בולרום', 'camden-electric-ballroom'),
                                ('תעלת ריג׳נטס', 'camden-regents-canal'), ('קמדן היי סטריט', 'camden-high-street')],
    'guide-winter-christmas.html': [('תמונת הפתיחה, רג׳נט סטריט', 'christmas-regent-street')],
    'guide-transport-zones.html': [('תמונת הפתיחה, תחנת יוסטון', 'tube-euston-northern-line')],
    'guide-attractions.html': [('תמונת הפתיחה, גשר המגדלים', 'tower-bridge-dawn')],
    'planner.html': [('תמונת הפתיחה, גשר המגדלים מלמעלה', 'london-tower-bridge-aerial')],
    'index.html': [('ינואר', 'month-january'), ('פברואר', 'month-february'), ('מרץ', 'month-march'), ('אפריל', 'month-april'),
                   ('מאי', 'month-may'), ('יוני', 'month-june'), ('יולי', 'month-july'), ('אוגוסט', 'month-august'),
                   ('ספטמבר', 'month-september'), ('אוקטובר', 'month-october'), ('נובמבר', 'month-november'), ('דצמבר', 'month-december'),
                   ('כריסמס בקיו', 'kew-temperate-house'), ('ויינטר וונדרלנד', 'hyde-park-winter-wonderland'),
                   ('בונה המסלול', 'tube-roundel-russell-square')],
}


def photo_credit_html(page):
    reg = json.load(open('images/cc/CREDITS.json', encoding='utf-8'))['images']
    parts = []
    for label, key in PAGE_PHOTOS[page]:
        c = reg[key]
        parts.append('%s <a href="%s" target="_blank" rel="noopener">%s</a>, <a href="%s" target="_blank" rel="noopener">%s</a>'
                     % (esc(label), esc(c['source']), esc(c['author']), esc(c['license_url']), esc(c['license'])))
    return ('<p class="gl-photo-credit">צילומים בעמוד הזה מוויקישיתוף, ברישיונות קריאייטיב קומונס, '
            'נחתכו והוקטנו: ' + '; '.join(parts) + '.</p>')


def put_photo_credit(t, page):
    if page not in PAGE_PHOTOS:
        return t

    def ins(t, new):
        for mark in ('<!-- gl-chrome:next -->', '<div class="back-cta">', '</main>', '<!-- gl-chrome:footer -->', '<footer'):
            i = t.find(mark)
            if i >= 0:
                line_start = t.rfind('\n', 0, i) + 1
                return t[:line_start] + new + '\n' + t[line_start:]
        raise SystemExit('%s: אין מקום לקרדיט' % page)
    return put_block(t, 'photo-credit', photo_credit_html(page), ins)


def build_page(page):
    t = open(page, encoding='utf-8').read()
    crumbs = crumbs_from_block(t)
    if crumbs is None:
        t, crumbs = take_breadcrumb(t)

    def ins_header(t, new):
        m = re.search(r'<nav class="navbar">.*?</nav>', t, re.S)
        if not m:
            raise SystemExit('%s: לא נמצא navbar' % page)
        return t[:m.start()] + new + t[m.end():]
    t = put_block(t, 'header', header_html(page, crumbs), ins_header)

    nx = next_html(page, t)
    if nx:
        def ins_next(t, new):
            i = t.find('<div class="back-cta">')
            if i < 0:
                i = t.find('</main>')
            line_start = t.rfind('\n', 0, i) + 1
            return t[:line_start] + new + '\n' + t[line_start:]
        t = put_block(t, 'next', nx, ins_next)

    def ins_foot(t, new):
        return t.replace('</body>', new + '\n</body>', 1)
    t = put_block(t, 'footer', FOOTER, ins_foot)
    t = put_photo_credit(t, page)
    t = head_assets(t)
    t = hero_preload(t)
    t = body_class(t, 'gl-shell')
    open(page, 'w', encoding='utf-8').write(t)


# דף הבית: רק אזורים עם צילום שזכויות השימוש בו מתועדות בעמוד המדריך עצמו
HOME_AREAS = [
    ('guide-areas-covent-garden.html', 'images/posts/covent-garden-piazza-hall', 'קובנט גארדן', 'אולם השוק, אמני רחוב ובית האופרה, חצי יום ברגל.', 'posts/covent-garden-piazza-hall'),
    ('guide-areas-southbank.html', 'images/posts/southbank-london-eye', 'הגדה הדרומית ובורו', 'מהלונדון איי לטייט מודרן ולשוק בורו, ההליכה הראשונה של כל טיול.', 'posts/southbank-london-eye'),
    ('guide-areas-the-city.html', 'images/posts/city-tower-bridge', 'הסיטי ומצודת לונדון', 'סנט פול, שתי תצפיות חינם, המצודה וגשר המגדלים.', 'posts/city-tower-bridge'),
    ('guide-areas-notting-hill.html', 'images/posts/notting-hill-portobello-market', 'נוטינג היל', 'שוק פורטובלו לפי ימים והרחובות הצבעוניים.', 'posts/notting-hill-portobello-market'),
    ('guide-areas-hampstead.html', 'images/posts/hampstead-parliament-hill-card', 'המפסטד', 'הכפר על הגבעה, ההית׳ והתצפית מפרלמנט היל.', 'posts/hampstead-parliament-hill-card'),
]


def build_home():
    t = open(HOME, encoding='utf-8').read()
    links = ''.join('<a href="%s">%s</a>' % (h, l) for h, l, k in NAV)

    def ins_header(t, new):
        m = re.search(r'<header class="navbar" id="navbar">.*?</header>', t, re.S)
        if not m:
            raise SystemExit('index: לא נמצאה הכותרת')
        return t[:m.start()] + new + t[m.end():]
    t = put_block(t, 'header', header_html(HOME, None), ins_header)

    cards = ''.join(
        '<a class="gl-ac" href="%s" data-gl-cta="home_area"><picture><source srcset="%s.webp" type="image/webp" />'
        '<img src="%s.jpg" alt="" loading="lazy" width="600" height="750" /></picture>'
        '<span class="tx"><span class="n">%s</span><span class="s">%s</span></span></a>' % (h, img, img, n, d)
        for h, img, n, d, c in HOME_AREAS)
    cards += ('<a class="gl-ac gl-ac-all" href="guide-areas.html" data-gl-cta="home_area_all"><span class="tx">'
              '<span class="n">כל 12 האזורים</span><span class="s">שורדיץ׳, קמדן, ווסטמינסטר, קנזינגטון ועוד, כל אחד יום שלם ברגל.</span>'
              '<span class="go">לכל האזורים ←</span></span></a>')
    reg = json.load(open('images/cc/CREDITS.json', encoding='utf-8'))['images']
    credits = '; '.join('%s <a href="%s" target="_blank" rel="noopener">%s</a>, <a href="%s" target="_blank" rel="noopener">%s</a>'
                        % (esc(n), esc(reg[c]['source']), esc(reg[c]['author']), esc(reg[c]['license_url']), esc(reg[c]['license']))
                        for h, img, n, d, c in HOME_AREAS)
    sec = ('<section class="gl-areas" aria-labelledby="gl-areas-h">\n'
           '  <div class="hd"><div><h2 id="gl-areas-h">לונדון לפי אזורים</h2>'
           '<p>בוחרים אזור ומקבלים יום שלם ברגל: מה לראות, איפה לאכול ומסלול מוכן.</p></div>'
           '<a class="all" href="guide-areas.html">כל האזורים ←</a></div>\n'
           '  <div class="gl-ag">%s</div>\n'
           '  <p class="gl-credit">צילומים מוויקישיתוף, ברישיונות קריאייטיב קומונס, נחתכו והוקטנו: %s.</p>\n'
           '</section>') % (cards, credits)

    def ins_areas(t, new):
        i = t.index('<section class="home-planner"')
        return t[:i] + new + '\n\n  ' + t[i:]
    t = put_block(t, 'areas', sec, ins_areas)

    hero_credit = ('<p class="gl-hero-credit">צילום: קתדרלת סנט פול מגשר המילניום, Briefs4reskin, '
                   '<a href="https://commons.wikimedia.org/wiki/File:St_Paul%27s_Cathedral_from_the_Millennium_Bridge.jpg" target="_blank" rel="noopener">ויקישיתוף</a>, '
                   '<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.he" target="_blank" rel="noopener">CC BY-SA 4.0</a>, נחתך והוקטן</p>')

    def ins_credit(t, new):
        i = t.index('</ul>', t.index('id="home-trust"')) + len('</ul>')
        return t[:i] + '\n      ' + new + t[i:]
    t = put_block(t, 'hero-credit', hero_credit, ins_credit)

    # תמונת השער: שלוש גרסאות לפי רוחב המסך ושתיים לפי צפיפות הפיקסלים. ה-preload תואם בדיוק
    # ל-image-set שב-chrome.css, כדי שהדפדפן יוריד קובץ אחד בלבד.
    t = re.sub(r'\n\s*<link rel="preload" as="image" href="images/(?:hero|home/hero-mobile|home/hero-stpauls[^"]*)\.webp"[^>]*/>', '', t)
    pre = ('<link rel="preload" as="image" imagesrcset="images/home/hero-stpauls-m-640.webp 1x, images/home/hero-stpauls-m-1080.webp 2x" type="image/webp" fetchpriority="high" media="(max-width: 700px)" />\n'
           '  <link rel="preload" as="image" imagesrcset="images/home/hero-stpauls-1280.webp 1x, images/home/hero-stpauls-2560.webp 2x" type="image/webp" fetchpriority="high" media="(min-width: 701px) and (max-width: 1439px)" />\n'
           '  <link rel="preload" as="image" imagesrcset="images/home/hero-stpauls-1920.webp 1x, images/home/hero-stpauls-2560.webp 2x" type="image/webp" fetchpriority="high" media="(min-width: 1440px)" />')
    def ins_pre(t, new):
        i = t.index('<link rel="preconnect"') if '<link rel="preconnect"' in t else t.index('<link rel="stylesheet"')
        return t[:i] + new + '\n  ' + t[i:]
    t = put_block(t, 'hero-preload', pre, ins_pre)
    # תמונת השיתוף: אותו צילום מתועד, 1200 על 630
    t = t.replace('https://golondon.co.il/images/hero.jpg', 'https://golondon.co.il/images/home/og-stpauls.jpg')
    t = put_photo_credit(t, HOME)
    t = head_assets(t)
    t = body_class(t, 'gl-home')
    open(HOME, 'w', encoding='utf-8').write(t)


if __name__ == '__main__':
    for p in PILOT:
        build_page(p)
        print('מעטפת:', p)
    build_home()
    print('מעטפת:', HOME)
