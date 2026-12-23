// الحسابات والبلاغات. فارغ = لا يظهر أي أثر لهما في الموقع. طريقة التفعيل في server/README.md
// المفتاح هنا هو المفتاح العام (anon / publishable)، ومكانه الطبيعي في الصفحة. لا تضع المفتاح السري service_role أبدًا.
const HERE = { url: '', key: '' };
export const CLOUD = globalThis.KHATWA_CLOUD || HERE; // KHATWA_CLOUD يستخدمه الفحص الآلي فقط
export const ISSUES = 'https://github.com/mahmoodgazi710-cpu/khatwa/issues/new';
