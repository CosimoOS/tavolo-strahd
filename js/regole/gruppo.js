/* Il gruppo di una campagna: le persone che giocano, i personaggi, di chi sono e chi adesso non gioca.
   Funzioni pure, provate da test/gruppo.test.js. È un dato che si cambia dall'app (sta in campagna/gruppo):
   { nome: "La maledizione di Strahd", inizio: "2026-03-14", master: "dm",
     giocatori: [{ id: "rex" }],                                    id = il nome d'accesso, quello con cui si entra
     nomi: { dm: "Ada", rex: "Ugo" },                               come si chiama la PERSONA che entra (lo scrive lei)
     personaggi: { rex: { di: "rex" },                              una scheda scritta nel codice: solo di chi è
                   ireena: { di: "rex", congedo: { motivo: "rapita", dal: 1766… } },   adesso non gioca
                   lia: { di: "rex", P: { …la scheda… } } },        una scheda nata nell'app: c'è tutta
                   (accanto, ritratto: un'immagine piccola scritta come testo, per chi ne ha una: js/regole/ritratti.js)
     chiusa: true }                                                 la campagna è finita
   di: "" = di nessun giocatore (la apre solo il master).
   Persona e personaggio sono due cose diverse: una persona può avere più personaggi, e un personaggio può passare a un'altra.
   Ogni funzione che cambia qualcosa restituisce un gruppo nuovo; se non c'è niente da cambiare, lo stesso di prima. */
import { CANCELLA } from "./campi.js";
import { valido } from "./ritratti.js";

