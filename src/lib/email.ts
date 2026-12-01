/**
 * Protezione dell'email dai bot che raccolgono indirizzi.
 *
 * Nell'HTML pubblicato l'indirizzo non compare mai "in chiaro": c'è solo
 * una versione codificata (base64 dell'indirizzo al contrario) che uno
 * script ricompone nel browser di chi visita davvero il sito.
 * Senza JavaScript viene mostrato "nome [at] dominio".
 */

export interface EmailParts {
  user: string;
  domain: string;
}

const address = ({ user, domain }: EmailParts) => `${user}@${domain}`;

/** Versione codificata da mettere nell'attributo data-email */
export const encodeEmail = (e: EmailParts) => btoa(address(e).split('').reverse().join(''));

/** Testo mostrato prima che lo script ricomponga l'indirizzo */
export const maskEmail = ({ user, domain }: EmailParts) => `${user} [at] ${domain}`;

/** Lato browser: decodifica gli elementi [data-email] (vedi Layout.astro) */
export function revealEmails(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-email]').forEach((el) => {
    const addr = atob(el.dataset.email!).split('').reverse().join('');
    if (el instanceof HTMLAnchorElement) el.href = `mailto:${addr}`;
    if (el.getAttribute('role') === 'option') el.dataset.value = addr;
    const texts = el.matches('[data-email-text]') ? [el] : [];
    texts.push(...el.querySelectorAll<HTMLElement>('[data-email-text]'));
    texts.forEach((t) => (t.textContent = addr));
  });
}
