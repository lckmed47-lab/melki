// MELKI landing: language switch (FR/EN/AR + RTL), platform-aware download, live app demo,
// scroll reveals, counters, tilt and magnetic buttons. All motion stops with reduced motion.
const T = {
  fr: {},
  en: {
    skip: 'Skip to download', navFeatures: 'Features', navDemo: 'Try it', navDownload: 'Download', navFaq: 'Questions',
    eyebrow: 'Real estate · Sale & Rent · Algeria', heroTitle: 'Find your property,<br /><em>build your plans.</em>',
    heroLead: 'Listings verified by our team, legal documents explained, price estimates and visits in two taps. Free, in all 58 provinces.',
    ctaDownload: 'Download the app', ctaWeb: 'Open in the browser', tWilayas: 'provinces', tLangs: 'languages', tFree: 'forever',
    phoneSub: 'Real estate · Sale & Rent', fc1: 'Verified by MELKI', fc2: 'Within market range',
    featEyebrow: 'Why MELKI', featTitle: 'No more dubious listings.',
    f1t: 'Verified listings', f1d: 'Our team checks the owner’s identity and documents before granting the “Verified” badge.',
    f2t: 'Documents explained', f2d: 'Livret foncier, notarized deed, permit, certificate of conformity, private deed: you know what each one guarantees.',
    f3t: 'The right price', f3d: 'The MELKI estimate compares similar homes in the province and works out notary and registration fees.',
    f4t: 'Map and neighborhood', f4d: 'Search around you, draw an area and see schools, hospitals and transport nearby.',
    f5t: 'Organized visits', f5d: 'Pick a day and time slot, chat with the owner in the app, call or write on WhatsApp.',
    f6t: 'Instant alerts', f6d: 'Get notified as soon as a home matches your search, or a favorite’s price changes.',
    demoEyebrow: 'Live demo', demoTitle: 'Try it right here, right now.', demoLead: 'This is the real app, connected to real listings. Pick a screen:',
    d1: 'Home', d2: 'Search', d3: 'Map', d4: 'A listing',
    n1: 'provinces covered', n2: 'municipalities', n3: 'documents explained', n4: 'languages',
    dlEyebrow: 'Free download', dlTitle: 'On your phone in one minute.',
    apkMeta: 'APK file · 7 MB · Android 7 or later', apkBtn: 'Download for Android',
    a1: 'Tap the button and open the melki.apk file', a2: 'Allow “Install unknown apps” for your browser', a3: 'Tap “Install”: MELKI appears on your home screen',
    iosMeta: 'Through Safari · nothing heavy to install', iosBtn: 'Open MELKI in Safari',
    i1: 'Open melki.surge.sh/app in Safari', i2: 'Tap Share, then “Add to Home Screen”', i3: 'Tap “Add”: MELKI opens like an app',
    qrText: 'On a computer? Scan with your phone.', faqTitle: 'Frequently asked questions',
    q1: 'Is MELKI really free?', r1: 'Yes. Publishing, searching, contacting and visiting are free, for owners as well as buyers and tenants.',
    q2: 'Why does Android ask for permission?', r2: 'MELKI is distributed directly, not through the Play Store, so Android asks you once before installing a downloaded file.',
    q3: 'How does a listing become “Verified”?', r3: 'The owner sends their ID card and documents. The MELKI team checks them before publishing. A published title (livret foncier or notarized deed) is required for the badge.',
    q4: 'Can everyone see my documents?', r4: 'No. ID cards and legal documents are private: only you and the verification team can open them.',
    footNote: 'Real estate in Algeria', credits: 'Photo credits', stickyText: 'MELKI free on your phone', stickyBtn: 'Download',
  },
  ar: {
    skip: 'انتقل إلى التحميل', navFeatures: 'المزايا', navDemo: 'جرّب', navDownload: 'تحميل', navFaq: 'أسئلة',
    eyebrow: 'عقارات · بيع وكراء · الجزائر', heroTitle: 'اعثر على عقارك،<br /><em>وحقّق مشاريعك.</em>',
    heroLead: 'إعلانات يتحقق منها فريقنا، ووثائق قانونية مشروحة، وتقدير للسعر، وزيارات بضغطتين. مجاني في الولايات الـ58.',
    ctaDownload: 'حمّل التطبيق', ctaWeb: 'افتحه في المتصفح', tWilayas: 'ولاية', tLangs: 'لغات', tFree: 'مجاناً دائماً',
    phoneSub: 'عقارات · بيع وكراء', fc1: 'موثَّق من MELKI', fc2: 'ضمن نطاق السوق',
    featEyebrow: 'لماذا MELKI', featTitle: 'وداعاً للإعلانات المشبوهة.',
    f1t: 'إعلانات موثّقة', f1d: 'يتحقق فريقنا من هوية المالك ووثائقه قبل منح شارة «موثَّق».',
    f2t: 'وثائق مشروحة', f2d: 'الدفتر العقاري، عقد الملكية، رخصة البناء، شهادة المطابقة، العقد العرفي: تعرف ما تضمنه كل وثيقة.',
    f3t: 'السعر العادل', f3d: 'يقارن تقدير MELKI العقارات المشابهة في الولاية ويحسب أتعاب الموثق وحقوق التسجيل.',
    f4t: 'الخريطة والحي', f4d: 'ابحث حولك، وحدّد منطقة، وشاهد المدارس والمستشفيات والنقل القريبة.',
    f5t: 'زيارات منظّمة', f5d: 'اختر اليوم والفترة، وتحدّث مع المالك داخل التطبيق، أو اتصل به أو راسله على واتساب.',
    f6t: 'تنبيهات فورية', f6d: 'يصلك إشعار فور نشر عقار يطابق بحثك، أو تغيّر سعر عقار في مفضلتك.',
    demoEyebrow: 'تجربة مباشرة', demoTitle: 'جرّبه هنا، الآن.', demoLead: 'هذا هو التطبيق الحقيقي، متصل بالإعلانات الحقيقية. اختر شاشة:',
    d1: 'الرئيسية', d2: 'البحث', d3: 'الخريطة', d4: 'إعلان',
    n1: 'ولاية مغطاة', n2: 'بلدية', n3: 'وثائق مشروحة', n4: 'لغات',
    dlEyebrow: 'تحميل مجاني', dlTitle: 'على هاتفك في دقيقة.',
    apkMeta: 'ملف APK · 7 ميغا · أندرويد 7 أو أحدث', apkBtn: 'حمّل لأندرويد',
    a1: 'اضغط الزر وافتح ملف melki.apk', a2: 'اسمح لمتصفحك بـ«تثبيت تطبيقات غير معروفة»', a3: 'اضغط «تثبيت»: يظهر MELKI في الشاشة الرئيسية',
    iosMeta: 'عبر Safari · دون تثبيت ثقيل', iosBtn: 'افتح MELKI في Safari',
    i1: 'افتح melki.surge.sh/app في Safari', i2: 'اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية»', i3: 'اضغط «إضافة»: يفتح MELKI كتطبيق',
    qrText: 'على الحاسوب؟ امسح الرمز بهاتفك.', faqTitle: 'أسئلة شائعة',
    q1: 'هل MELKI مجاني فعلاً؟', r1: 'نعم. النشر والبحث والتواصل والزيارات مجانية، للملاك وللمشترين والمستأجرين.',
    q2: 'لماذا يطلب أندرويد إذناً؟', r2: 'يُوزَّع MELKI مباشرة دون متجر Play، لذلك يطلب أندرويد موافقتك مرة واحدة لتثبيت ملف محمَّل.',
    q3: 'كيف يصبح الإعلان «موثَّقاً»؟', r3: 'يرسل المالك بطاقة تعريفه ووثائقه، ويتحقق منها فريق MELKI قبل النشر. يُشترط سند مُشهر (دفتر عقاري أو عقد ملكية) للحصول على الشارة.',
    q4: 'هل يرى الجميع وثائقي؟', r4: 'لا. بطاقات التعريف والوثائق القانونية خاصة: لا يطّلع عليها إلا أنت وفريق التحقق.',
    footNote: 'العقار في الجزائر', credits: 'حقوق الصور', stickyText: 'MELKI مجاناً على هاتفك', stickyBtn: 'حمّل',
  },
}
const SITE = 'https://melki.surge.sh/'
const APK = 'https://github.com/lckmed47-lab/melki/releases/latest/download/melki.apk'
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
document.documentElement.classList.add('js')

