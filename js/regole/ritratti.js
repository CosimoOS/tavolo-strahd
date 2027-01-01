/* I ritratti: immagini piccole, scritte come testo («data:image/jpeg;base64,…»). Quello di un personaggio sta accanto a di chi è, in campagna/gruppo: lo vede
   tutto il gruppo, e nessun altro. Quelli delle creature stanno in dm/ritratti, che legge solo il master.
   Qui: quali si accettano, che cosa ne fanno le copie di sicurezza, la parola dello stemma, il conto del ritaglio. Funzioni pure, provate da test/ritratti.test.js. */

/** Quanto può essere lungo un ritratto: il gruppo li tiene tutti in un documento solo, e un documento dell'archivio arriva a un mega. */
export const PESO = 120000;
const FORMA = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]{40,}={0,2}$/;
/* I ritratti pronti: immagini nostre, uguali per tutti, una o più per classe (img/classi). Nell'archivio va solo il nome: «pronto:guerriero», «pronto:guerriero-2». */
export const daPronto = nome => `pronto:${nome}`;
/** Il nome di un ritratto pronto, "" se non lo è. */
export const pronto = t => (/^pronto:([a-z]{2,20}(?:-[2-9])?)$/.exec(typeof t === "string" ? t : "") || [])[1] || "";
export const nomePronto = k => `${k[0].toUpperCase()}${k.slice(1)}`.replace("-", " ");
/** I pronti da far scegliere a chi ha quelle classi («Ranger 5 · Druido 1»): prima i suoi, nell'ordine delle sue classi. */
export function prontiPer(classi, ci) {
  const sue = String(classi || "").toLowerCase().match(/[a-z]{2,}/g) || [], posto = k => { const i = sue.indexOf(k.replace(/-.*/, "")); return i < 0 ? sue.length : i; };
  return [...ci].sort((a, b) => posto(a) - posto(b));
}
/** Un'immagine che si può mostrare: il testo arriva dall'archivio, e finisce dentro la pagina. */
export const valido = t => typeof t === "string" && (!!pronto(t) || t.length <= PESO && FORMA.test(t));

/** Il gruppo per una copia di sicurezza: senza ritratti, che pesano più di tutto il resto e cambiano di rado. */
export function senzaRitratti(g) {
  if (!g || !g.personaggi) return g;
  return { ...g, personaggi: Object.fromEntries(Object.entries(g.personaggi).map(([id, v]) => { const { ritratto, ...resto } = v || {}; return [id, resto]; })) };
}
/** Una copia vecchia del gruppo che torna: chi non ha un ritratto suo tiene quello di adesso. */
export function tieniRitratti(g, adesso) {
  if (!g || !g.personaggi || !adesso || !adesso.personaggi) return g;
  return { ...g, personaggi: Object.fromEntries(Object.entries(g.personaggi).map(([id, v]) => {
    const suo = (adesso.personaggi[id] || {}).ritratto; return [id, suo && !v.ritratto ? { ...v, ritratto: suo } : v];
  })) };
}

/* ---- la parola di uno stemma: «pesce@rombosogliola» = lo stemma pesce di chi ha un ritratto. Dopo la chiocciola c'è di chi è ---- */
export const soloStemma = parola => String(parola ?? "").replace(/@.*$/, "");
export const chiE = parola => (/@(.+)$/.exec(String(parola ?? "")) || [])[1] || "";

/* ---- il ritaglio: un quadrato dentro l'immagine, che si sposta e si ingrandisce.
   { w, h: quanto è grande l'immagine; x, y: dove sta il centro del quadrato, da 0 a 1; z: quanto è ingrandita } ---- */
export const INGRANDIMENTO = 4;
const tra = (v, a, b) => Math.min(b, Math.max(a, v));
const lato = q => Math.min(q.w, q.h) / q.z;
/** Rimette il quadrato dentro l'immagine. */
export function quadro({ w, h, x, y, z }) {
  const q = { w, h, z: tra(z, 1, INGRANDIMENTO) }, l = lato(q) / 2;
  return { ...q, x: tra(x, l / w, 1 - l / w), y: tra(y, l / h, 1 - l / h) };
}
/** Da dove si parte: il quadrato più grande; in un'immagine alta un po' in su, dove di solito c'è il viso. */
export const inizio = (w, h) => quadro({ w, h, x: .5, y: h > w ? .38 : .5, z: 1 });
/** Di quanto si è spostato il dito, in parti del lato della cornice: l'immagine lo segue. */
export const trascina = (q, dx, dy) => quadro({ ...q, x: q.x - dx * lato(q) / q.w, y: q.y - dy * lato(q) / q.h });
/** Ingrandisce tenendo fermo un punto della cornice (di solito il centro; con due dita o con la rotella, quello che c'è sotto). */
export function zoom(q, z, { x = .5, y = .5 } = {}) {
  const dopo = { ...q, z: tra(z, 1, INGRANDIMENTO) }, d = lato(q) - lato(dopo);
  return quadro({ ...dopo, x: q.x + (x - .5) * d / q.w, y: q.y + (y - .5) * d / q.h });
}
const angolo = q => ({ x: q.x * q.w - lato(q) / 2, y: q.y * q.h - lato(q) / 2 });
/** Il pezzo d'immagine da tenere, in punti. */
export const pezzo = q => { const a = angolo(q); return { sx: Math.max(0, Math.round(a.x)), sy: Math.max(0, Math.round(a.y)), lato: Math.round(lato(q)) }; };
/** Dove sta l'immagine rispetto alla cornice mentre la si sistema, in parti del lato della cornice. */
export const posa = q => { const a = angolo(q), l = lato(q); return { largo: q.w / l, alto: q.h / l, sinistra: 0 - a.x / l, sopra: 0 - a.y / l }; };
