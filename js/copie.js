/* Copie di sicurezza: perché non si perda niente.

   1. Storico automatico (storico/<scheda>/versioni/<ora>): ogni scheda si copia da sola al massimo ogni mezz'ora
      mentre la si usa, e sempre prima di salire di livello, a fine scontro e prima di un ripristino.
      Le regole di Firestore permettono solo di aggiungere copie: nessuno le può modificare o cancellare,
      nemmeno con il PIN giusto. Il master può rimettere una versione vecchia.
      Un ripristino parte solo se la copia di adesso è riuscita.
   2. Copia su file: il master scarica un file con tutto (schede, bestiario, regole) e lo può ripristinare.
   3. Ultimi accessi (accessi/<profilo>): ogni telefono lascia scritto quando è entrato; il master li vede. */
import { PERSONAGGI, PROFILI } from "./personaggi/index.js";
import { STORICO_GRUPPO } from "./regole/gruppo.js";
import { CAMPAGNA_BASE } from "./regole/campagne.js";
import { senzaRitratti, tieniRitratti } from "./regole/ritratti.js";
import { uguali } from "./regole/campi.js";

const OGNI = 30 * 60 * 1000;
const STORICO = id => `storico/${id}/versioni`;
let arch = null, chi = "";
const qui = () => (arch && arch.campagna) || CAMPAGNA_BASE;   // la campagna aperta

export function avviaCopie({ archivio, profilo }) { arch = archivio; chi = profilo.id; }

/* le copie del gruppo sono tante (una a ogni modifica) e i ritratti pesano: non ci vanno, e rimettendo una copia restano quelli di adesso */
const GRUPPO = "campagna/gruppo";
const daTenere = (id, dati, motivo, t) => ({ t, motivo, da: chi, dati: JSON.parse(JSON.stringify(id === STORICO_GRUPPO ? senzaRitratti(dati) : dati)) });
/** Una copia nello storico. forza: subito; altrimenti solo se l'ultima di questo telefono ha più di mezz'ora. */
export async function versione(id, dati, motivo = "uso", forza = false) {
  if (!arch || !dati) return;
  const k = `dnd-versione:${qui() === CAMPAGNA_BASE ? "" : qui() + ":"}${id}`;
  let ultima = 0;
  try { ultima = +localStorage.getItem(k) || 0; } catch (_) {}
  if (!forza && Date.now() - ultima < OGNI) return;
  const t = Date.now();
  try {
    await arch.scrivi(`${STORICO(id)}/${t}`, daTenere(id, dati, motivo, t));
    try { localStorage.setItem(k, String(t)); } catch (_) {}
  } catch (_) { /* senza rete riprova alla prossima occasione */ }
}

/** Le copie di una scheda (o del bestiario: "dm-bestiario", o del gruppo: "campagna-gruppo"), dalla più recente. */
export async function versioni(id) {
  const l = await arch.leggiRaccolta(STORICO(id));
  return l.map(x => x.dati).filter(v => v && v.t).sort((a, b) => b.t - a.t);
}
const percorsoDi = id => id === "dm-bestiario" ? "dm/bestiario" : id === STORICO_GRUPPO ? GRUPPO : `personaggi/${id}`;
/* di quali documenti si tengono le versioni: il nome nello storico, o null */
const storicoDi = p => p.startsWith("personaggi/") ? p.slice(11) : p === "dm/bestiario" ? "dm-bestiario" : p === GRUPPO ? STORICO_GRUPPO : null;
/* Il ripristino, tutto o niente: la copia di adesso e i documenti che tornano si scrivono in un colpo solo, quindi se la copia non riesce (o manca la
   rete) non cambia niente, ed è un errore. vista: com'erano i documenti quando si è scelto. Falso se intanto uno è cambiato: non si è scritto. */
async function sostituisci(ps, nuovi, vista, motivo) {
  const t = Date.now(), con = ps.filter((p, i) => storicoDi(p) && vista[i]), copie = con.map(p => `${STORICO(storicoDi(p))}/${t}`);
  return arch.transazione([...copie, ...ps], lette => {
    const ora = lette.slice(copie.length); if (!ora.every((d, i) => uguali(d, vista[i]))) return null;
    return [...con.map(p => ({ dati: daTenere(storicoDi(p), ora[ps.indexOf(p)], motivo, t) })), ...ps.map((p, i) => ({ dati: p === GRUPPO ? tieniRitratti(nuovi[i], ora[i]) : nuovi[i] }))];
  });
}
/** Com'è adesso una cosa che ha delle versioni: la si fa vedere prima di rimetterne una, e poi si passa a rimetti. */
export const adesso = id => arch.leggi(percorsoDi(id));
/** Rimette una versione: prima copia lo stato di adesso, così anche il ripristino si può annullare. Errore se la copia non riesce, falso se intanto è cambiata. */
export const rimetti = (id, v, vista) => sostituisci([percorsoDi(id)], [v.dati], [vista], "prima del ripristino");

