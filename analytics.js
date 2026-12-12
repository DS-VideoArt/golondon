/*
  שכבת המדידה של גו לונדון
  =========================
  קוד גוגל אנליטיקס כבר מותקן בכל עמוד, אבל הוא מודד רק צפיות בעמודים.
  צפייה בעמוד לא מספרת אם מישהו באמת בנה מסלול, פתח את מפת הכשרות
  או לחץ על קישור שמכניס כסף. הקובץ הזה מוסיף את המדידה הזאת.

  איך משתמשים:
    glTrack('planner_complete', { days: 4 });

  אם אין גוגל אנליטיקס בעמוד, או שהגולש חסם אותו, שום דבר לא נשבר.
  הפונקציה פשוט לא עושה כלום.

  מה נמדד לבד, בלי לגעת באף עמוד:
    planner_open      מאז 4.10.2026 נשלח מתוך המתכנן עצמו (planner-funnel.js), פעם אחת
                      לכל סשן, בכל דרך כניסה. כאן לחיצה על קישור למתכנן רק רושמת
                      מאיפה באתר הגיעו, והפתיחה במתכנן שולחת את זה כפרמטרים
    kosher_map_open   לחיצה על כל קישור למפת הכשרות
    month_select      לחיצה על חודש, כולל שם החודש
    category_open     כניסה לאשכול תוכן מדף הבית
    video_click       לחיצה על סרטון יוטיוב
    affiliate_click   לחיצה על קישור הכנסה, כולל הספק, המיקום בעמוד
                      וה-sub_id שנרשם אצל טרוולפייאאוטס (מ-9.12.2026)
    affiliate_impression  כרטיס הכנסה נראה על המסך, פעם אחת לכל כרטיס
                      בכל טעינת עמוד (מ-9.12.2026)

  מה נמדד בקריאה מפורשת מתוך העמודים:
      planner_start, planner_complete, planner_mode, route_created,
      add_to_trip, add_day_to_trip, place_open, kosher_place_open,
      search_query, guide_search, checklist_open, checklist_category_done,
      month_hub_open, whats_new_click, toc_jump, navigation_click,
      form_error, area_guide_open

    בדף הבית בלבד, בהאזנה נפרדת (מ-15.10.2026):
      homepage_cta_click  destination, component, position. פירוט למטה

    מפת הכשרות ומצב סביבי במתכנן:
      map_open          פתיחת מפה, עם האזור ומספר המקומות בו
      filter_used       שימוש בסינון, עם השדה, הערך ומספר התוצאות
      navigation_click  לחיצה על ניווט למקום
      location_selected בחירת נקודת עוגן במצב סביבי. אירוע שנוצר ב-21.8.2026.
                        שולח את שיטת הבחירה, gps או tap, ואם היא בתוך אזור
                        הכיסוי. לעולם אינו שולח קואורדינטות של המשתמש.
*/

