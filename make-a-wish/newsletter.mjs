// Only configure after the hosted form, privacy notice and double opt-in are tested.
// Public form URL, not a secret. Never put API tokens or personal data here.
export const SIGNUP_URL = '';
const COPY = {
 en: {title:'More inspiration for 2027',body:'Enjoy free weekly numerology insights, affirmations and occasional offers. Joining is optional.',cta:'Join the free newsletter',privacy:'Privacy Policy'},
 ro: {title:'Mai multă inspirație pentru 2027',body:'Primește gratuit informații săptămânale de numerologie, afirmații și ocazional oferte. Abonarea este opțională.',cta:'Abonează-te gratuit',privacy:'Politica de confidențialitate'},
 es: {title:'Más inspiración para 2027',body:'Recibe gratis consejos semanales de numerología, afirmaciones y ofertas ocasionales. Suscribirse es opcional.',cta:'Suscríbete gratis',privacy:'Política de privacidad'},
 it: {title:'Più ispirazione per il 2027',body:'Ricevi gratuitamente spunti settimanali di numerologia, affermazioni e offerte occasionali. L’iscrizione è facoltativa.',cta:'Iscriviti gratis',privacy:'Informativa sulla privacy'},
 fr: {title:'Plus d’inspiration pour 2027',body:'Recevez gratuitement des conseils hebdomadaires de numérologie, des affirmations et des offres occasionnelles. L’inscription est facultative.',cta:'Abonnez-vous gratuitement',privacy:'Politique de confidentialité'}
};
export function approvedSignupUrl(value) {
 if (typeof value !== 'string' || !value) return null;
 try {
  const u = new URL(value);
  // Brevo-hosted public signup form only; do not append visitor information.
  if (u.protocol !== 'https:' || !u.hostname.endsWith('.sibforms.com') || u.username || u.password || u.port || u.search || u.hash || !u.pathname.startsWith('/serve/')) return null;
  return u.href;
 } catch { return null; }
}
export function newsletterCopy(language) { return Object.hasOwn(COPY,language) ? COPY[language] : COPY.en; }
export function updateNewsletter(ready, language, {root=document, signupUrl=SIGNUP_URL}={}) {
 const panel=root.getElementById('wish-newsletter'), link=root.getElementById('wish-newsletter-link');
 if (!panel || !link) return;
 const href=approvedSignupUrl(signupUrl);
 panel.hidden=!(ready&&href);
 if (panel.hidden) {link.removeAttribute('href');return;}
 const copy=newsletterCopy(language);
 for (const [id,key] of [['wish-newsletter-title','title'],['wish-newsletter-body','body'],['wish-newsletter-link','cta'],['wish-newsletter-privacy','privacy']]) {
  const el=root.getElementById(id);if(el) el.textContent=copy[key];
 }
 link.href=href;
}