/* ---------- copia su file ---------- */
const SCHEDE = () => Object.keys(PERSONAGGI);
/* campagna/gruppo: chi gioca e i personaggi nati nell'app (la loro scheda di partenza sta lì) */
const DA_COPIARE = () => [...SCHEDE().map(k => `personaggi/${k}`), "dm/bestiario", "dm/ritratti", "dm/png", "dm/oggetti", "campagna/oggetti", "campagna/impostazioni", GRUPPO, "dm/campo", "scontro/attuale"];
/* nel ripristino lo scontro non si rimette: tornerebbe uno scontro vecchio */
const DA_RIPRISTINARE = p => !["dm/campo", "scontro/attuale"].includes(p);

/** Scarica sul telefono o sul computer un file con tutti i dati. */
export async function scaricaCopia() {
  const documenti = {};
  for (const p of DA_COPIARE()) { const d = await arch.leggi(p); if (d) documenti[p] = d; }
  const ora = new Date(), due = n => String(n).padStart(2, "0");
  const nome = `tavolo-copia-${ora.getFullYear()}-${due(ora.getMonth() + 1)}-${due(ora.getDate())}-${due(ora.getHours())}${due(ora.getMinutes())}.json`;
  const testo = JSON.stringify({ app: "tavolo", versione: 1, campagna: qui(), creata: ora.toISOString(), documenti }, null, 1);
  const url = URL.createObjectURL(new Blob([testo], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = nome; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
  return { nome, quanti: Object.keys(documenti).length };
}
/** Legge un file di copia: restituisce { creata, percorsi } oppure lancia un errore con un messaggio chiaro. */
export async function leggiCopia(file) {
  let c;
  try { c = JSON.parse(await file.text()); } catch (_) { throw new Error("Questo file non è una copia del tavolo"); }
  if (!c || c.app !== "tavolo" || !c.documenti) throw new Error("Questo file non è una copia del tavolo");
  if ((c.campagna || CAMPAGNA_BASE) !== qui()) throw new Error("Questa copia è di un'altra campagna: aprila, poi ripristina da lì");
  return { creata: c.creata, documenti: c.documenti, percorsi: Object.keys(c.documenti).filter(DA_RIPRISTINARE) };
}
/** Ripristina una copia letta da file: copia nello storico ogni scheda com'è adesso e le rimette, tutte o nessuna. Dice quanti documenti sono tornati, 0 se intanto
    qualcosa è cambiato. */
export async function ripristinaCopia(copia) {
  /* shortcut: una scrittura sola arriva a 10 mega; se un giorno un gruppo intero con le sue copie pesasse di più, qui servirebbero due passi */
  const ps = copia.percorsi, vista = await Promise.all(ps.map(p => arch.leggi(p)));
  return await sostituisci(ps, ps.map(p => copia.documenti[p]), vista, "prima del ripristino da file") ? ps.length : 0;
}

/* ---------- ultimi accessi ---------- */
function dispositivo() {
  const u = navigator.userAgent || "";
  const cosa = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : "altro";
  const browser = /CriOS|Chrome/.test(u) ? "Chrome" : /FxiOS|Firefox/.test(u) ? "Firefox" : /Safari/.test(u) ? "Safari" : "browser";
  const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone ? " · app" : "";
  return `${cosa} · ${browser}${app}`;
}
/** All'ingresso: chi è entrato, quando e da cosa (gli ultimi 8). */
export async function registraAccesso(profiloId) {
  if (!arch) return;
  try {
    const prima = (await arch.leggi(`accessi/${profiloId}`)) || {};
    const lista = [{ t: Date.now(), da: dispositivo() }, ...(prima.lista || [])].slice(0, 8);
    await arch.scrivi(`accessi/${profiloId}`, { lista });
  } catch (_) {}
}
/** Per il master: gli accessi di ogni profilo. */
export async function elencoAccessi() {
  const out = [];
  for (const p of PROFILI) {
    let d = null;
    try { d = await arch.leggi(`accessi/${p.id}`); } catch (_) {}
    out.push({ id: p.id, nome: p.nome, lista: (d && d.lista) || [] });
  }
  return out;
}