(function () {
  'use strict';

  /* שם העמוד הנוכחי, כדי לדעת מאיפה באתר הגיעה כל פעולה */
  function pageId() {
    var name = (location.pathname.split('/').pop() || 'index').replace(/\.html?$/i, '');
    return name || 'index';
  }

  var MONTHS = {
    january: 'ינואר', february: 'פברואר', march: 'מרץ', april: 'אפריל',
    may: 'מאי', june: 'יוני', july: 'יולי', august: 'אוגוסט',
    september: 'ספטמבר', october: 'אוקטובר', november: 'נובמבר', december: 'דצמבר'
  };

  function track(name, params) {
    if (typeof window.gtag !== 'function') return;
    var payload = params ? Object.assign({}, params) : {};
    /*
      source הוא שם עמום: גוגל משתמשת בו גם למקור תנועה בהקשרי קמפיין,
      ובדוחות הופיע בגללו מקור לא צפוי. ההקשר הפנימי של רכיב עובר
      לשם source_component, וההגנה כאן מוודאת שהשם הגולמי לא יגיע
      לגוגל גם משימוש עתידי בטעות.
    */
    if (Object.prototype.hasOwnProperty.call(payload, 'source')) {
      if (!payload.source_component) payload.source_component = payload.source;
      delete payload.source;
    }
    /* מאיזה עמוד יצאה הפעולה. זה מה שיאפשר לדעת אילו עמודים מזינים את הכלים */
    if (!payload.source_page) payload.source_page = pageId();
    try {
      window.gtag('event', name, payload);
    } catch (e) {
      /* מדידה לעולם לא מפילה עמוד */
    }
  }

  window.glTrack = track;

  /* ============================================================
     סינון מידע אישי לפני שליחה
     ============================================================
     שדה החיפוש הוא שדה טקסט חופשי, וגולשים מדביקים לתוכו לפעמים
     דברים שאין להם שום קשר לחיפוש: כתובת מייל, מספר טלפון, מספר
     כרטיס. אסור שדבר כזה יגיע למערכת המדידה. הפונקציה הזאת בודקת
     את השאילתה לפני השליחה, ואם היא נראית כמו מידע אישי מוחזר
     סימון גנרי במקום הטקסט עצמו. מספר התוצאות נשלח בכל מקרה,
     כי הוא מה שמלמד על פערי תוכן ואין בו שום מידע מזהה.
  */
  var PII = [
    { id: 'מייל',        re: /[^\s@]+@[^\s@]+\.[^\s@]+/ },
    { id: 'טלפון',       re: /(?:\+?\d[\d\-().\s]{7,}\d)/ },
    { id: 'רצף ספרות',   re: /\d{7,}/ },
    { id: 'כתובת רשת',   re: /https?:\/\/|www\./i }
  ];

  function safeTerm(raw) {
    var q = String(raw || '').trim();
    if (!q) return '';
    for (var i = 0; i < PII.length; i++) {
      if (PII[i].re.test(q)) return '[הוסר, ' + PII[i].id + ']';
    }
    /* שאילתה ארוכה בחריגה היא כמעט תמיד הדבקה של טקסט שלם ולא חיפוש */
    if (q.length > 60) return '[הוסר, טקסט ארוך]';
    return q.slice(0, 60);
  }

  window.glSafeTerm = safeTerm;

  /* ============================================================
     מדידה אוטומטית של לחיצות על קישורים
     ============================================================
     האזנה אחת ברמת המסמך, במקום קוד מדידה מפוזר בעשרות עמודים.
     עובד גם על קישורים שנוצרים בג'אווהסקריפט אחרי טעינת העמוד.
  */
  /*
    שימו לב לסיומת האופציונלית בכל הביטויים כאן. נטליפיי מגישה את
    האתר בכתובות ללא סיומת, כלומר href של planner.html מוגש בפועל
    כ /planner. ביטוי שדורש .html עובד מצוין בבדיקה מקומית ומת
    לגמרי באתר החי. זה בדיוק מה שקרה, ולכן הסיומת אופציונלית.
  */
  function hrefOf(a) {
    var raw = a.getAttribute('href') || '';
    if (!raw || raw.charAt(0) === '#') return '';
    return raw;
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;

    var href = hrefOf(a);
    if (!href) return;

    /*
      כרטיס במקטע "מה חדש" נבדק ראשון ויוצא מיד. זה מה שמבטיח ירייה
      אחת בלבד: בלי זה, כרטיס שמוביל לעמוד אשכול היה נספר גם כאן
      וגם כ-category_open, ואותה לחיצה הייתה נמדדת פעמיים.
      הכתובת נשלחת בלי מחרוזת שאילתה, כדי שלא ייסחב לשם מידע אישי.
    */
    var wn = a.closest ? a.closest('.wnc') : null;
    if (wn) {
      track('whats_new_click', {
        item_title: (wn.getAttribute('data-wn-title') || '').slice(0, 100),
        destination_url: href.split('?')[0],
        item_type: wn.getAttribute('data-wn-type') || '',
        published_date: wn.getAttribute('data-wn-pubdate') || ''
      });
      return;
    }

    var file = href.split('?')[0].split('#')[0].split('/').pop() || '';

    if (/^planner(\.html?)?$/i.test(file)) {
      /* העמוד, הטקסט והרכיב עוברים לפתיחה במתכנן. לא נשלח אירוע מכאן */
      try {
        localStorage.setItem('gl_planner_handoff', JSON.stringify({
          t: Date.now(),
          page: pageId(),
          text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
          component: a.classList.contains('gl-tray-pill') ? 'tray_pill' : (a.getAttribute('data-planner-src') || 'link')
        }));
      } catch (err) {}
      return;
    }

    if (/^kosher-map(\.html?)?$/i.test(file)) {
      track('kosher_map_open', { link_text: (a.textContent || '').trim().slice(0, 60) });
      return;
    }

    /* הצ'קליסט הוא כלי שלישי לצד בונה המסלול ומפת הכשרות, ולכן הוא
       מקבל אירוע משלו באותה תבנית ולא נספר כאשכול תוכן. */
    if (/^checklist(\.html?)?$/i.test(file)) {
      track('checklist_open', { link_text: (a.textContent || '').trim().slice(0, 60) });
      return;
    }

    var m = file.match(/^london-([a-z]+)(\.html?)?$/i);
    if (m && MONTHS[m[1].toLowerCase()]) {
      track('month_select', { month: m[1].toLowerCase(), month_he: MONTHS[m[1].toLowerCase()] });
      return;
    }

    if (/^london-by-month(\.html?)?$/i.test(file)) {
      track('month_hub_open', {});
      return;
    }

    /*
      חריג נקודתי אחד. עמוד הווסט אנד הוא תת עמוד לפי שם הקובץ, אבל
      מבחינת הניווט הוא אשכול לכל דבר: הוא היעד של "הצגות ומופעים"
      בכותרת התחתונה. בלי השורה הזאת הקטגוריה היחידה שהוספנו הייתה
      גם היחידה שאי אפשר למדוד. הכלל הכללי שמתחת לא משתנה.
    */
    if (/^guide-attractions-westend(\.html?)?$/i.test(file)) {
      track('category_open', { cluster: 'shows' });
      return;
    }

    /* עמוד ראשי של אשכול תוכן, לדוגמה guide-transport.html אבל לא guide-transport-tube.html */
    var g = file.match(/^guide-([a-z]+)(\.html?)?$/i);
    if (g) {
      track('category_open', { cluster: g[1].toLowerCase() });
      return;
    }

    if (/youtube\.com|youtu\.be/i.test(href)) {
      track('video_click', { video_url: href.slice(0, 100) });
      return;
    }
  }, true);

  /* ============================================================
     homepage_cta_click: לחיצות ברכיבי דף הבית (מ-15.10.2026)
     ============================================================
     האזנה נפרדת, כדי שהזרימה של האירועים הקיימים למעלה לא תשתנה בכלל:
     לחיצה על כרטיס נושא עדיין שולחת category_open, חודש עדיין month_select,
     ובנוסף, רק בדף הבית ורק בתוך רכיב שמסומן data-hcta-component, יוצא
     אירוע homepage_cta_click אחד בדיוק לכל לחיצה:
       destination  שם העמוד בלי סיומת (planner, guide-stay, london-may), או
                    external:<דומיין> לקישור חיצוני. בלי שאילתה ובלי עוגן
       component    hero, category_grid, planner_preview, month_section,
                    guide_highlights, trust, community. ערך אחר לא נשלח
       position     מיקום הקישור בתוך הרכיב, מ-1, לפי סדר הקישורים בעמוד
     אין כאן טקסט חופשי, מייל או מזהה, רק ערכים קבועים.
  */
  var HOME_COMPONENTS = ['hero', 'category_grid', 'planner_preview', 'month_section', 'guide_highlights', 'trust', 'community'];

  function homeDestination(a) {
    var u;
    try { u = new URL(a.getAttribute('href') || '', location.href); } catch (err) { return ''; }
    if (u.origin !== location.origin) return 'external:' + u.hostname.replace(/^www\./, '').slice(0, 50);
    var name = u.pathname.replace(/\/+$/, '').split('/').pop().replace(/\.html?$/i, '');
    return (name || 'index').slice(0, 60);
  }

  document.addEventListener('click', function (e) {
    if (pageId() !== 'index') return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var box = a.closest('[data-hcta-component]');
    if (!box) return;
    var component = box.getAttribute('data-hcta-component');
    if (HOME_COMPONENTS.indexOf(component) === -1) return;
    var links = Array.prototype.slice.call(box.querySelectorAll('a[href]'));
    track('homepage_cta_click', {
      destination: homeDestination(a),
      component: component,
      position: links.indexOf(a) + 1
    });
  }, true);

  /*
    קישורי ההכנסה כבר משדרים אירוע פנימי משלהם מתוך affiliate.js.
    כאן רק מחברים אותו למדידה, בלי לגעת בקובץ ההוא.
  */
  document.addEventListener('golondon:affiliate-click', function (e) {
    var d = (e && e.detail) || {};
    /* ארבעת השדות הראשונים קיימים מההתחלה ואסור לשנות את שמם. השאר נוספו ב-2.10.2026 */
    var payload = {
      offer: d.offer || '',
      slot: d.slot || '',
      brand: d.brand || '',
      source_page: d.page || pageId(),
      affiliate_status: d.affiliate_status || ''
    };
    if (d.clicked_url) payload.clicked_url = String(d.clicked_url).slice(0, 100);
    if (d.destination_url) payload.destination_url = String(d.destination_url).slice(0, 100);
    if (d.link_text) payload.link_text = String(d.link_text).slice(0, 60);
    if (d.product_slug) payload.product_slug = String(d.product_slug).slice(0, 60);
    if (d.source_component) payload.source_component = d.source_component;
    if (d.place_id) payload.place_id = d.place_id;
    /* אותה מחרוזת בדיוק שנרשמת בדוח SubID של טרוולפייאאוטס. נוסף ב-9.12.2026 */
    if (d.sub_id) payload.sub_id = String(d.sub_id).slice(0, 60);
    track('affiliate_click', payload);
  });

  /*
    חשיפה של כרטיס הכנסה, אירוע חדש מ-9.12.2026.
    נשלח פעם אחת לכל כרטיס בכל טעינת עמוד, מתוך affiliate.js,
    ברגע שחצי מהכרטיס נכנס למסך. יחד עם affiliate_click הוא נותן
    את היחס שחסר: כמה ראו מול כמה לחצו, לכל עמוד ולכל הצעה.
    אינו מוגדר כאירוע מרכזי, והוא לא משנה שום אירוע קיים.
  */
  document.addEventListener('golondon:affiliate-impression', function (e) {
    var d = (e && e.detail) || {};
    var payload = {
      offer: d.offer || '',
      slot: d.slot || '',
      brand: d.brand || '',
      source_page: d.page || pageId(),
      affiliate_status: d.affiliate_status || ''
    };
    if (d.sub_id) payload.sub_id = String(d.sub_id).slice(0, 60);
    track('affiliate_impression', payload);
  });
})();
