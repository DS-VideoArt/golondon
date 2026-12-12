/*
  התנהגות המעטפת האחידה: פתיחת תפריט הנייד, וכפתור החיפוש בנייד
  שפותח את התפריט וממקד את שדה החיפוש. אין כאן מדידה: analytics.js
  ממשיך למדוד לחיצות על קישורים כרגיל.
*/
(function () {
  function init() {
    var site = document.querySelector('.gl-site');
    if (!site) return;
    var btn = site.querySelector('.gl-menu-btn:not(.gl-search-btn)');
    var sbtn = site.querySelector('.gl-search-btn');
    var panel = site.querySelector('.gl-panel');
    if (!btn || !panel) return;

    function setOpen(open, focusSearch) {
      panel.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (sbtn) sbtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.innerHTML = open ? '<i class="fas fa-xmark" aria-hidden="true"></i>' : '<i class="fas fa-bars" aria-hidden="true"></i>';
      if (open && focusSearch) {
        var inp = panel.querySelector('input[type="search"]');
        if (inp) inp.focus();
      }
    }
    btn.addEventListener('click', function () { setOpen(!panel.classList.contains('open'), false); });
    if (sbtn) sbtn.addEventListener('click', function () { setOpen(true, true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('open')) { setOpen(false); btn.focus(); }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980 && panel.classList.contains('open')) setOpen(false);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
