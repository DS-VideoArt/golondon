// ===== פס מידע חי =====

// שעון לונדון — מתעדכן כל שנייה
function updateClock() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('he-IL', {
    timeZone: 'Europe/London',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  document.getElementById('london-time').textContent = timeStr;
}
updateClock();
setInterval(updateClock, 1000);

// מזג אוויר — Open-Meteo (חינם, ללא מפתח)
const weatherCodes = {
  0:'☀️', 1:'🌤️', 2:'⛅', 3:'☁️',
  45:'🌫️', 48:'🌫️',
  51:'🌦️', 53:'🌦️', 55:'🌧️',
  61:'🌧️', 63:'🌧️', 65:'🌧️',
  71:'❄️', 73:'❄️', 75:'❄️',
  80:'🌦️', 81:'🌦️', 82:'⛈️',
  95:'⛈️', 96:'⛈️', 99:'⛈️'
};
async function fetchWeather() {
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=51.5074&longitude=-0.1278&current_weather=true'
    );
    const data = await res.json();
    const temp = Math.round(data.current_weather.temperature);
    const code = data.current_weather.weathercode;
    const icon = weatherCodes[code] || '🌤️';
    document.getElementById('weather-icon').textContent = icon;
    document.getElementById('weather-temp').textContent = temp + '°C';
  } catch {
    document.getElementById('weather-temp').textContent = '--°C';
  }
}
fetchWeather();
setInterval(fetchWeather, 30 * 60 * 1000);

// שער לירה שטרלינג — ExchangeRate-API (חינם, ללא מפתח)
async function fetchGBP() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/GBP');
    const data = await res.json();
    const rate = data.rates.ILS.toFixed(2);
    document.getElementById('gbp-rate').textContent = rate;
  } catch {
    document.getElementById('gbp-rate').textContent = '--';
  }
}
fetchGBP();
setInterval(fetchGBP, 60 * 60 * 1000);

// ===== ניווט — גלילה
const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  });
}

// תפריט נייד
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');
/*
  קורא מסך צריך לדעת אם התפריט פתוח או סגור, ומשתמש מקלדת צריך
  דרך לסגור אותו בלי לחפש את הכפתור. aria-expanded מסונכרן לכל
  שינוי, ו-Escape סוגר ומחזיר את המיקוד לכפתור שפתח.
*/
/* בעמודים עם המעטפת האחידה (build_chrome.py) התפריט מנוהל ב-chrome.js, ואין burger */
if (burger && mobileMenu) {
  function setMenu(open) {
    mobileMenu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  }
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-controls', 'mobileMenu');
  burger.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setMenu(false));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
      setMenu(false);
      burger.focus();
    }
  });
}

// מונה מספרים סטטיסטיקה
function animateCounter(el) {
  const target = +el.dataset.target;
  const duration = 2000;
  const step = target / (duration / 16);
  let current = 0;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) { current = target; clearInterval(timer); }
    el.textContent = target >= 1000
      ? Math.floor(current).toLocaleString('he-IL')
      : Math.floor(current);
  }, 16);
}

// אנימציה בגלילה
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    if (el.classList.contains('counter')) {
      animateCounter(el);
    } else {
      el.classList.add('visible');
    }
    observer.unobserve(el);
  });
}, { threshold: 0.15 });

// כרטיסים
document.querySelectorAll('.article-card, .route-card, .why-item').forEach((el, i) => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(28px)';
  el.style.transition = `opacity 0.5s ease ${i * 0.06}s, transform 0.5s ease ${i * 0.06}s`;
  el.classList.add('anim-item');
  observer.observe(el);
});

// מונים
document.querySelectorAll('.counter').forEach(el => observer.observe(el));

// CSS class לאנימציה
document.head.insertAdjacentHTML('beforeend', `
  <style>
    .anim-item.visible { opacity: 1 !important; transform: translateY(0) !important; }
  </style>
`);

// טופס ניוזלטר
/*
  הרשמה לעדכונים במייל.
  עד כה הפונקציה הזו רק הציגה הודעת הצלחה ולא שמרה שום דבר, ולכן כל
  הכתובות שנרשמו אבדו. עכשיו הכתובת נשלחת לטפסים של נטליפיי ונשמרת שם,
  ומשם גם יוצאת התראה למייל לפי ההגדרה בלוח הבקרה.
*/
function handleNewsletter(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button');
  const input = form.querySelector('input[type="email"]');
  const original = btn.textContent;

  if (form.querySelector('[name="bot-field"]') && form.querySelector('[name="bot-field"]').value) return;

  btn.disabled = true;
  btn.textContent = 'שולח...';

  fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(new FormData(form)).toString()
  })
  .then(function () {
    btn.textContent = '✓ נרשמת!';
    btn.style.background = '#16a34a';
    input.value = '';
  })
  .catch(function () {
    btn.textContent = 'נסו שוב';
    btn.style.background = '#b91c1c';
  })
  .then(function () {
    setTimeout(function () {
      btn.disabled = false;
      btn.textContent = original;
      btn.style.background = '';
    }, 3000);
  });
}
