/**
 * Scorrimento rapido verso una sezione della pagina.
 * Sostituisce lo "smooth scroll" nativo, che sulle distanze lunghe
 * impiega anche 2 secondi: qui la durata resta tra ~0,25 e 0,5 s.
 */

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/** Eventi con cui l'utente "riprende il controllo" e interrompe l'animazione */
const INTERRUPTS = ['wheel', 'touchstart', 'mousedown', 'keydown'] as const;

let stopCurrent = () => {};

/** Scorre fino all'elemento con l'id dato. Restituisce false se non esiste. */
export function scrollToId(id: string, { updateHash = true } = {}): boolean {
  const el = document.getElementById(id);
  if (!el) return false;

  // Mostra subito il contenuto della destinazione, senza attendere l'animazione
  if (el.classList.contains('reveal')) el.classList.add('is-visible');
  el.querySelectorAll('.reveal').forEach((r) => r.classList.add('is-visible'));

  const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const target = Math.min(max, Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset));
  const start = window.scrollY;
  const distance = target - start;

  if (updateHash && location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);

  stopCurrent();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Animazioni ridotte o scheda non visibile (requestAnimationFrame rallentato): salto diretto
  if (reduced || document.hidden || Math.abs(distance) < 2) {
    window.scrollTo({ top: target, behavior: 'instant' });
    return true;
  }

  const duration = Math.min(500, Math.max(250, 200 + Math.abs(distance) / 15));
  const t0 = performance.now();
  let frame = 0;
  let listening = false;

  const cleanup = () => {
    if (listening) INTERRUPTS.forEach((ev) => window.removeEventListener(ev, stop));
    listening = false;
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    cleanup();
  };
  stopCurrent = stop;

  // Registrati al tick successivo: così il clic/tasto che ha avviato lo
  // scorrimento non lo interrompe subito mentre sta ancora propagandosi
  setTimeout(() => {
    if (stopCurrent !== stop) return;
    INTERRUPTS.forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
    listening = true;
  }, 0);

  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    window.scrollTo({ top: start + distance * easeOutCubic(p), behavior: 'instant' });
    if (p < 1) frame = requestAnimationFrame(step);
    else cleanup();
  };
  frame = requestAnimationFrame(step);
  return true;
}

/**
 * Se il link punta a una sezione di questa stessa pagina, scorre lì
 * e restituisce true; altrimenti false (va seguito normalmente).
 */
export function scrollToHref(href: string): boolean {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return false;
  return scrollToId(decodeURIComponent(url.hash.slice(1)));
}