// keep the French text that is already in the page as the source
document.querySelectorAll('[data-i18n]').forEach((el) => { T.fr[el.dataset.i18n] = el.textContent })
document.querySelectorAll('[data-i18n-html]').forEach((el) => { T.fr[el.dataset.i18nHtml] = el.innerHTML })

function setLang(l) {
  const d = T[l] || T.fr
  document.documentElement.lang = l
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
  document.querySelectorAll('[data-i18n]').forEach((el) => { const v = d[el.dataset.i18n] ?? T.fr[el.dataset.i18n]; if (v != null) el.textContent = v })
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { const v = d[el.dataset.i18nHtml] ?? T.fr[el.dataset.i18nHtml]; if (v != null) el.innerHTML = v })
  document.querySelectorAll('.langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)))
  try { localStorage.setItem('melki:lang', JSON.stringify(l)) } catch { /* private mode */ }
  const f = document.getElementById('liveApp') // the demo app shares the language
  if (f && f.dataset.loaded) f.contentWindow.location.reload()
}
document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)))
let start = 'fr'
try { start = JSON.parse(localStorage.getItem('melki:lang')) || (navigator.language || '').slice(0, 2) } catch { start = (navigator.language || '').slice(0, 2) }
setLang(T[start] && start !== 'fr' ? start : 'fr')

