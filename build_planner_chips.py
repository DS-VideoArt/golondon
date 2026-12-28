# -*- coding: utf-8 -*-
"""
מצייר מראש את כפתורי הבחירה של בונה המסלול בתוך planner.html.

למה: הכפתורים (ימים, תחומי עניין, מי נוסע, לינה, תקציב) נבנים ב-JS רק
אחרי ש-planner-data.json נטען, כמה שניות בנייד. עד אז השדות ריקים, וכשהם
מתמלאים כל הטופס קופץ למטה. זו הייתה רוב קפיצת הפריסה בעמוד.

הפתרון: אותם כפתורים בדיוק, באותו סימון, כתובים מראש ב-HTML. כשהנתונים
נטענים renderControls מוחק אותם ובונה מחדש עם האירועים, והגובה לא משתנה.

מקורות האמת לא זזים: תחומי העניין ושמות האזורים מ-planner-data.json,
והרשימות הקבועות (AGE_BANDS, BUDGETS, STAY_CANDIDATES, ברירת המחדל של
state) נקראות מהקוד שבתוך planner.html עצמו. הרצה חוזרת לא משנה דבר.

שימוש: python3 build_planner_chips.py
"""
import os, re, json, html

os.chdir(os.path.dirname(os.path.abspath(__file__)))
P = 'planner.html'


def esc(s):
    return html.escape(s, quote=True)


def chip(label, emoji, pressed, extra=''):
    cls = 'chip' + (' ' + extra if extra else '')
    inner = ('<span>' + esc(emoji) + '</span>' if emoji else '') + '<span>' + esc(label) + '</span>'
    return ('<button type="button" class="' + cls + '" aria-pressed="' +
            ('true' if pressed else 'false') + '">' + inner + '</button>')


def js_list(t, name):
    m = re.search(r'var ' + name + r' = \[(.*?)\];', t, re.S)
    if not m:
        raise SystemExit('planner.html: לא נמצא ' + name)
    return m.group(1)


def objs(src):
    out = []
    for o in re.findall(r'\{([^}]*)\}', src):
        d = dict(re.findall(r"(\w+):\s*'([^']*)'", o))
        out.append(d)
    return out


def main():
    t = open(P, encoding='utf-8').read()
    data = json.load(open('planner-data.json', encoding='utf-8'))

    st = re.search(r"var state = \{ days: (\d+), interests: \[\], childAges: \[\], budget: '(\w+)', stay: '' \};", t)
    if not st:
        raise SystemExit('planner.html: מבנה state השתנה, צריך לעדכן את המחולל')
    days, budget = int(st.group(1)), st.group(2)
    ages = objs(js_list(t, 'AGE_BANDS'))
    budgets = objs(js_list(t, 'BUDGETS'))
    stays = re.findall(r"'(\w+)'", js_list(t, 'STAY_CANDIDATES'))

    boxes = {
        'days': ''.join(chip('7+' if n == 7 else str(n), '', n == days, 'chip-day') for n in range(1, 8)),
        'interests': ''.join(chip(v['name'], v.get('emoji', ''), False) for v in data['interests'].values()),
        'who': chip('מבוגרים בלבד', '🧑‍🤝‍🧑', True) +
               ''.join(chip(a['label'], a['emoji'], False) for a in ages),
        'stay': chip('עוד לא יודעים', '🤔', True) +
                ''.join(chip(data['areas'][i]['name'], data['areas'][i].get('emoji', ''), False)
                        for i in stays if i in data['areas']),
        'budget': ''.join(chip(b['label'], b['emoji'], b['id'] == budget) for b in budgets),
    }
    for bid, inner in boxes.items():
        pat = re.compile(r'(<div class="chips" id="' + bid + r'"[^>]*>)(.*?)(</div>)', re.S)
        if not pat.search(t):
            raise SystemExit('planner.html: לא נמצא #' + bid)
        t = pat.sub(lambda m: m.group(1) + inner + m.group(3), t, count=1)
    open(P, 'w', encoding='utf-8').write(t)
    print('planner.html: הכפתורים צוירו מראש,', sum(v.count('<button') for v in boxes.values()), 'כפתורים')


if __name__ == '__main__':
    main()