const copia = o => JSON.parse(JSON.stringify(o));
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const chiave = (t, max = 24) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");
const pulito = (t, max) => String(t || "").replace(/\s+/g, " ").trim().slice(0, max).trim();
/** "Ireena", "Ireena e Rex", "Ireena, Rex e Petrus". */
export const elencoNomi = v => v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} e ${v.at(-1)}`;

/** Il nome con cui un giocatore entra: lettere minuscole, numeri e trattini. */
export const pulisciAccesso = t => chiave(t);
/** Un giorno scritto "AAAA-MM-GG", se esiste davvero; altrimenti "". */
export function pulisciData(t) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "").trim()); if (!m) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? m[0] : "";
}

/** Il nome con cui lo storico tiene le copie del gruppo (come "dm-bestiario" per il bestiario). */
export const STORICO_GRUPPO = "campagna-gruppo";
/* nomi che lo storico usa per sé: un personaggio che si chiamasse così passerebbe per il padrone di quelle copie */
const RISERVATI = ["dm-bestiario", STORICO_GRUPPO];

/** Il nome-chiave di un personaggio nuovo, dal suo nome; se c'è già (o è riservato), con un numero in coda. */
export function nuovoId(nome, presi) {
  const base = chiave(nome) || "personaggio", occupati = [...presi, ...RISERVATI];
  if (!occupati.includes(base)) return base;
  let n = 2; while (occupati.includes(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/** Il gruppo salvato, completato con quello di partenza: le schede scritte nel codice ci sono sempre. */
export function normalizzaGruppo(doc, base) {
  if (!doc || typeof doc !== "object") return copia(base);
  const master = pulisciAccesso(doc.master) || base.master;
  const giocatori = Array.isArray(doc.giocatori) ? doc.giocatori.filter(g => g && pulisciAccesso(g.id)).map(g => ({ id: pulisciAccesso(g.id) })) : copia(base.giocatori);
  const nomi = {}, scritti = (doc.nomi && typeof doc.nomi === "object") ? doc.nomi : {};
  [master, ...giocatori.map(x => x.id)].forEach(a => { const n = pulito(scritti[a], 30); if (n) nomi[a] = n; });
  const salvati = (doc.personaggi && typeof doc.personaggi === "object") ? doc.personaggi : {}, personaggi = {};
  const voce = (v, P) => ({ di: typeof v.di === "string" ? v.di : "", ...(P ? { P: copia(P) } : {}),
    ...(v.congedo && typeof v.congedo === "object" ? { congedo: { motivo: pulito(v.congedo.motivo, 40), dal: +v.congedo.dal || 0 } } : {}), ...(valido(v.ritratto) ? { ritratto: v.ritratto } : {}) });
  Object.keys(base.personaggi).forEach(id => { personaggi[id] = salvati[id] ? voce(salvati[id]) : copia(base.personaggi[id]); });
  Object.keys(salvati).forEach(id => { const v = salvati[id]; if (!personaggi[id] && v && v.P && typeof v.P === "object") personaggi[id] = voce(v, v.P); });
  const inizio = pulisciData(doc.inizio);
  return { nome: pulito(doc.nome, 60) || base.nome, ...(inizio ? { inizio } : {}), master, giocatori, nomi, personaggi, ...(doc.chiusa === true ? { chiusa: true } : {}) };
}

export const eMaster = (g, accesso) => !!accesso && accesso === g.master;
/** Tutti i nomi con cui si entra: il master e poi i giocatori. */
export const accessi = g => [g.master, ...g.giocatori.map(x => x.id)];
/** Il motivo scritto sulla copia che si salva prima di una modifica al gruppo: dice che cosa stava per cambiare. */
export const motivoCopia = fatto => fatto ? `prima di «${fatto}»` : "prima di una modifica al gruppo";
/** Il gruppo come va nell'archivio: accanto ci va l'elenco dei nomi d'accesso, che le regole del database
    leggono per sapere chi fa parte del gruppo (firestore.rules: entrato()). */
export const perArchivio = g => copia({ ...g, accessi: accessi(g) });

/** Che cosa è cambiato, come campi da aggiornare: si salva solo quello, non tutto il documento.
    tocca = il personaggio toccato: le regole del database lo leggono per controllare che sia di chi scrive. */
export function differenza(prima, dopo) {
  const a = perArchivio(prima), b = perArchivio(dopo), out = {}, chiavi = (x, y) => [...new Set([...Object.keys(x || {}), ...Object.keys(y || {})])];
  chiavi(a, b).filter(k => k !== "personaggi" && k !== "nomi").forEach(k => { if (!uguali(a[k], b[k])) out[k] = k in b ? b[k] : CANCELLA; });
  chiavi(a.nomi, b.nomi).forEach(k => { if (a.nomi[k] !== b.nomi[k]) out[`nomi.${k}`] = b.nomi[k] || CANCELLA; });
  chiavi(a.personaggi, b.personaggi).forEach(k => {
    if (uguali(a.personaggi[k], b.personaggi[k])) return;
    out[`personaggi.${k}`] = b.personaggi[k] || CANCELLA; out.tocca = k;
  });
  return out;
}

/* ---------- chi vede che cosa ---------- */
const suo = (g, accesso, id) => eMaster(g, accesso) || (!!accesso && g.personaggi[id].di === accesso);
/** Le schede in gioco che un accesso vede: il master tutte, un giocatore le sue. */
export const schedeDi = (g, accesso) => Object.keys(g.personaggi).filter(id => !g.personaggi[id].congedo && suo(g, accesso, id));
/** I personaggi congedati (adesso non giocano) che un accesso può richiamare. */
export const congedati = (g, accesso) => Object.keys(g.personaggi).filter(id => g.personaggi[id].congedo && suo(g, accesso, id));
/** Può cambiare questo personaggio (congedarlo, richiamarlo, correggerlo)? Le stesse regole le controlla il database. */
export const puoCambiare = (g, accesso, id) => !!g.personaggi[id] && suo(g, accesso, id);

/* ---------- le persone ---------- */
/** Il nome della persona che entra con questo accesso; "" se non l'ha ancora scritto. */
export const persona = (g, accesso) => g.nomi[accesso] || "";
/** Come chiamare chi entra: il suo nome, o in mancanza «Chi gioca Petrus». nomePg(id) = il nome di un personaggio. */
export function chiama(g, accesso, nomePg) {
  const n = persona(g, accesso); if (n) return n;
  if (eMaster(g, accesso)) return "Master";
  const pg = Object.keys(g.personaggi).filter(id => g.personaggi[id].di === accesso).map(nomePg).filter(Boolean);
  return pg.length ? `Chi gioca ${elencoNomi(pg)}` : accesso;
}
/** Tutti quelli della campagna, il master per primo: [{ id, nome, scritto: ha già detto come si chiama, master, gioca: [nomi], entrate: [{ t, da }] }].
    registro: gli ultimi accessi [{ id, lista }]; finché non arrivano entrate è null. */
export function persone(g, nomePg, registro = null) {
  const lista = new Map((registro || []).map(a => [a.id, a.lista || []]));
  return accessi(g).map(id => ({ id, nome: chiama(g, id, nomePg), scritto: !!persona(g, id), master: eMaster(g, id),
    gioca: eMaster(g, id) ? [] : schedeDi(g, id).map(nomePg).filter(Boolean), entrate: registro && (lista.get(id) || []) }));
}
/** Scrive (o toglie) il nome di una persona del gruppo. */
export function conPersona(g, accesso, nome) {
  const n = pulito(nome, 30);
  if (!accessi(g).includes(accesso) || n === persona(g, accesso)) return g;
  const { [accesso]: via, ...altri } = g.nomi;
  return { ...g, nomi: n ? { ...altri, [accesso]: n } : altri };
}

/* ---------- cambiare il gruppo ---------- */
const giocatoreValido = (g, id) => g.giocatori.some(x => x.id === id) ? id : "";
export function conNome(g, nome) { const n = pulito(nome, 60); return n && n !== g.nome ? { ...g, nome: n } : g; }
/** Il giorno in cui è iniziata la campagna ("" per toglierlo). */
export function conInizio(g, data) {
  const d = pulisciData(data); if ((data && !d) || d === (g.inizio || "")) return g;
  const { inizio, ...resto } = g;
  return d ? { ...resto, inizio: d } : resto;
}
/** La campagna è finita (sparisce dall'ingresso), o ricomincia. */
export function conChiusa(g, si) {
  if (!!si === !!g.chiusa) return g;
  const { chiusa, ...resto } = g;
  return si ? { ...resto, chiusa: true } : resto;
}
/** Aggiunge un giocatore; se quell'accesso c'è già, gli cambia il nome. */
export function conGiocatore(g, { id, nome }) {
  const k = pulisciAccesso(id);
  if (!k || k === g.master) return g;
  const con = g.giocatori.some(x => x.id === k) ? g : { ...g, giocatori: [...g.giocatori, { id: k }] };
  return nome == null ? con : conPersona(con, k, nome);
}
/** Toglie un giocatore: le sue schede restano, senza giocatore. */
export function senzaGiocatore(g, id) {
  if (!g.giocatori.some(x => x.id === id)) return g;
  const personaggi = Object.fromEntries(Object.entries(g.personaggi).map(([k, v]) => [k, v.di === id ? { ...v, di: "" } : v]));
  const { [id]: via, ...nomi } = g.nomi;
  return { ...g, giocatori: g.giocatori.filter(x => x.id !== id), nomi, personaggi };
}
const conVoce = (g, id, v) => ({ ...g, personaggi: { ...g.personaggi, [id]: v } });
/** Il ritratto di un personaggio, da un'immagine piccola scritta come testo; "" lo toglie, e torna lo stemma. */
export function conRitratto(g, id, t) {
  const v = g.personaggi[id]; if (!v || (t && !valido(t)) || (v.ritratto || "") === (t || "")) return g;
  const { ritratto, ...resto } = v;
  return conVoce(g, id, t ? { ...resto, ritratto: t } : resto);
}
/** Dà una scheda a un giocatore ("" o un giocatore che non c'è = a nessuno). */
export function assegna(g, scheda, accesso) {
  const v = g.personaggi[scheda]; if (!v) return g;
  return conVoce(g, scheda, { ...v, di: giocatoreValido(g, accesso) });
}
/** Aggiunge (o sostituisce) un personaggio nato nell'app, con tutta la sua scheda. */
export const conPersonaggio = (g, id, P, di = "") => conVoce(g, id, { di: giocatoreValido(g, di), P: copia(P) });
/** Congeda un personaggio: adesso non gioca (rapito, morto, in viaggio). La sua scheda resta salvata com'è. */
export function congeda(g, id, { motivo = "", dal = 0 } = {}) {
  const v = g.personaggi[id]; if (!v) return g;
  return conVoce(g, id, { ...v, congedo: { motivo: pulito(motivo, 40), dal } });
}
/** È morto per davvero? Il perché del congedo lo dice: resta nella memoria del gruppo, a parte da chi è solo via. */
export const caduto = (g, id) => /^mort[oa]\b/i.test(((g.personaggi[id] || {}).congedo || {}).motivo || "");
/** I congedati, divisi: { via, caduti }. */
export const divisi = (g, ids) => ({ via: ids.filter(id => !caduto(g, id)), caduti: ids.filter(id => caduto(g, id)) });
/** Lo rimette in gioco, com'era. */
export function richiama(g, id) {
  const v = g.personaggi[id]; if (!v || !v.congedo) return g;
  const { congedo, ...resto } = v;
  return conVoce(g, id, resto);
}
/** Cancella un personaggio nato nell'app. Quelli scritti nel codice non si cancellano: si congedano. */
export function senzaPersonaggio(g, id) {
  if (!g.personaggi[id] || !g.personaggi[id].P) return g;
  const { [id]: via, ...resto } = g.personaggi;
  return { ...g, personaggi: resto };
}
