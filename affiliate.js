/*
  שכבת קישורי ההכנסה של גו לונדון
  ================================
  איך זה עובד:
  1. בעמוד מוסיפים אלמנט אחד ריק, לדוגמה:
     <div data-affiliate="oyster"></div>
  2. הסקריפט קורא את affiliate.json, מוצא את רשימת ההצעות של אותו מיקום,
     ומרנדר אותן יחד עם משפט גילוי נאות.
  3. כל קישור נבנה עם מזהה מקור ייחודי, כדי שאפשר יהיה לדעת בדיוק
     איזה עמוד ואיזה מיקום הכניסו כסף.

  חשוב: אין לכתוב קישורי שותפים ישירות בתוך עמודי HTML.
  כל שינוי נעשה בקובץ affiliate.json בלבד.
*/

(function () {
  'use strict';

  var CONFIG_URL = 'affiliate.json';
  var DISCLOSURE_URL = 'disclosure.html';

  var STYLES = [
    '.aff-block{margin:30px 0;}',
    '.aff-block-title{font-size:13px;font-weight:800;letter-spacing:.4px;color:rgba(255,255,255,.45);margin-bottom:12px;display:flex;align-items:center;gap:8px;}',
    '.aff-block-title::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.1);}',
    '.aff-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;}',
    '.aff-card{display:flex;flex-direction:column;gap:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:18px 18px 16px;transition:border-color .2s,background .2s,transform .2s;}',
    '.aff-card:hover{background:rgba(234,88,12,.08);border-color:rgba(234,88,12,.4);transform:translateY(-2px);}',
    '.aff-card-head{display:flex;align-items:center;gap:10px;}',
    '.aff-card-icon{width:34px;height:34px;flex:0 0 34px;border-radius:9px;background:linear-gradient(135deg,#DC2626,#EA580C);display:flex;align-items:center;justify-content:center;color:#fff;font-size:15px;}',
    '.aff-card-title{font-size:15px;font-weight:800;color:#fff;line-height:1.35;}',
    '.aff-card-desc{font-size:13.5px;color:rgba(255,255,255,.62);line-height:1.6;margin:0;}',
    '.aff-card-cta{margin-top:auto;padding-top:6px;display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:800;color:#fdba74;}',
    '.aff-card:hover .aff-card-cta{color:#fb923c;}',
    '.aff-card,.aff-card:hover{text-decoration:none;}',
    '.aff-note{margin-top:12px;font-size:12px;color:rgba(255,255,255,.38);line-height:1.6;}',
    '.aff-note a{color:rgba(147,197,253,.75);}',
    '@media(max-width:520px){.aff-grid{grid-template-columns:1fr;}}',
    /* קבוצת מוצרים (למשל ביטוח): כותרת אחת, ובתוכה סעיפים נפרדים לכל סוג מוצר */
    '.aff-group{border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:18px;margin-bottom:14px;background:rgba(255,255,255,.03);}',
    '.aff-group-head{display:flex;align-items:center;gap:10px;margin-bottom:14px;}',
    '.aff-group-title{font-size:17px;font-weight:900;color:#fff;line-height:1.3;}',
    '.aff-group-section+.aff-group-section{margin-top:16px;padding-top:16px;border-top:1px dashed rgba(255,255,255,.14);}',
    '.aff-group-section-title{font-size:14.5px;font-weight:800;color:#fff;margin-bottom:4px;line-height:1.4;}',
    '.aff-group-section-desc{font-size:13px;color:rgba(255,255,255,.55);line-height:1.6;margin:0 0 10px;}',
    '.aff-group-section-note{font-size:12.5px;color:rgba(255,255,255,.5);line-height:1.65;margin:10px 0 0;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);}',
    '.aff-card--toggle{width:100%;text-align:right;font:inherit;color:inherit;cursor:pointer;-webkit-appearance:none;appearance:none;direction:rtl;}',
    '.aff-card--toggle .aff-card-cta i{transition:transform .2s;}',
    '.aff-card--toggle[aria-expanded="true"] .aff-card-cta i{transform:rotate(-90deg);}',
    '.aff-group-panel{margin-top:12px;}',
    '.aff-group-panel[hidden]{display:none;}',
    '.aff-group-panel .aff-group{margin-bottom:0;}',
    '.aff-group-title:focus:not(:focus-visible){outline:none;}',
    /* תווית הסוג של כל קישור (מ-15.10.2026). הצבעים עם !important כי התמה הבהירה צובעת כל span ו-p */
    '.aff-trust{display:inline-flex;align-items:center;align-self:flex-start;font-size:11.5px;font-weight:800;line-height:1.3;padding:3px 9px;border-radius:50px;}',
    '.aff-trust--aff{background:#FEF3C7;color:#78350F!important;border:1px solid #F59E0B;}',
    '.aff-trust--official{background:#DCFCE7;color:#14532D!important;border:1px solid #22C55E;}',
    '.aff-disc{font-size:12px;line-height:1.5;margin:0;color:#55596b!important;}'
  ].join('');

  function injectStyles() {
    if (document.getElementById('aff-styles')) return;
    var el = document.createElement('style');
    el.id = 'aff-styles';
    el.textContent = STYLES;
    document.head.appendChild(el);
  }

  /* מזהה העמוד נגזר משם הקובץ, כדי שלא צריך להגדיר אותו ידנית בכל עמוד */
  function currentPageId() {
    var name = (location.pathname.split('/').pop() || 'index').replace(/\.html?$/i, '');
    return (name || 'index').replace(/[^a-z0-9_-]/gi, '').slice(0, 24);
  }

  function buildSubId(cfg, slotId, offerId, extra) {
    var sep = (cfg.tracking && cfg.tracking.sub_id_separator) || '__';
    var max = (cfg.tracking && cfg.tracking.max_sub_id_length) || 60;
    var parts = [currentPageId(), slotId, offerId];
    if (extra) parts.push(String(extra).replace(/[^a-z0-9_-]/gi, '').slice(0, 20));
    return parts.join(sep).slice(0, max);
  }

  /* ============================================================
     מדידה אחידה של קליקים מסחריים
     ============================================================
     כל קליק מסחרי באתר, מכרטיס, מחלון מידע, מהמתכנן או ממצב סביבי,
     עובר דרך reportClick ומגיע לאותו אירוע affiliate_click באותה סכימה.
     הסיווג נעשה לפי הכתובת שנלחצת בפועל, ולא לפי מי שבנה את הקישור:
       affiliate          הכתובת נושאת מעקב של רשת השותפים (tp.media, tpx.li)
       commercial_direct  מוכר מסחרי צד שלישי בלי מעקב, למשל Booking או Tiqets
                          כשהשכבה לא נטענה. לא מייצר עמלה.
       official_direct    האתר הרשמי של המקום או של הספק. לא מייצר עמלה.
     הערכים נחתכים ל-100 תווים, המגבלה של גוגל לערך פרמטר, ובלי שאילתה
     או עוגן, כדי שלא ייסחב לשם מידע אישי.
  */
  var MARKETPLACES = /(^|\.)(tiqets\.com|getyourguide\.com|booking\.com|viator\.com|klook\.com|airalo\.com|aviasales\.com|kiwitaxi\.com|discovercars\.com|ektatraveling\.com)$/i;
  /* קישורי סוכן (referral) שאינם רשת שותפים: הקישורים האישיים של הסוכן ל-PassportCard ול-Trip Guaranty,
     כולל כתובות ה-redirect שלהם. bit.ly משמש באתר רק לקישורי הסוכן האלה. */
  var AGENT_HOSTS = /(^|\.)(bit\.ly|passportcard\.co\.il|tripguaranty\.co\.il)$/i;

  function cleanUrl(u) {
    return String(u || '').split('#')[0].split('?')[0].slice(0, 100);
  }

  function hostOf(u) {
    try { return new URL(String(u || ''), location.href).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }

  /* שם הספק לפי הכתובת, לקישורים שלא הגיעו מהצעה בהגדרות (כתובת רשמית או קישור עמוק) */
  var BRANDS = [
    [/(^|\.)tiqets\.com$/i, 'Tiqets'], [/(^|\.)getyourguide\.com$/i, 'GetYourGuide'], [/(^|\.)booking\.com$/i, 'Booking'],
    [/(^|\.)airalo\.com$/i, 'Airalo'], [/(^|\.)aviasales\.com$/i, 'Aviasales'], [/(^|\.)kiwitaxi\.com$/i, 'Kiwitaxi'],
    [/(^|\.)discovercars\.com$/i, 'DiscoverCars'], [/(^|\.)autoeurope\./i, 'AutoEurope'], [/(^|\.)ektatraveling\.(com|tpx\.li)$/i, 'EKTA'],
    [/(^|\.)passportcard\.co\.il$/i, 'PassportCard'], [/(^|\.)tripguaranty\.co\.il$/i, 'Trip Guaranty']
  ];
  function brandFor(url) {
    var h = hostOf(url);
    for (var i = 0; i < BRANDS.length; i++) { if (BRANDS[i][0].test(h)) return BRANDS[i][1]; }
    return h;
  }

  function statusFor(url) {
    var h = hostOf(url);
    if (/(^|\.)tp\.media$|(^|\.)tpx\.li$/i.test(h)) return 'affiliate';
    if (AGENT_HOSTS.test(h)) return 'agent_referral';
    if (MARKETPLACES.test(h)) return 'commercial_direct';
    return 'official_direct';
  }

  /*
    תווית גלויה לכל קישור, לפי אותו סיווג בדיוק (statusFor), כדי שהתווית והמדידה לא יסתרו זו את זו:
      official_direct           "אתר רשמי"
      affiliate, agent_referral "קישור שותפים", ולידו משפט הגילוי
      commercial_direct         בלי תווית שותפים. אין שם עמלה (למשל Booking), ולכן לא מציגים אותו כשותפים
    בלי טענה על מחיר זהה, כי היא לא נבדקה לכל ספק.
  */
  var TRUST_LABEL = { official_direct: 'אתר רשמי', affiliate: 'קישור שותפים', agent_referral: 'קישור שותפים' };
  var TRUST_DISCLOSURE = 'אם תבוצע הזמנה דרך הקישור, GoLondon עשויה לקבל עמלה.';
  function trustFor(url) {
    var st = statusFor(url);
    var paid = st === 'affiliate' || st === 'agent_referral';
    return { status: st, label: TRUST_LABEL[st] || '', disclosure: paid ? TRUST_DISCLOSURE : '', paid: paid };
  }
  function relFor(status) {
    if (status === 'affiliate' || status === 'agent_referral') return 'sponsored noopener nofollow';
    return status === 'commercial_direct' ? 'noopener nofollow' : 'noopener';
  }

  /*
    ה-sub_id שמופיע בדוחות של טרוולפייאאוטס הוא בדיוק המחרוזת שיושבת
    בקישור. גוזרים אותו מהקישור ולא בונים אותו מחדש, כדי ששני הצדדים
    לא יוכלו להיפרד זה מזה. קישור קבוע, בלי sub_id, מחזיר מחרוזת ריקה.
  */
  function subIdOf(url) {
    var m = /[?&]sub_id=([^&#]*)/.exec(String(url || ''));
    if (!m) return '';
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }

  function reportClick(d) {
    d = d || {};
    var clicked = cleanUrl(d.clicked_url);
    var detail = {
      offer: d.offer || '',
      slot: d.slot || '',
      page: d.page || currentPageId(),
      brand: d.brand || brandFor(d.destination_url || d.clicked_url),
      clicked_url: clicked,
      destination_url: cleanUrl(d.destination_url || d.clicked_url),
      link_text: String(d.link_text || '').replace(/\s+/g, ' ').trim().slice(0, 60),
      affiliate_status: d.affiliate_status || statusFor(d.clicked_url),
      product_slug: String(d.product_slug || '').slice(0, 60),
      sub_id: subIdOf(d.clicked_url)
    };
    if (d.source_component) detail.source_component = d.source_component;
    if (d.place_id) detail.place_id = d.place_id;
    document.dispatchEvent(new CustomEvent('golondon:affiliate-click', { detail: detail }));
  }

  /*
    בונה את כתובת היעד הסופית.
    כל עוד אין מזהה חשבון ברשת השותפים, או שההצעה הספציפית עדיין לא הוגדרה בה,
    מוחזר הקישור הישיר לספק. העמוד עובד ומועיל לגולש בכל מקרה.
  */
  function buildUrl(cfg, offer, slotId, offerId, extra, deepUrl) {
    /* חלק מהספקים ב-Travelpayouts לא עובדים עם פורמט ה-marker/program_id הרגיל
       ומספקים במקום זה קישור מעקב קבוע משלהם. אם קיים כזה, משתמשים בו ישירות. */
    if (offer.direct_link) return offer.direct_link;

    /*
      deepUrl: עמוד מוצר ספציפי אצל אותו ספק (למשל עמוד הכרטיס למצודת לונדון בטיקטס)
      במקום עמוד הקטגוריה הכללי של ההצעה. אותו marker, אותה תוכנית, אותו sub_id,
      רק היעד שונה. בלי מזהה חשבון מוחזר עמוד המוצר עצמו, בלי מעקב.
    */
    var target = deepUrl || offer.url;

    var net = cfg.network || {};
    var ready = net.marker && offer.program_id;
    if (!ready) return target;

    var params = [
      'marker=' + encodeURIComponent(net.marker),
      'p=' + encodeURIComponent(offer.program_id),
      'u=' + encodeURIComponent(target),
      'sub_id=' + encodeURIComponent(buildSubId(cfg, slotId, offerId, extra))
    ];
    if (offer.campaign_id) params.push('campaign_id=' + encodeURIComponent(offer.campaign_id));
    if (net.trs) params.push('trs=' + encodeURIComponent(net.trs));

    return net.redirect_base + '?' + params.join('&');
  }

  /*
    חשיפה של כרטיס. בלי זה אפשר לדעת רק מי לחץ, ולא כמה אנשים בכלל
    ראו את ההצעה, ואז אי אפשר להבדיל בין כרטיס שלא משכנע לכרטיס
    שיושב במקום שאף אחד לא מגיע אליו.
    נשלח פעם אחת לכל כרטיס בכל טעינת עמוד, כשחצי ממנו נכנס למסך.
    כרטיס שמוסתר בתוך קבוצה מקופלת אינו נספר, וזה נכון: לא ראו אותו.
  */
  var seen = null;
  function watchCard(a, detail) {
    if (typeof IntersectionObserver !== 'function') return;
    if (!seen) {
      seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          seen.unobserve(el);
          if (el.__affSeen) return;
          el.__affSeen = true;
          document.dispatchEvent(new CustomEvent('golondon:affiliate-impression', {
            detail: el.__affDetail || {}
          }));
        });
      }, { threshold: 0.5 });
    }
    a.__affDetail = detail;
    seen.observe(a);
  }

  function buildCard(cfg, offer, slotId, offerId, opts) {
    opts = opts || {};
    var a = document.createElement('a');
    a.className = 'aff-card';
    a.href = buildUrl(cfg, offer, slotId, offerId);
    a.target = '_blank';
    /* sponsored הוא הסימון שגוגל דורש על קישור שיש מאחוריו תמורה כספית. רק שם, ולא על ספק ישיר בלי עמלה */
    var trust = trustFor(a.href);
    a.rel = relFor(trust.status);
    a.setAttribute('data-aff-status', trust.status);
    a.setAttribute('data-offer', offerId);
    a.setAttribute('data-slot', slotId);

    var head = document.createElement('div');
    head.className = 'aff-card-head';

    var icon = document.createElement('span');
    icon.className = 'aff-card-icon';
    icon.innerHTML = '<i class="fas ' + (offer.icon || 'fa-arrow-left') + '"></i>';

    var title = document.createElement('span');
    title.className = 'aff-card-title';
    /* בתוך קבוצה הכותרת היא שם הספק, כי סוג המוצר כבר כתוב בכותרת הסעיף */
    title.textContent = opts.title || offer.title;

    head.appendChild(icon);
    head.appendChild(title);

    var desc = document.createElement('p');
    desc.className = 'aff-card-desc';
    desc.textContent = offer.desc;

    var cta = document.createElement('span');
    cta.className = 'aff-card-cta';
    cta.innerHTML = '<i class="fas fa-arrow-left"></i> ' + (offer.cta || 'למידע נוסף');

    a.appendChild(head);
    a.appendChild(desc);
    if (trust.label) {
      var tag = document.createElement('span');
      tag.className = 'aff-trust ' + (trust.paid ? 'aff-trust--aff' : 'aff-trust--official');
      tag.textContent = trust.label;
      a.appendChild(tag);
    }
    if (trust.disclosure) {
      var disc = document.createElement('p');
      disc.className = 'aff-disc';
      disc.textContent = trust.disclosure;
      a.appendChild(disc);
    }
    a.appendChild(cta);

    a.addEventListener('click', function () {
      /* אירוע פתוח שכל שכבת מדידה עתידית יכולה להאזין לו, בלי לשנות את הקובץ הזה */
      reportClick({
        offer: offerId, slot: slotId, page: currentPageId(), brand: offer.brand,
        clicked_url: a.href, destination_url: offer.url, link_text: offer.cta || ''
      });
    });

    watchCard(a, {
      offer: offerId, slot: slotId, page: currentPageId(),
      brand: offer.brand || brandFor(a.href),
      affiliate_status: statusFor(a.href),
      sub_id: subIdOf(a.href)
    });

    return a;
  }

  /*
    קבוצת מוצרים: למשל "ביטוח", שבתוכה סעיף "ביטוח נסיעות" עם שני ספקים
    וסעיף נפרד "ביטוח ביטול מכל סיבה". כל כרטיס בתוכה נבנה ונמדד בדיוק
    כמו כרטיס רגיל (אותו buildCard, אותו אירוע affiliate_click).
  */
  function buildGroup(cfg, group, slotId, groupId) {
    var wrap = document.createElement('div');
    wrap.className = 'aff-group';
    wrap.setAttribute('data-group', groupId);

    var head = document.createElement('div');
    head.className = 'aff-group-head';
    var icon = document.createElement('span');
    icon.className = 'aff-card-icon';
    icon.innerHTML = '<i class="fas ' + (group.icon || 'fa-layer-group') + '"></i>';
    var title = document.createElement('span');
    title.className = 'aff-group-title';
    title.setAttribute('role', 'heading');
    title.setAttribute('aria-level', '3');
    title.tabIndex = -1;
    title.textContent = group.title || '';
    head.appendChild(icon);
    head.appendChild(title);
    wrap.appendChild(head);

    var count = 0;
    (group.sections || []).forEach(function (section) {
      var cards = [];
      (section.offers || []).forEach(function (offerId) {
        var offer = cfg.offers && cfg.offers[offerId];
        if (!offer || !offer.url) return;
        cards.push(buildCard(cfg, offer, slotId, offerId, { title: offer.brand || offer.title }));
      });
      if (!cards.length) return;

      var sec = document.createElement('div');
      sec.className = 'aff-group-section';
      sec.setAttribute('data-section', section.id || '');
      var st = document.createElement('div');
      st.className = 'aff-group-section-title';
      st.textContent = section.title || '';
      sec.appendChild(st);
      if (section.desc) {
        var sd = document.createElement('p');
        sd.className = 'aff-group-section-desc';
        sd.textContent = section.desc;
        sec.appendChild(sd);
      }
      var grid = document.createElement('div');
      grid.className = 'aff-grid';
      cards.forEach(function (c) { grid.appendChild(c); });
      sec.appendChild(grid);
      /* הערה ניטרלית מתחת לכרטיסי הסעיף, למשל הסבר למה מחירים בין ספקים אינם ברי השוואה ישירה */
      if (section.note) {
        var sn = document.createElement('p');
        sn.className = 'aff-group-section-note';
        sn.textContent = section.note;
        sec.appendChild(sn);
      }
      wrap.appendChild(sec);
      count += cards.length;
    });

    return count ? wrap : null;
  }

  /* כרטיס מסכם אחד שפותח את הקבוצה בלחיצה, לעמודים שבהם הקבוצה המלאה תעמיס */
  function buildGroupToggle(group, panel) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'aff-card aff-card--toggle';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', panel.id);

    var head = document.createElement('div');
    head.className = 'aff-card-head';
    var icon = document.createElement('span');
    icon.className = 'aff-card-icon';
    icon.innerHTML = '<i class="fas ' + (group.icon || 'fa-layer-group') + '"></i>';
    var title = document.createElement('span');
    title.className = 'aff-card-title';
    title.textContent = group.summary_title || group.title || '';
    head.appendChild(icon);
    head.appendChild(title);

    var desc = document.createElement('p');
    desc.className = 'aff-card-desc';
    desc.textContent = group.summary_desc || '';

    var cta = document.createElement('span');
    cta.className = 'aff-card-cta';
    cta.innerHTML = '<i class="fas fa-arrow-left"></i> ' + (group.summary_cta || 'הצגת האפשרויות');

    b.appendChild(head);
    b.appendChild(desc);
    b.appendChild(cta);

    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
      if (open) {
        panel.hidden = true;
      } else {
        panel.hidden = false;
        var h = panel.querySelector('.aff-group-title');
        if (h && h.focus) h.focus({ preventScroll: false });
      }
    });

    return b;
  }

  function renderInto(container, cfg) {
    var slotId = container.getAttribute('data-affiliate');
    var offerIds = (cfg.slots && cfg.slots[slotId]) || [];
    /*
      מיקום שהוכרז בעמוד ולא הוגדר בקובץ ההגדרות השאיר עד היום בלוק ריק
      בלי שום סימן, וכך אחד עשר עמודים איבדו את קישורי ההכנסה שלהם בשקט.
      אזהרה בקונסול הופכת תקלה שקטה לתקלה שרואים.
    */
    if (!offerIds.length) {
      if (window.console && console.warn) {
        console.warn('[affiliate] מיקום לא מוכר או ריק: "' + slotId + '". יש להגדיר אותו ב-affiliate.json');
      }
      return;
    }

    var block = document.createElement('div');
    block.className = 'aff-block';

    var heading = container.getAttribute('data-title') || 'שווה לבדוק לפני הנסיעה';
    var titleEl = document.createElement('div');
    titleEl.className = 'aff-block-title';
    titleEl.textContent = heading;
    block.appendChild(titleEl);

    var grid = document.createElement('div');
    grid.className = 'aff-grid';

    /* קבוצות שנפתחות מראש מוצגות מעל הרשת, קבוצות מכווצות מקבלות כרטיס ברשת ופאנל מתחתיה */
    var expandedGroups = [];
    var panels = [];
    var groupNote = '';
    var cardCount = 0;

    offerIds.forEach(function (offerId) {
      var group = cfg.groups && cfg.groups[offerId];
      if (group && group.sections) {
        var el = buildGroup(cfg, group, slotId, offerId);
        if (!el) return;
        if (group.note && !groupNote) groupNote = group.note;
        cardCount += el.querySelectorAll('.aff-card').length;
        var expanded = (group.expanded_in_slots || []).indexOf(slotId) !== -1;
        if (expanded) {
          expandedGroups.push(el);
        } else {
          var panel = document.createElement('div');
          panel.className = 'aff-group-panel';
          panel.id = 'aff-group-' + offerId + '-' + slotId;
          panel.hidden = true;
          panel.appendChild(el);
          panels.push(panel);
          grid.appendChild(buildGroupToggle(group, panel));
        }
        return;
      }
      var offer = cfg.offers && cfg.offers[offerId];
      if (!offer || !offer.url) return;
      grid.appendChild(buildCard(cfg, offer, slotId, offerId));
      cardCount += 1;
    });

    if (!cardCount) return;
    expandedGroups.forEach(function (g) { block.appendChild(g); });
    if (grid.children.length) block.appendChild(grid);
    panels.forEach(function (p) { block.appendChild(p); });

    var note = document.createElement('p');
    note.className = 'aff-note';
    /* בבלוק שמכיל קישורים המשויכים לסוכן (ולא רק קישורי שותפים) הניסוח מגיע מהקבוצה עצמה,
       בלי טענה על מחיר זהה לרכישה ישירה */
    /* בלוק שאין בו אף קישור שותפים (למשל ספק ישיר בלבד) לא מקבל משפט על עמלה, רק את הקישור לגילוי הנאות */
    var hasPaid = !!block.querySelector('[data-aff-status="affiliate"],[data-aff-status="agent_referral"]');
    note.innerHTML = (groupNote
      ? groupNote.replace(/</g, '&lt;') + ' אנחנו ממליצים רק על שירותים שהיינו ממליצים עליהם גם בלי זה. '
      : (hasPaid ? 'קישור שמסומן "קישור שותפים": אם תבוצע הזמנה דרכו, GoLondon עשויה לקבל עמלה. ' : '')) +
      '<a href="' + DISCLOSURE_URL + '">גילוי נאות מלא</a>';
    block.appendChild(note);

    container.appendChild(block);
  }

  /*
    ממשק ציבורי לעמודים שבונים קישורים בעצמם, למשל בונה המסלול,
    שצריך קישור כרטיסים נפרד לכל אטרקציה במסלול.
    כך לוגיקת בניית הקישור והמעקב נשארת במקום אחד בלבד.
  */
  var loaded = null;

  window.GoLondonAffiliate = {
    whenReady: function (cb) {
      if (loaded) loaded.then(cb).catch(function () {});
    },
    /* extra מאפשר לפצל את המדידה גם ברמת הפריט הבודד בתוך העמוד.
       deepUrl (אופציונלי) מפנה לעמוד מוצר ספציפי אצל אותו ספק במקום לעמוד הכללי של ההצעה */
    linkFor: function (cfg, offerId, slotId, extra, deepUrl) {
      var offer = cfg && cfg.offers && cfg.offers[offerId];
      if (!offer || !offer.url) return null;
      return buildUrl(cfg, offer, slotId, offerId, extra, deepUrl);
    },
    /* דיווח קליק מסחרי מכל רכיב באתר, באותה סכימה של הכרטיסים */
    reportClick: reportClick,
    statusFor: statusFor,
    /* התווית והגילוי לכל קישור, לשימוש חלון המקום ועמודים שבונים קישורים בעצמם */
    trustFor: trustFor,
    relFor: relFor,
    brandFor: brandFor,
    hostOf: hostOf
  };

  function init() {
    injectStyles();

    loaded = fetch(CONFIG_URL, { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('affiliate.json לא נטען, סטטוס ' + r.status);
        return r.json();
      })
      .then(function (cfg) {
        document.querySelectorAll('[data-affiliate]').forEach(function (c) {
          renderInto(c, cfg);
        });
        return cfg;
      })
      .catch(function (err) {
        /* כשלון טעינה לא ישבור את העמוד. פשוט לא יוצג בלוק ההמלצות. */
        if (window.console) console.warn('[affiliate]', err.message);
        throw err;
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
