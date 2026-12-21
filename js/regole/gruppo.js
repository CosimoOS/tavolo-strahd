/* Il gruppo: chi gioca, quali personaggi ci sono e di chi sono. Funzioni pure, provate da test/gruppo.test.js.
   È un dato che il master cambia dall'app (sta in campagna/gruppo), non più un elenco scritto nel codice:
   { nome: "La maledizione di Strahd", master: "dm",
     giocatori: [{ id: "rex", nome: "Rex" }],                       id = il nome con cui quel giocatore entra
     personaggi: { rex: { di: "rex" },                               una scheda scritta nel codice: solo di chi è
                   lia: { di: "rex", P: { …la scheda… } } } }        una scheda nata nell'app: c'è tutta
   di: "" = di nessun giocatore (la apre solo il master). archiviato: true = messa via, non si vede più.
   Ogni funzione che cambia qualcosa restituisce un gruppo nuovo; se non c'è niente da cambiare, lo stesso di prima. */

const copia = o => JSON.parse(JSON.stringify(o));
const chiave = (t, max = 24) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");

/** Il nome con cui un giocatore entra: lettere minuscole, numeri e trattini. */
export const pulisciAccesso = t => chiave(t);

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
  const giocatori = Array.isArray(doc.giocatori)
    ? doc.giocatori.filter(g => g && pulisciAccesso(g.id)).map(g => ({ id: pulisciAccesso(g.id), nome: String(g.nome || "").trim() || pulisciAccesso(g.id) }))
    : copia(base.giocatori);
  const salvati = (doc.personaggi && typeof doc.personaggi === "object") ? doc.personaggi : {}, personaggi = {};
  const voce = (v, P) => ({ di: typeof v.di === "string" ? v.di : "", ...(P ? { P: copia(P) } : {}), ...(v.archiviato ? { archiviato: true } : {}) });
  Object.keys(base.personaggi).forEach(id => { personaggi[id] = salvati[id] ? voce(salvati[id]) : copia(base.personaggi[id]); });
  Object.keys(salvati).forEach(id => { const v = salvati[id]; if (!personaggi[id] && v && v.P && typeof v.P === "object") personaggi[id] = voce(v, v.P); });
  return { nome: String(doc.nome || "").trim() || base.nome, master: pulisciAccesso(doc.master) || base.master, giocatori, personaggi };
}

export const eMaster = (g, accesso) => !!accesso && accesso === g.master;
/** Tutti i nomi con cui si entra: il master e poi i giocatori. */
export const accessi = g => [g.master, ...g.giocatori.map(x => x.id)];
/** Il gruppo come va nell'archivio: accanto ci va l'elenco dei nomi d'accesso, che le regole del database
    leggono per sapere chi fa parte del gruppo (firestore.rules: entrato()). */
/** Il motivo scritto sulla copia che si salva prima di una modifica al gruppo: dice che cosa stava per cambiare. */
export const motivoCopia = fatto => fatto ? `prima di «${fatto}»` : "prima di una modifica al gruppo";
export const perArchivio = g => copia({ ...g, accessi: accessi(g) });
const visibili = g => Object.keys(g.personaggi).filter(id => !g.personaggi[id].archiviato);
/** Le schede che un accesso vede: il master tutte, un giocatore le sue. Quelle archiviate mai. */
export const schedeDi = (g, accesso) => eMaster(g, accesso) ? visibili(g) : visibili(g).filter(id => accesso && g.personaggi[id].di === accesso);

/** Le tessere della schermata d'ingresso. info(id) → { nome, stemma, sotto, png } di una scheda.
    Una tessera per personaggio; un compagno (png) non ha la sua: compare sotto il personaggio del suo giocatore. */
