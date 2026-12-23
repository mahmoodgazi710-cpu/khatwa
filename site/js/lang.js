// لغة الواجهة والمحتوى. تغييرها يعيد تحميل الصفحة، فتُقرأ القيم مرة واحدة فقط.
const pick = () => {
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked === 'en' || asked === 'ar') { try { localStorage.setItem('khatwa-lang', asked); } catch { /* التخزين مغلق */ } return asked; }
  try { return localStorage.getItem('khatwa-lang') === 'en' ? 'en' : 'ar'; } catch { return 'ar'; }
};
export const LANG = pick();
export const EN = LANG === 'en';
/** t('عربي', 'English') */
export const t = (ar, en) => EN ? en : ar;
export function setLang(l) { try { localStorage.setItem('khatwa-lang', l); } catch { /* يبقى الرابط */ } const u = new URL(location.href); u.searchParams.set('lang', l); location.href = u.href; }
