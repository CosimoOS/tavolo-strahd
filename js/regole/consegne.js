/* I file che un giocatore manda al master dall'app (creature o oggetti della campagna). Qui la parte senza schermo: leggere il file,
   contare che cosa c'è, ripulirlo, sapere dove sta. Chi manda vede solo i numeri, mai i nomi.

   Una consegna sta nello storico della scheda di chi la manda: storico/<scheda>/versioni/consegna-1, consegna-2… Le regole del database lì
   fanno già quello che serve: la scrive chi gioca quella scheda, la leggono solo lui e il master, nessuno la cambia dopo. Non ha il campo t,
   quindi non compare tra le versioni della scheda. Il master segna in dm/consegne { viste: { <scheda>: <numero> } } fin dove è arrivato.
   Provato da test/consegne.test.js. */

const MASSIMO = 900_000;   // un documento del database arriva a un milione di caratteri
export const VISTE = "dm/consegne";
export const percorso = (scheda, n) => `storico/${scheda}/versioni/consegna-${n}`;
export const prossima = (doc, scheda) => (+(((doc || {}).viste || {})[scheda]) || 0) + 1;

const slug = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "senza-nome";
/* i campi che la pagina scrive come numeri, con quello che vale se non lo sono */
const NUMERI = { ca: 10, pf: 1, ini: 0, colpire: 0, medio: 0, quanti: 1 };
const numero = (v, se) => Number.isFinite(+v) && v !== "" && v !== null ? +v : se;

/** Lo stesso contenuto senza niente che la pagina possa scambiare per un suo pezzo. */
export function ripulito(v, nome = "", dentro = "") {
  if (typeof v === "string") return nome === "id" ? slug(v) : nome in NUMERI || dentro === "car" ? numero(v, NUMERI[nome] ?? 10) : v.replace(/[<>]/g, "").replace(/"/g, "”");
  if (Array.isArray(v)) return v.map(x => ripulito(x, "", nome));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([k]) => !/[<>"&]/.test(k)).map(([k, x]) => [k, ripulito(x, k, nome)]));
  return v;
}

/** Il testo di un file: { tipo: "bestiario" | "oggetti", quanti, gruppi, dati }, oppure { errore }. */
export function leggiConsegna(testo) {
  let d; try { d = JSON.parse(testo); } catch (_) { d = null; }
  if (!d || typeof d !== "object") return { errore: "Questo file non si legge: ne serve uno di creature o di oggetti, che finisce in .json." };
  if (d.app === "tavolo") return { errore: "Questa è una copia di sicurezza: la può rimettere solo il master, dalla pagina Campagna." };
  let c = null;
  if (Array.isArray(d.creature)) {
    const creature = d.creature.filter(x => x && x.id && typeof x.nome === "string" && x.nome.trim()), gruppi = (Array.isArray(d.gruppi) ? d.gruppi : []).filter(g => g && g.id && Array.isArray(g.membri));
    if (creature.length) c = { tipo: "bestiario", quanti: creature.length, gruppi: gruppi.length, dati: ripulito({ versione: 1, creature, gruppi }) };
  } else if (d.oggetti && typeof d.oggetti === "object") {
    const oggetti = Object.values(d.oggetti).filter(o => o && typeof o.n === "string" && o.n.trim()).map(({ noto, ...o }) => o);   // li fa conoscere al gruppo solo il master
    if (oggetti.length) c = { tipo: "oggetti", quanti: oggetti.length, gruppi: 0, dati: ripulito({ oggetti }) };
  }
  if (!c) return { errore: "In questo file non ci sono né creature né oggetti." };
  if (new TextEncoder().encode(JSON.stringify(c.dati)).length > MASSIMO) return { errore: "Il file è troppo grande per mandarlo tutto insieme: dividilo in due." };
  return c;
}

const quante = (n, una, tante) => `${n} ${n === 1 ? una : tante}`;
/** «103 creature e 2 gruppi», «7 oggetti»: i numeri, senza nomi. */
export const detto = c => c.tipo === "oggetti" ? quante(c.quanti, "oggetto", "oggetti") : `${quante(c.quanti, "creatura", "creature")}${c.gruppi ? ` e ${quante(c.gruppi, "gruppo", "gruppi")}` : ""}`;