export function tessere(g, info) {
  const out = [];
  g.giocatori.forEach(gioc => {
    const schede = schedeDi(g, gioc.id).map(id => ({ id, ...(info(id) || {}) })).filter(s => s.nome);
    const veri = schede.filter(s => !s.png), compagni = schede.filter(s => s.png);
    (veri.length ? veri : compagni).forEach((s, i) => out.push({
      scheda: s.id, accesso: gioc.id, nome: s.nome, stemma: s.stemma,
      sotto: veri.length && i === 0 && compagni.length ? `con ${compagni.map(c => c.nome).join(" e ")}` : s.sotto || "",
    }));
  });
  out.push({ scheda: null, accesso: g.master, nome: "Master", sotto: "Dungeon Master", stemma: "dm" });
  return out;
}
/** Ciò che si può leggere prima di entrare: il nome della campagna e le tessere. Niente schede. */
export const elencoPubblico = (g, info) => ({ nome: g.nome, master: g.master, tessere: tessere(g, info) });
/** Dove il telefono ricorda l'ultimo elenco d'ingresso visto. La modalità di prova (?prova) ha il suo posto:
    i personaggi inventati per provare non devono comparire tra le tessere dell'ingresso vero. */
export const chiaveRicordo = modalita => modalita === "locale" ? "tavolo-ingresso-prova" : "tavolo-ingresso";

/* ---------- cambiare il gruppo ---------- */
const giocatoreValido = (g, id) => g.giocatori.some(x => x.id === id) ? id : "";

export function conNome(g, nome) { const n = String(nome || "").trim().slice(0, 60); return n && n !== g.nome ? { ...g, nome: n } : g; }

/** Aggiunge un giocatore; se quell'accesso c'è già, gli cambia il nome. */
export function conGiocatore(g, { id, nome }) {
  const k = pulisciAccesso(id), n = String(nome || "").trim().slice(0, 30) || k;
  if (!k || k === g.master) return g;
  return g.giocatori.some(x => x.id === k)
    ? { ...g, giocatori: g.giocatori.map(x => x.id === k ? { id: k, nome: n } : x) }
    : { ...g, giocatori: [...g.giocatori, { id: k, nome: n }] };
}
/** Toglie un giocatore: le sue schede restano, senza giocatore. */
export function senzaGiocatore(g, id) {
  if (!g.giocatori.some(x => x.id === id)) return g;
  const personaggi = Object.fromEntries(Object.entries(g.personaggi).map(([k, v]) => [k, v.di === id ? { ...v, di: "" } : v]));
  return { ...g, giocatori: g.giocatori.filter(x => x.id !== id), personaggi };
}
const conVoce = (g, id, v) => ({ ...g, personaggi: { ...g.personaggi, [id]: v } });
/** Dà una scheda a un giocatore ("" o un giocatore che non c'è = a nessuno). */
export function assegna(g, scheda, accesso) {
  const v = g.personaggi[scheda]; if (!v) return g;
  return conVoce(g, scheda, { ...v, di: giocatoreValido(g, accesso) });
}
/** Aggiunge (o sostituisce) un personaggio nato nell'app, con tutta la sua scheda. */
export const conPersonaggio = (g, id, P, di = "") => conVoce(g, id, { di: giocatoreValido(g, di), P: copia(P) });
/* l'ultimo personaggio in gioco non si toglie: il master resterebbe senza Tavolo (e senza la pagina per rimetterlo) */
const ultimoInGioco = (g, id) => { const v = visibili(g); return v.length === 1 && v[0] === id; };
/** Mette via una scheda, o la rimette tra quelle in uso. */
export function archivia(g, id, si) {
  const v = g.personaggi[id]; if (!v || (si && ultimoInGioco(g, id))) return g;
  const { archiviato, ...resto } = v;
  return conVoce(g, id, si ? { ...resto, archiviato: true } : resto);
}
/** Cancella un personaggio nato nell'app. Quelli scritti nel codice non si cancellano: si archiviano. */
export function senzaPersonaggio(g, id) {
  if (!g.personaggi[id] || !g.personaggi[id].P || ultimoInGioco(g, id)) return g;
  const { [id]: via, ...resto } = g.personaggi;
  return { ...g, personaggi: resto };
}