// platform-aware primary button
const ua = navigator.userAgent
const isAndroid = /android/i.test(ua)
const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const cta = document.getElementById('primaryCta')
if (isAndroid) { cta.href = APK; document.getElementById('dl-android').classList.add('is-yours') }
if (isIos) { cta.href = '#dl-ios'; document.getElementById('dl-ios').classList.add('is-yours') }

// live demo: switch the embedded app between screens
const frame = document.getElementById('liveApp')
frame.addEventListener('load', () => { frame.dataset.loaded = '1' })
document.querySelectorAll('.tabs [role="tab"]').forEach((tab) => tab.addEventListener('click', () => {
  document.querySelectorAll('.tabs [role="tab"]').forEach((x) => x.setAttribute('aria-selected', String(x === tab)))
  try { frame.contentWindow.location.hash = tab.dataset.route } catch { frame.src = './app/?embed=1' + tab.dataset.route }
}))

// reveal on scroll + counters
const counters = new Set(document.querySelectorAll('.count'))
function runCount(el) {
  const to = +el.dataset.to, t0 = performance.now(), dur = reduce ? 0 : 1400
  const step = (t) => { const k = dur ? Math.min(1, (t - t0) / dur) : 1; el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('fr-FR').replace(/ /g, ' '); if (k < 1) requestAnimationFrame(step) }
  requestAnimationFrame(step)
}
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return
  e.target.classList.add('in')
  e.target.querySelectorAll?.('.count').forEach((c) => { if (counters.delete(c)) runCount(c) })
  io.unobserve(e.target)
}), { threshold: 0.15 })
document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el) })

// sticky download bar after the hero
const sticky = document.getElementById('stickyCta')
const heroIo = new IntersectionObserver(([e]) => sticky.classList.toggle('show', !e.isIntersecting && !location.hash.startsWith('#download')))
heroIo.observe(document.querySelector('.hero'))
new IntersectionObserver(([e]) => { if (e.isIntersecting) sticky.classList.remove('show') }).observe(document.getElementById('download'))

if (!reduce && matchMedia('(hover: hover)').matches) {
  // 3D tilt of the hero phone following the pointer
  const dev = document.querySelector('[data-tilt] .phone')
  document.querySelector('[data-tilt]').addEventListener('pointermove', (e) => {
    const r = dev.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    dev.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`
  })
  document.querySelector('[data-tilt]').addEventListener('pointerleave', () => { dev.style.transform = '' })
  // magnetic buttons
  document.querySelectorAll('.magnetic').forEach((b) => {
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)` })
    b.addEventListener('pointerleave', () => { b.style.transform = '' })
  })
}

// QR code to this page for desktop visitors
window.addEventListener('load', () => {
  const c = document.getElementById('qr')
  if (!window.qrcode || !c) return
  const q = window.qrcode(0, 'M'); q.addData(SITE); q.make()
  const n = q.getModuleCount(), s = c.width / n, ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = '#0f1f45'
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) ctx.fillRect(Math.floor(k * s), Math.floor(r * s), Math.ceil(s), Math.ceil(s))
})
