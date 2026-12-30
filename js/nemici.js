/* Nemici e alleati del master: bestiario, scelta per lo scontro, scheda rapida di turno, PF.
   Gira solo sul profilo del master. I numeri veri stanno in dm/ (le regole di Firestore lo chiudono ai giocatori);
   nello scontro, che vedono tutti, finisce solo il nome per i giocatori e una parola sulle ferite.

     dm/bestiario → { creature:[...], gruppi:[...] }   i modelli, importati dal file privato o scritti a mano
     dm/campo     → { scontro, creature:[...], gruppi:[...] }   chi è in campo adesso, con i PF veri          */
import { azioneScritta, dettoMolti, inDuePezzi, segnaPfMolti, vociScritte, cercaCreature, soloItaliano, sezioneBestiario, daManuale, specieDi, SPECIE, caratteristiche, ordinaBestiario, ferite, danno, cura, schiera, togliDaOrdine, inserisciInOrdine, inserisciDopo, trasforma, scriviTratti, chiaro, fonteChiara, incantesimi } from "./regole/nemici.js";
import { finestra, lasciando } from "./passi.js";
import { reazioneLibera, segnoReazione } from "./regole/turno.js";
import { versione } from "./copie.js";
import { icona } from "./icone.js";
import { sg } from "./regole/base.js";
import { posti, tocca } from "./regole/losanghe.js";
import { conMouse, invito, suComputer } from "./schermo.js";
import { aggiungi, barra, cerca as campoCerca, fatti, FR, ico, interr, lista as elenco, passi, riga, scelta as selettore, testa, tinte } from "./disegno/pezzi.js";
import { campo, suCampo } from "./pagine/gruppo.js";
import { righeTesto } from "./regole/schermo.js";

const BEST = "dm/bestiario", CAMPO = "dm/campo", PNG = "dm/png";
/* dm/png → { <modello>: { pf, slotUsati } }: i compagni del master (alleati come Ezmerelda) e chi lancia incantesimi
   si portano dietro ferite e slot da uno scontro all'altro, finché il master non segna un riposo lungo. */
const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }

let arch = null, ridisegna = () => {}, toast = () => {}, annullabile = null, ascolti = [], lo = () => null, scriviScontro = async () => {};   // lo(): lo scontro di adesso
let bestPronto = false;   // vero quando il bestiario salvato è arrivato: prima non ci si aggiunge niente
let B = { creature: [], gruppi: [] }, C = { scontro: null, creature: [], gruppi: [] }, R = {};
let scelte = [], cerca = "";
let segnati = new Set();   // le creature spuntate: il numero scritto nel campo dei PF vale per loro
/* Le creature delle regole libere (js/mostri/srd.js): si caricano solo per il master, sono uguali per tutti e non si salvano nel database.
   LIBERE sono tutte; M quelle da mostrare: se la campagna ha la sua versione, vale la sua. */
let LIBERE = [], M = [];
const tutte = () => [...B.creature, ...M];
const perId = () => Object.fromEntries([...LIBERE, ...B.creature].map(c => [c.id, c]));
const aggiornaManuale = () => { M = daManuale(LIBERE, B.creature); };
async function caricaLibere() {
  if (LIBERE.length) return;
  try { LIBERE = (await import("./mostri/srd.js")).MOSTRI; aggiornaManuale(); ridisegna(); }
  catch (_) { /* senza rete e senza copia: il bestiario della campagna funziona lo stesso, e si riprova al prossimo ingresso */ }
}

export function avviaNemici({ archivio, aggiorna, avvisa, conAnnulla, scontro, scrivi }) {
  lo = scontro; scriviScontro = scrivi; segnati = new Set();
  arch = archivio; ridisegna = aggiorna; toast = avvisa; annullabile = conAnnulla; scelte = []; caricaLibere();
  bestPronto = false;
  ascolti = [
    arch.ascolta(BEST, (d, info) => {
      bestPronto = d !== null || !(info && info.daCache);
      B = { creature: [], gruppi: [], ...(d || {}) };
      /* solo i nomi italiani: le traduzioni inglesi tra parentesi dei manuali si tolgono, e il bestiario si risalva pulito */
      const puliti = B.creature.map(c => ({ ...c, nome: soloItaliano(c.nome), ...(c.giocatori ? { giocatori: soloItaliano(c.giocatori) } : {}) }));
      const cambiato = puliti.some((c, i) => c.nome !== B.creature[i].nome || c.giocatori !== B.creature[i].giocatori);
      B.creature = puliti; aggiornaManuale();
      if (cambiato) salvaBestiario(puliti).catch(() => {});
      ridisegna();
    }, null, { anchePropri: true }),
    arch.ascolta(CAMPO, d => { C = { scontro: null, creature: [], gruppi: [], ...(d || {}) }; ridisegna(); }, null, { anchePropri: true }),
    arch.ascolta(PNG, d => { R = d || {}; }, null, { anchePropri: true }),
  ];
}
export function fermaNemici() { ascolti.forEach(s => s()); ascolti = []; }

/* ---------- preparazione: chi combatte dalla parte del master ---------- */
/* Mostri e Persone: stessi dati, due schede. Le persone (paesani, guardie, PNG della campagna) possono stare
   dalla vostra parte o contro di voi: lo si sceglie quando le si mette in campo. */
const persona = c => c && c.categoria === "persona";
let catPrep = "mostri", cercaPrep = "";
/** Per la regola "niente scontro senza nemici": cosa è stato scelto finora e i modelli del bestiario. */
export const statoPreparazione = () => ({ scelte, modelli: perId() });
export const svuotaScelte = () => { scelte = []; };
const foglio = h => `<div class="app isola argento" style="${tinte("dm")}">${h}</div>`;
const latoScelta = s => s.lato || (perId()[s.creatura] || {}).tipo || "nemico";
const metteInCampo = (id, n = 1, modo = "branco") => { const gia = scelte.find(x => x.creatura === id); if (gia) gia.quanti = Math.min(30, gia.quanti + n); else scelte.push({ creatura: id, quanti: n, modo }); };
/** Chi è stato scelto per lo scontro che si prepara: una riga ciascuno, quanti sono e come entrano. */
export function htmlScelte() {
  const P = perId();
  return elenco(scelte.map((s, i) => riga({ apre: `data-nz="opzioni" data-i="${i}"`, n: esc((P[s.creatura] || {}).nome || s.creatura),
    s: [latoScelta(s) === "alleato" ? "con il gruppo" : "contro il gruppo", s.quanti > 1 ? (s.modo === "uno" ? "ognuno con il suo turno" : "un turno solo per tutti") : "", s.nascosto ? "nascosti ai giocatori" : ""].filter(Boolean).join(", "),
    dopo: passi(`data-nz="meno" data-i="${i}"`, `data-nz="piu" data-i="${i}"`, s.quanti) })));
}
/* come entra una creatura scelta: da che parte sta, il turno, se si vede */
function apriOpzioni(i) {
  const s = scelte[i]; if (!s) return;
  const vedi = (nuovo = false) => { if (!scelte.includes(s)) return f.chiudi(); const l = latoScelta(s);
    f.mostra(`${foglio(`<h2>${esc((perId()[s.creatura] || {}).nome || s.creatura)}</h2>
      <div class="scegli-r"><p class="poco">Da che parte sta</p>${selettore(v => `data-lato="${v}"`, [["nemico", "Contro il gruppo"], ["alleato", "Con il gruppo"]], l)}</div>
      ${s.quanti > 1 ? `<div class="scegli-r"><p class="poco">Il turno</p>${selettore(v => `data-modo="${v}"`, [["branco", "Uno per tutti"], ["uno", "Uno ciascuno"]], s.modo === "uno" ? "uno" : "branco")}</div>` : ""}
      <div class="scegli-r regola"><div><h3>I giocatori li vedono</h3><p>Se no, li fai vedere tu quando si scoprono.</p></div>${interr("data-vede", !s.nascosto, "I giocatori li vedono")}</div>`)}
      <div class="fondo"><button type="button" class="btn" data-via>Togli dallo scontro</button><button type="button" class="btn up" data-ok>Fatto</button></div>`, { nuovoPasso: nuovo }); };
  const f = finestra({ chiave: "cosa", titolo: "Come entra", onClick: e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if ("ok" in d) return f.chiudi();
    if ("via" in d) { scelte.splice(scelte.indexOf(s), 1); f.chiudi(); return ridisegna(); }
    if (d.lato) s.lato = d.lato; else if (d.modo) s.modo = d.modo; else if ("vede" in d) s.nascosto = !s.nascosto; else return;
    vedi(); ridisegna(); } });
  vedi(true);
}
/* Il foglio da cui si sceglie: si cerca per nome, oppure si scorre una parte del bestiario o un gruppo già pronto.
   fatto(id) una creatura toccata; quante(id) quante ne sono già scelte; gruppi: anche quelli pronti */
function apriScelta({ titolo, sotto = "", fatto, quante = () => 0, gruppi = null, fine = "" }) {
  cercaPrep = "";
  const parte = id => sezioneBestiario(perId()[id] || {});
  const righe = () => {
    const q = cercaPrep.trim(), l = q ? cercaCreature(tutte(), q).slice(0, 40) : ordinaBestiario(tutte().filter(c => sezioneBestiario(c) === catPrep), "nome"), P = perId();
    const pronti = !q && gruppi ? B.gruppi.filter(g => parte((g.membri[0] || {}).id) === catPrep) : [];
    return `${q ? "" : selettore(k => `data-cat="${k}"`, PARTI.map(([k, n]) => [k, n]), catPrep)}
      ${pronti.length ? `<div class="d-voci"><h3>Gruppi pronti</h3></div>${elenco(pronti.map(g => riga({ apre: `data-gruppo="${esc(g.id)}"`, n: esc(g.nome), s: g.membri.map(m => `${m.quanti} ${esc((P[m.id] || {}).nome || m.id)}`).join(", "), dopo: ico("piu", "freccia") })))}<div class="d-voci"><h3>Una per una</h3></div>` : ""}
      ${l.length ? `<ul class="voci-s">${l.map(c => { const n = quante(c.id); return `<li><button type="button" class="voce" data-metti="${esc(c.id)}"><span>${esc(c.nome)}</span><span class="dopo">${c.gs != null && c.gs !== "" ? `<span class="n">GS ${esc(String(c.gs))}</span>` : ""}${n ? `<b class="ora-si">×${n}</b>` : ico("piu", "freccia")}</span></button></li>`; }).join("")}</ul>` : `<p class="cosa">${q ? "Nessuna creatura con questo nome." : "Ancora nessuno in questa parte del bestiario."}</p>`}
      <button type="button" class="b largo" data-crea>Crea una creatura nuova</button>`; };
  const vedi = () => f.pezzo(".scegli-l", righe());
  const f = finestra({ chiave: "cosa", titolo, rinfresca: vedi,
    onInput: e => { if (e.target.matches("[data-scegli]")) { cercaPrep = e.target.value; vedi(); } },
    onClick: e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if (d.cat) { catPrep = d.cat; return vedi(); }
      if ("crea" in d) return apriEditor("", !!gruppi);
      if ("ok" in d) return f.chiudi();
      if (d.metti) { fatto(d.metti, f); return f.aperta && vedi(); }
      if (d.gruppo) { gruppi(B.gruppi.find(g => g.id === d.gruppo)); return vedi(); } } });
  f.mostra(`${foglio(`<h2>${titolo}</h2>${sotto ? `<p class="poco">${sotto}</p>` : ""}<div class="scegli-r">${campoCerca("data-scegli", "", "Cerca per nome")}</div><div class="scegli-l scegli-r">${righe()}</div>`)}${fine ? `<div class="fondo"><button type="button" class="btn up" data-ok>${fine}</button></div>` : ""}`);
  if (conMouse()) document.querySelector("#passi [data-scegli]").focus({ preventScroll: true });
  return f;
}
const apriPreparazione = () => apriScelta({ titolo: "Chi combatte", sotto: `${invito("Tocca una creatura")} per metterla in campo; ancora, per metterne un'altra.`, fine: "Fatto",
  quante: id => (scelte.find(x => x.creatura === id) || {}).quanti || 0, fatto: id => { metteInCampo(id); ridisegna(); },
  gruppi: g => { g.membri.forEach(m => metteInCampo(m.id, m.quanti, g.iniziativa === "uno" ? "uno" : "branco")); toast(`${g.nome}: in campo`, 3000); ridisegna(); } });

/** Al momento di "Tirate l'iniziativa": mette in campo le creature scelte. Restituisce le voci per lo scontro. */
/* chi si ricorda ferite e slot tra uno scontro e l'altro: gli alleati e chiunque abbia slot, se è l'unico del suo modello */
const persiste = (c, tutte) => (c.tipo === "alleato" || (perId()[c.creatura] || {}).slot) && tutte.filter(x => x.creatura === c.creatura).length === 1;
const conMemoria = creature => creature.map(c => {
  const m = persiste(c, creature) && R[c.creatura]; if (!m) return c;
  return { ...c, ...(m.slotUsati ? { slotUsati: m.slotUsati, slotSegni: m.slotSegni || {} } : {}), ...(c.tipo === "alleato" && m.pf != null ? { pf: Math.min(c.max, m.pf) } : {}) };
});
async function ricorda(creature, id) {
  const c = creature.find(x => x.id === id); if (!c || !persiste(c, creature)) return;
  R = { ...R, [c.creatura]: { slotUsati: c.slotUsati || {}, slotSegni: c.slotSegni || {}, ...(c.tipo === "alleato" ? { pf: c.pf } : {}) } };
  await arch.scrivi(PNG, R);
}
export async function schieraScelte(idScontro) {
  const s0 = schiera(scelte, perId()), gruppi = s0.gruppi, creature = conMemoria(s0.creature);
  await arch.scrivi(CAMPO, { scontro: idScontro, creature, gruppi });
  scelte = []; cercaPrep = "";
  return {
    /* i nascosti: i giocatori non li vedono (nome "???"); il master sì, con il nome vero */
    partecipanti: gruppi.map(g => ({ id: g.id, nome: g.nascosto ? "???" : g.nome, tipo: g.tipo === "alleato" ? "alleato" : "nemico", ...(g.nascosto ? { nascosto: true } : {}) })),
    campo: pubblico(creature, gruppi),
  };
}
/* quello che vedono i giocatori: nome per loro, gruppo, parola sulle ferite (e i PF, per gli alleati che lo prevedono) */
function pubblico(creature, gruppi) {
  const gruppoDi = id => (gruppi.find(g => g.membri.includes(id)) || {}).id;
  return creature.filter(c => !c.nascosto).map(c => ({ id: c.id, gruppo: gruppoDi(c.id), nome: c.giocatori, tipo: c.tipo, ferite: ferite(c.pf, c.max), subiti: Math.max(0, c.max - c.pf),
    ...(c.pfVisibili ? { pf: c.pf, max: c.max } : {}) }));
}

/** Quanti nemici ci sono in campo e quanti sono ancora in piedi (anche i nascosti): serve per capire se lo scontro è vinto. */
export function statoNemici(idScontro) {
  if (C.scontro !== idScontro) return { totali: 0, inPiedi: 0 };
  const n = C.creature.filter(c => c.tipo !== "alleato");
  return { totali: n.length, inPiedi: n.filter(c => c.pf > 0).length };
}
/** Quante creature ha un gruppo e quante sono ancora in piedi (per le viste del master). */
export function contaGruppo(id) {
  const g = C.gruppi.find(x => x.id === id); if (!g) return null;
  const m = C.creature.filter(c => g.membri.includes(c.id)), vivi = m.filter(c => c.pf > 0);
  return { tot: m.length, vivi: vivi.length, nomeVivo: vivi.length === 1 ? vivi[0].nome : null, membri: g.membri };
}
/** Il nome vero di un gruppo del master (per le sue viste, anche quando è nascosto ai giocatori). */
export const nomeGruppo = id => { const g = C.gruppi.find(x => x.id === id); return g ? g.nome : null; };
/** Modificatore d'iniziativa di un gruppo del master (solo lui lo conosce). */
export function infoGruppo(id) {
  const g = C.gruppi.find(x => x.id === id);
  return g ? { mod: g.ini ?? 0, des: null, vantaggio: false } : null;
}

/* ---------- durante i turni ----------
   Ogni gruppo di creature ha il suo stendardo nella fila. Sotto c'è quello che serve quando agisce o quando viene colpito: chi c'è, con i
   punti ferita veri; un campo solo per segnare danni e cure a quelle spuntate; che cosa fa, e il resto della scheda. */
const reazioneUsata = (c, SC) => !reazioneLibera(c.reazione, SC, (C.gruppi.find(g => g.membri.includes(c.id)) || {}).id);   // nell'ordine dei turni un branco è una voce sola
const viviDi = g => C.creature.filter(c => g.membri.includes(c.id) && c.pf > 0);
const segnatiDi = g => { const v = viviDi(g); return v.length === 1 ? v : v.filter(c => segnati.has(c.id)); };
const gruppoDi = id => C.gruppi.find(g => g.id === id);
/** I PF di un gruppo tutti insieme, per il colore del suo stendardo: { pf, max }. */
export function pfGruppo(id) { const g = gruppoDi(id), m = g ? C.creature.filter(c => g.membri.includes(c.id)) : []; return { pf: m.reduce((n, c) => n + c.pf, 0), max: m.reduce((n, c) => n + c.max, 0) }; }
/** Un gruppo davanti al master. tocca: è il suo turno · leggero: i dadi si tirano al tavolo, se no un attacco si tira da qui · altro: pulsanti in più. */
export function htmlAgisce(gid, SC, { tocca = false, leggero = true, altro = "" } = {}) {
  const g = C.scontro === SC.id && gruppoDi(gid), vivi = g ? viviDi(g) : []; if (!vivi.length) return "";
  const scelti = segnatiDi(g), solo = vivi.length === 1, capo = scelti[0] || vivi[0], m = perId()[capo.creatura], tutti = scelti.length === vivi.length, usata = vivi.filter(c => reazioneUsata(c, SC));
  const chi = solo ? `<div class="membri"><div class="membro solo"><b>Punti ferita</b><span class="n">${capo.pf}<span>/${capo.max}</span></span>${barra(capo.pf, capo.max)}</div></div>`
    : `<div class="membri">${vivi.map(c => `<button type="button" class="membro" data-mk="${c.id}" data-nz="segna" data-id="${c.id}" aria-pressed="${segnati.has(c.id)}"><span class="spunta">${ico("fatto")}</span><b>${esc(c.nome)}</b>${barra(c.pf, c.max)}<span class="n">${c.pf}<span>/${c.max}</span></span></button>`).join("")}</div>`;
  const b = (nz, nome) => `<button type="button" class="b" data-nz="${nz}" data-g="${esc(gid)}">${nome}</button>`, nascosto = vivi.some(c => c.nascosto), alleati = vivi.every(c => c.tipo === "alleato");
  return `<div class="chi-agisce" data-mk="${esc(gid)}"><header class="capo-g"><div><h2>${esc(solo ? capo.nome : g.nome.replace(/\s*×\d+$/, ""))}</h2><p class="poco">${[`CA ${capo.ca}`, m && m.genere && esc(m.genere), nascosto && "i giocatori non lo vedono"].filter(Boolean).join(", ")}</p></div>
      ${solo ? "" : `<button type="button" class="b piccolo" data-nz="tutti" data-g="${esc(gid)}">${tutti ? "Nessuno" : "Segna tutti"}</button>`}</header>
    ${chi}<div class="solo-campo">${campo(`cr:${gid}`)}</div>
    ${solo ? "" : `<p class="poco" style="margin-top:8px">${scelti.length > 1 ? `Vale per i ${scelti.length} segnati.` : scelti.length ? "Vale per quello segnato." : "Segna chi viene colpito, uno o più insieme."}</p>`}
    ${m ? sezioniModello(m, { c: capo, g: gid, attacca: leggero ? "" : tocca ? "si" : capo.id, usata }) : ""}
    <div class="azioni">${nascosto ? b("rivela", "Fallo vedere ai giocatori") : ""}${altro}${b("lato", alleati ? "Passa contro il gruppo" : "Passa con il gruppo")}${b("trasforma", "Trasforma")}${solo && persiste(capo, C.creature) ? b("riposo", "Riposo lungo") : ""}</div></div>`;
}
/* il numero scritto nel campo di un gruppo: vale per chi è spuntato */
suCampo("cr", (gid, modo, n) => {
  const g = gruppoDi(gid), ids = g ? segnatiDi(g).map(c => c.id) : [], SC = lo();
  if (!ids.length) { toast("Segna prima chi viene colpito", 3000); return false; }
  segnaPf(ids, modo, n, SC).catch(() => toast("Non salvato: controlla la connessione", 4000));
});
async function segnaPf(ids, modo, n, SC) {
  const era = C.creature.filter(c => ids.includes(c.id)), dopo = segnaPfMolti(era, ids, modo, n), detto = dettoMolti(era.map((c, i) => ({ nome: c.nome, prima: c.pf, dopo: dopo[i].pf })));
  if (era.every((c, i) => c.pf === dopo[i].pf)) return toast(detto);
  await scriviScontro(modo === "cura" ? await conCreature(segnaPfMolti(C.creature, ids, modo, n), ids) : await ferisciMolti(ids.map(id => ({ id, n })), SC));
  dopo.forEach(c => { if (c.pf <= 0) segnati.delete(c.id); });
  annullabile(detto, async adesso => { if (adesso.id !== SC.id || adesso.stato !== "in corso") return toast("Lo scontro è già finito"); await riporta(era.map(c => ({ id: c.id, pf: c.pf })), adesso); ridisegna(); });
  ridisegna();
}
/* le creature cambiate si salvano; torna quello che di loro leggono i giocatori */
async function conCreature(creature, ids) { C = { ...C, creature }; await arch.aggiorna(CAMPO, { creature }); for (const id of ids) await ricorda(creature, id); return { campo: pubblico(creature, C.gruppi) }; }
/** Chi è a terra: resta in fondo, per rimediare a un errore. */
export function htmlSconfitti(SC) {
  const giu = C.scontro === SC.id ? C.creature.filter(c => c.pf <= 0) : [];
  return giu.length ? `<section><header><h2>A terra</h2></header>${elenco(giu.map(c => `<div class="riga ferma"><span><b>${esc(c.nome)}</b><small>aveva ${c.max} PF</small></span><button type="button" class="b piccolo" data-nz="rimetti" data-id="${c.id}">Rimetti in campo</button></div>`))}</section>` : "";
}
/* chi arriva a scontro iniziato: prima chi è, poi quanti e quando giocano */
function apriRinforzi() {
  apriScelta({ titolo: "Chi arriva", sotto: "L'iniziativa la tira l'app.", fatto: id => comeArriva({ creatura: id, quanti: 1, modo: "branco", evoca: "", nascosto: false }) });
}
function comeArriva(r) {
  const SC = lo(), gruppi = (SC.ordine || []).map(v => gruppoDi(v.id)).filter(Boolean), m = perId()[r.creatura];
  const vedi = (nuovo = false) => f.mostra(`${foglio(`<h2>${esc(m.nome)}</h2><p class="poco">CA ${m.ca}, ${m.pf} PF</p>
    <div class="scegli-r regola"><h3>Quanti</h3>${passi("data-meno", "data-piu", r.quanti)}</div>
    ${r.quanti > 1 ? `<div class="scegli-r"><p class="poco">Il turno</p>${selettore(v => `data-modo="${v}"`, [["branco", "Uno per tutti"], ["uno", "Uno ciascuno"]], r.modo)}</div>` : ""}
    ${gruppi.length ? `<div class="scegli-r"><p class="poco">Quando giocano</p><div class="chips" style="margin-top:8px"><button type="button" class="chip" data-evoca="" aria-pressed="${!r.evoca}">Alla loro iniziativa</button>${gruppi.map(g => `<button type="button" class="chip" data-evoca="${esc(g.id)}" aria-pressed="${r.evoca === g.id}">Subito dopo ${esc(g.nome.replace(/\s*×\d+$/, ""))}</button>`).join("")}</div>${r.evoca ? `<p class="cosa">In questo round giocano dopo chi li ha evocati; dal prossimo, al posto della loro iniziativa.</p>` : ""}</div>` : ""}
    <div class="scegli-r regola"><div><h3>I giocatori li vedono</h3><p>Se no, li fai vedere tu quando si scoprono.</p></div>${interr("data-vede", !r.nascosto, "I giocatori li vedono")}</div>`)}
    <div class="fondo"><button type="button" class="btn up" data-ok>${r.quanti > 1 ? "Entrano" : "Entra"} in campo</button></div>`, { nuovoPasso: nuovo, indietro: true });
  const f = finestra({ chiave: "cosa", titolo: "Chi arriva", onIndietro: apriRinforzi, onClick: async e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if ("ok" in d) { f.chiudi(); try { await entra(r); } catch (_) { toast("Non salvato: controlla la connessione", 4000); } return ridisegna(); }
    if ("meno" in d) r.quanti = Math.max(1, r.quanti - 1); else if ("piu" in d) r.quanti = Math.min(30, r.quanti + 1); else if (d.modo) r.modo = d.modo; else if ("evoca" in d) r.evoca = d.evoca; else if ("vede" in d) r.nascosto = !r.nascosto; else return;
    vedi(); } });
  vedi(true);
}
async function entra({ creatura, quanti, modo, evoca, nascosto }) {
  const SC = lo(), caso = new Uint32Array(1); crypto.getRandomValues(caso); const d20 = (caso[0] % 20) + 1;
  const nuovi = schiera([{ creatura, quanti, modo, nascosto }], perId(), C.creature); if (!nuovi.creature.length) return;
  const creature = [...C.creature, ...nuovi.creature], gruppi = [...C.gruppi, ...nuovi.gruppi];
  await arch.aggiorna(CAMPO, { creature, gruppi });
  let st = { ordine: SC.ordine || [], turno: SC.turno || 0 };
  for (const g of [...nuovi.gruppi].reverse()) {
    const voce = { id: g.id, nome: g.nascosto ? "???" : g.nome, tot: d20 + (g.ini ?? 0), des: null, ...(g.nascosto ? { nascosto: true } : {}) };
    st = evoca ? inserisciDopo(st, { ...voce, evocati: SC.round }, evoca) : inserisciInOrdine(st, voce);
  }
  await scriviScontro({ ...st, campo: pubblico(creature, gruppi), partecipanti: [...(SC.partecipanti || []), ...nuovi.gruppi.map(g => ({ id: g.id, nome: g.nascosto ? "???" : g.nome, tipo: g.tipo === "alleato" ? "alleato" : "nemico", ...(g.nascosto ? { nascosto: true } : {}) }))] });
  toast(`In campo: ${nuovi.creature.length > 1 ? nuovi.creature.length + " " : ""}${nuovi.creature[0].nome.replace(/ \d+$/, "")}. Iniziativa: ${d20 + (nuovi.gruppi[0].ini ?? 0)}`, 5000);
}
/* una creatura diventa un'altra: si sceglie quale dal bestiario */
function apriTrasforma(c) {
  apriScelta({ titolo: `${esc(c.nome)} diventa`, fatto: async (id, f) => { f.chiudi(); try { await diventa(c.id, perId()[id]); } catch (_) { toast("Non salvato: controlla la connessione", 4000); } ridisegna(); } });
}
async function diventa(id, m) {
  const SC = lo(), creature = C.creature.map(c => c.id !== id ? c : trasforma(c, m)), nuova = creature.find(c => c.id === id); if (!nuova) return;
  /* se era da sola nel suo gruppo, cambia nome anche nell'ordine dei turni */
  const gruppi = C.gruppi.map(g => g.membri.length === 1 && g.membri[0] === id ? { ...g, nome: nuova.giocatori, ini: nuova.ini } : g), g = gruppi.find(x => x.membri.includes(id));
  await arch.aggiorna(CAMPO, { creature, gruppi });
  toast(`Trasformato: ${m.nome}`);
  await scriviScontro({ campo: pubblico(creature, gruppi), ...(g && g.membri.length === 1 ? { ordine: (SC.ordine || []).map(v => v.id === g.id ? { ...v, nome: g.nascosto ? "???" : g.nome } : v) } : {}) });
}
/** La reazione di una creatura è stata usata (attacco di opportunità o una reazione del manuale): torna al suo turno. */
export async function segnaReazioneCreatura(id, SC) {
  const creature = C.creature.map(c => c.id !== id ? c : { ...c, reazione: segnoReazione(SC, (C.gruppi.find(g => g.membri.includes(id)) || {}).id) });
  await arch.aggiorna(CAMPO, { creature });
}

/* La scheda di un modello: gli attacchi con i numeri in colonna, gli incantesimi con gli slot, le reazioni, e quello che si legge.
   Le abbreviazioni dei manuali sono sciolte. c: la creatura in campo (per gli slot usati e le reazioni) · g: il suo gruppo
   attacca: un attacco si tira dall'app («si»; se è il nome di una creatura, è il suo attacco di opportunità) */
const T = x => esc(chiaro(x));
function azioneModello(a, att = "") {
  const [d, tipo] = inDuePezzi(a.danni), num = a.colpire != null || d, s = [tipo, a.medio != null && d ? `in media ${a.medio}` : "", a.portata].filter(Boolean).map(esc).join(", ");
  const dentro = `<span><b>${esc(a.nome)}</b>${s ? `<small>${s}</small>` : ""}</span>${num ? `<span class="n">${a.colpire != null ? sg(a.colpire) : ""}</span><span class="n">${esc(d)}</span>` : ""}${a.nota ? `<small class="nota-a">${T(a.nota)}</small>` : ""}`;
  return att && a.colpire != null ? `<button type="button" class="riga att" ${att}>${dentro}</button>` : `<div class="riga ferma${num ? " att" : " sola"}">${dentro}</div>`;
}
const azioniModello = (nome, voci, att = () => "") => voci && voci.length ? `<section class="attacchi"><header><h2>${nome}</h2>${voci.some(a => a.colpire != null || inDuePezzi(a.danni)[0]) ? `<span class="colonne"><span>colpire</span><span>danni</span></span>` : ""}</header>${elenco(voci.map((a, i) => azioneModello(a, att(i))))}</section>` : "";
const leggi = (nome, voci, nota = "") => voci && voci.length ? `<section><h2>${nome}</h2>${nota ? `<p class="poco">${nota}</p>` : ""}<div class="leggi">${voci.map(t => `<div>${t.nome ? `<h3>${esc(t.nome)}</h3>` : ""}<p>${T(t.testo || t.nota || "")}</p></div>`).join("")}</div></section>` : "";
function sezioniModello(m, { c = null, g = "", attacca = "", usata = [] } = {}) {
  const att = i => attacca ? `data-at="m-nuovo" data-g="${esc(g)}" data-i="${i}"${attacca === "si" ? "" : ` data-r="${esc(attacca)}"`}` : "";
  /* incantesimi: il tratto che li elenca diventa una riga per livello, con le losanghe degli slot */
  const trInc = (m.tratti || []).find(t => /incantesimi/i.test(t.nome) && /Trucchetti|\d°/.test(t.testo)); let inc = "";
  if (trInc) {
    const { intro, livelli } = incantesimi(trInc.testo), usati = (c && c.slotUsati) || {};
    inc = `<section><h2>${esc(trInc.nome)}</h2>${intro ? `<p class="poco">${T(intro)}</p>` : ""}${elenco(livelli.map(l => {
      const n = (m.slot || {})[l.livello] || 0, u = c ? posti((c.slotSegni || {})[l.livello], usati[l.livello], n, true) : [];
      const p = n ? `<span class="los pips">${Array.from({ length: n }, (_, i) => c ? `<button type="button" class="pip${u.includes(i) ? " on" : ""}" data-nz="slot" data-id="${c.id}" data-l="${l.livello}" data-i="${i}" data-max="${n}" aria-label="Slot di ${l.livello}° livello ${i + 1}${u.includes(i) ? ", usato" : ""}"><i></i></button>` : `<span class="pip ferma"><i></i></span>`).join("")}</span>` : "";
      return `<div class="riga ferma${n ? "" : " sola"}"><span><b>${l.livello ? `${l.livello}° livello` : "Trucchetti"}</b><small>${esc(l.elenco)}</small></span>${p}</div>`; }))}</section>`;
  }
  const chiUsata = c && usata.some(x => x.id === c.id);
  const reaz = !(m.reazioni || []).length ? "" : !c ? leggi("Reazioni", m.reazioni) : `<section><header><h2>Reazioni</h2>${usata.length ? `<span class="poco">già usata${usata.length > 1 || !chiUsata ? `: ${esc(usata.map(x => x.nome).join(", "))}` : ""}</span>` : ""}</header>${elenco(m.reazioni.map((r, i) => riga({ apre: `data-nz="reaz-usa" data-id="${c.id}" data-k="${i}"`, n: esc(r.nome), s: T(r.testo || ""), dopo: `<span class="ora-si">${chiUsata ? "Usata" : "Usa"}</span>` })))}</section>`;
  const car = caratteristiche(m), dl = [["Velocità", m.vel], ["Tiri salvezza", m.ts], ["Abilità", m.abilita], ["Dadi vita", m.dadiPf], ["Grado di sfida", m.gs], ["Dal manuale", m.fonte && fonteChiara(m.fonte)]].filter(x => x[1] != null && x[1] !== "");
  return `${azioniModello(c ? "Che cosa fa" : "Azioni", m.azioni, att)}${m.tattica ? leggi("Come combatte", [{ testo: m.tattica }]) : ""}${azioniModello("Azioni bonus", m.azioniBonus)}${inc}${reaz}
    ${m.leggendarie ? leggi("Azioni leggendarie", m.leggendarie.azioni, `${m.leggendarie.quante} per round, alla fine del turno di un altro`) : ""}${m.tana ? leggi("Azioni di tana", [{ testo: m.tana }]) : ""}
    ${leggi("Tratti", (m.tratti || []).filter(t => t !== trInc))}
    ${car && c ? seiModello(car) : ""}${dl.length ? `<dl class="comp" style="margin-top:28px">${dl.map(([n, v]) => `<div><dt>${n}</dt><dd>${esc(String(v))}</dd></div>`).join("")}</dl>` : ""}`;
}
const seiModello = car => `<div class="sei">${car.map(x => `<div><span class="n">${x.mod}</span><span title="${x.valore}">${x.sigla}</span></div>`).join("")}</div>`;

/** Danno o cura a una creatura in campo. Aggiorna i PF veri (dm/campo) e la parola per i giocatori (scontro).
    Se un gruppo resta senza nessuno in piedi, esce dall'ordine dei turni. Restituisce i campi da scrivere nello scontro. */
async function colpisci(id, n, comeCura, SC) {
  const creature = C.creature.map(c => c.id !== id ? c : { ...c, pf: comeCura ? cura(c.pf, c.max, n) : danno(c.pf, n) });
  await arch.aggiorna(CAMPO, { creature });
  await ricorda(creature, id);
  const c = creature.find(x => x.id === id);
  const campi = { campo: pubblico(creature, C.gruppi) };
  const g = C.gruppi.find(x => x.membri.includes(id));
  if (!comeCura && c.pf <= 0 && g && SC.stato === "in corso" && creature.filter(x => g.membri.includes(x.id)).every(x => x.pf <= 0) && SC.ordine.some(v => v.id === g.id)) {
    await ricordaPosto(g.id, SC);
    Object.assign(campi, togliDaOrdine(SC, g.id));
  }
  return campi;
}

/* il totale d'iniziativa di un gruppo che esce dall'ordine: se il master lo rimette in campo, torna al suo posto */
async function ricordaPosto(gid, SC) {
  const v = (SC.ordine || []).find(x => x.id === gid); if (!v) return;
  C = { ...C, gruppi: C.gruppi.map(g => g.id === gid ? { ...g, tot: v.tot, des: v.des ?? null } : g) };
  await arch.aggiorna(CAMPO, { gruppi: C.gruppi });
}

/* ---------- per l'attacco dal telefono dei giocatori (attacco.js) ---------- */
/** La creatura in campo e il suo modello: CA vera, nome vero, difese da ricordare al master. */
export function creaturaInCampo(id) {
  const c = C.creature.find(x => x.id === id); if (!c) return null;
  const m = perId()[c.creatura] || {};
  const difese = (m.tratti || []).filter(t => /immun|resist|vulnerab|difese/i.test(t.nome + " " + t.testo)).map(t => chiaro(t.testo));
  return { ...c, difese };
}
/** Danni a più creature insieme (un incantesimo ad area): un solo salvataggio, così nessun danno va perso. */
export async function ferisciMolti(lista, SC) {
  let creature = C.creature.map(c => { const x = lista.find(l => l.id === c.id); return x ? { ...c, pf: danno(c.pf, x.n) } : c; });
  await arch.aggiorna(CAMPO, { creature });
  for (const { id } of lista) await ricorda(creature, id);
  let st = { ordine: SC.ordine || [], turno: SC.turno, round: SC.round }, cambiato = false;
  for (const g of C.gruppi) {
    if (st.ordine.some(v => v.id === g.id) && creature.filter(x => g.membri.includes(x.id)).every(x => x.pf <= 0)) { await ricordaPosto(g.id, st); st = togliDaOrdine(st, g.id); cambiato = true; }
  }
  return { campo: pubblico(creature, C.gruppi), ...(cambiato ? st : {}) };
}
/** Un attacco del bestiario usato dal master: chi attacca (nome vero) e l'azione scelta. */
export function azioneDi(gruppoId, i) {
  const g = C.gruppi.find(x => x.id === gruppoId); if (!g) return null;
  const membri = C.creature.filter(c => g.membri.includes(c.id) && c.pf > 0), m = perId()[(membri[0] || {}).creatura];
  if (!m || !m.azioni || !m.azioni[i]) return null;
  return { chi: membri.length > 1 ? m.nome : membri[0].nome, azione: m.azioni[i] };
}
/** Le creature del master che un attaccante può colpire: un alleato colpisce i nemici, un nemico gli alleati del master. */
export function bersagliCreature(gruppoId) {
  const g = C.gruppi.find(x => x.id === gruppoId); if (!g) return [];
  const att = C.creature.find(c => g.membri.includes(c.id)), lato = att && att.tipo === "alleato" ? "alleato" : "nemico";
  return C.creature.filter(c => c.pf > 0 && !g.membri.includes(c.id) && (c.tipo === "alleato" ? "alleato" : "nemico") !== lato)
    .map(c => ({ id: c.id, nome: c.nome, ca: c.ca, hp: c.pf, maxhp: c.max, res: [], creatura: true }));
}
export const latoGruppo = gruppoId => {
  const g = C.gruppi.find(x => x.id === gruppoId), c = g && C.creature.find(x => g.membri.includes(x.id));
  return c && c.tipo === "alleato" ? "alleato" : "nemico";
};
/** Danno deciso dal master su una richiesta d'attacco: stessi effetti del pulsante Danno. */
export const ferisci = (id, n, SC) => colpisci(id, n, false, SC);

/* ---------- bestiario ---------- */
/* Il bestiario in quattro parti, perché "alleato" da solo non diceva niente:
   Mostri (partono contro il gruppo) · Persone (la parte si sceglie in campo) · Alleati (combattono con il gruppo) · Manuale (le regole libere). */
const PARTI = [["mostri", "Mostri"], ["persone", "Persone"], ["alleati", "Alleati"], ["manuale", "Manuale"]];
let specie = "";   // nel Manuale: solo una specie (Bestie, Draghi…), vuoto per tutte
let parteBest = "mostri", ordineBest = "nome", visto = null;   // visto: la creatura aperta accanto all'elenco, sul computer
const listaBest = q => ordinaBestiario(q ? cercaCreature(tutte(), q) : tutte().filter(c => sezioneBestiario(c) === parteBest && (parteBest !== "manuale" || !specie || specieDi(c) === specie)), ordineBest);
const cheE = c => ({ mostri: "Mostro", persone: "Persona", alleati: "Alleato del gruppo", manuale: "Dalle regole libere" })[sezioneBestiario(c)];
const sceltaSpecie = () => `<select class="tendina" id="nzSpecie" aria-label="Che specie di creature">${[["", "Tutte le specie"], ...SPECIE.map(([, n]) => [n, n])].map(([v, n]) => `<option value="${v}"${v === specie ? " selected" : ""}>${n}</option>`).join("")}</select>`;
const importaB = `<label class="b">${ico("file")}Importa<input data-nz-file type="file" accept=".json,application/json" hidden></label>`;
const corta = v => /^\d+(,\d+)?\s*m$/.test(String(v || "").trim());
const datiModello = c => `<p class="sotto">${esc(c.genere || cheE(c))}${c.giocatori && c.giocatori !== c.nome ? `. I giocatori leggono «${esc(c.giocatori)}»` : ""}</p>
  ${fatti([[c.ca, "armatura"], [c.pf, "punti ferita"], ...(corta(c.vel) ? [[`${esc(String(c.vel).replace(/\s*m$/, ""))}<span class="u">m</span>`, "velocità"]] : []), [sg(c.ini ?? 0), "iniziativa"]])}
  ${caratteristiche(c) ? seiModello(caratteristiche(c)) : ""}${sezioniModello(corta(c.vel) ? { ...c, vel: "" } : c)}`;
/** Il Bestiario: l'elenco e, sul computer, accanto la creatura scelta. inGioco: c'è uno scontro (allora si entra da «Fai entrare qualcuno»). */
export function htmlBestiario({ inGioco = false } = {}) {
  const pc = suComputer(), q = cerca.trim(), l = listaBest(q), c = pc ? l.find(x => x.id === visto) || l[0] : null;
  const niente = !tutte().length;
  return `<div class="doppia"><div class="elenco">${testa("Bestiario", pc ? "" : aggiungi(`data-nz="nuovo"`, "Nuova"))}${campoCerca(`id="nzCerca"`, cerca, "Cerca una creatura")}
      ${q ? "" : `${selettore(k => `data-nz="parte" data-parte="${k}"`, PARTI, parteBest)}${parteBest === "manuale" ? sceltaSpecie() : ""}`}
      <div class="capo-l"><span class="poco">${l.length === 1 ? "1 creatura" : `${l.length} creature`}</span><button type="button" class="b piccolo" data-nz="ordine">${ordineBest === "nome" ? "Per nome" : "Per grado di sfida"}</button></div>
      <ul data-mk="${q ? "trovate" : parteBest}">${l.map(x => `<li data-mk="${esc(x.id)}"><button type="button" class="voce" data-nz="vedi" data-id="${esc(x.id)}"${x === c ? ` aria-current="true"` : ""}><span>${esc(x.nome)}</span><span class="dopo">${x.gs != null && x.gs !== "" ? `<span class="n" title="Grado di sfida">${esc(String(x.gs))}</span>` : ""}${FR}</span></button></li>`).join("") || `<li class="poco">${q ? "Nessuna creatura con questo nome." : niente ? "Ancora vuoto: scrivi la prima creatura, o importa un file." : "Ancora nessuno in questa parte."}</li>`}</ul>
      ${pc ? `<div class="sotto-e due-b"><button type="button" class="b" data-nz="nuovo">${ico("piu")}Nuova</button>${importaB}</div>` : `<div class="azioni">${importaB}</div>`}</div>
    ${pc ? `<div class="foglio" data-mk="${c ? esc(c.id) : "nessuna"}"><div>${c ? `<h1>${esc(c.nome)}</h1>${datiModello(c)}<div class="azioni"><button type="button" class="b" data-nz="modifica" data-id="${esc(c.id)}">${c.libera ? "Fanne una tua" : "Modifica"}</button>${inGioco ? "" : `<button type="button" class="b pieno" data-nz="aggiungi-c" data-id="${esc(c.id)}">Aggiungi allo scontro</button>`}</div>` : ""}</div></div>` : ""}</div>`;
}
/** Con le frecce si passa alla creatura prima o dopo nell'elenco del Bestiario. Restituisce il suo id. */
export function sfogliaBestiario(verso) {
  const l = listaBest(cerca.trim()); if (!l.length) return null;
  const i = l.findIndex(x => x.id === visto), da = i < 0 ? 0 : i;
  visto = l[Math.min(l.length - 1, Math.max(0, da + verso))].id;
  return visto;
}
/* per la ricerca (js/ricerca.js): che creature ci sono, aprirne una, crearne una nuova */
export const creatureBestiario = () => ordinaBestiario(tutte(), "nome").map(c => ({ id: c.id, nome: c.nome, parte: { mostri: "Mostro", persone: "Persona", alleati: "Alleato", manuale: "Dal manuale" }[sezioneBestiario(c)], gs: c.gs != null && c.gs !== "" ? String(c.gs) : "", ca: c.ca, pf: c.pf }));
export function vediCreatura(id) { const c = tutte().find(x => x.id === id); if (c) { visto = id; cerca = ""; specie = ""; parteBest = sezioneBestiario(c); } }
export const nuovoMostro = () => apriEditor("");
const aggiungeAlProssimo = c => { metteInCampo(c.id); const n = scelte.find(x => x.creatura === c.id).quanti; toast(n > 1 ? `${c.nome}: ora sono ${n}` : `${c.nome}: nel prossimo scontro`, 3000); };

const slug = t => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "modello";
/* sul telefono una creatura si apre in un foglio, con le stesse cose che sul computer stanno accanto all'elenco */
function leggiCreatura(c, inGioco) {
  const f = finestra({ chiave: "cosa", titolo: c.nome, onClick: e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-lc-modifica")) { f.chiudi(true); return apriEditor(c.id); }
    if (b.hasAttribute("data-lc-aggiungi")) { f.chiudi(); aggiungeAlProssimo(c); ridisegna(); }
  } });
  f.mostra(`${foglio(`<h2>${esc(c.nome)}</h2>${datiModello(c)}`)}<div class="fondo"><button type="button" class="btn" data-lc-modifica>${c.libera ? "Fanne una tua" : "Modifica"}</button>${inGioco ? "" : `<button type="button" class="btn up" data-lc-aggiungi>Aggiungi allo scontro</button>`}</div>`);
}
/* ---------- editor di un mostro, in una finestra (si apre anche a scontro iniziato) ---------- */
let ED = null;
function apriEditor(id, perScontro = false) {
  const trovata = tutte().find(x => x.id === id), libera = !!(trovata && trovata.libera);
  let c = trovata; if (libera) { const { libera: _l, ...resto } = trovata; c = { ...resto, giocatori: trovata.nome }; }   // la versione della campagna: da qui in poi è un mostro come gli altri
  ED = { id: id || "", libera, perScontro, elimina: false, bozza: structuredClone(c || { nome: "", giocatori: "", tipo: "nemico", ca: 12, pf: 10, ini: 0, vel: "9 m",
    azioni: [{ nome: "", colpire: 3, danni: "" }], tratti: [], tattica: "", ...(catPrep === "persone" ? { categoria: "persona" } : {}) }) };
  ED.f = finestra({ chiave: "editor", titolo: libera ? "La tua versione" : id ? "Modifica la creatura" : "Nuova creatura", onClick: clicEditor, onChiudi: () => { ED = null; ridisegna(); },
    modificata: () => { if (!ED) return false; leggiEditor(); return JSON.stringify(ED.bozza) !== ED.inizio; } });
  disegnaEditor();
  leggiEditor(); ED.inizio = JSON.stringify(ED.bozza);   // com'era all'apertura (letto dai campi, come farà "Salva"): se alla × è diverso, la finestra chiede
}
const rigaApribile = (titolo, sotto, n) => `<span class="ap-testo"><b>${titolo}</b>${sotto ? `<small>${sotto}</small>` : ""}</span>${n != null ? `<span class="ap-n">${n}</span>` : ""}<svg class="apri" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function disegnaEditor(nuovo = true) {
  const c = ED.bozza, num = 'type="text" inputmode="numeric" pattern="-?[0-9]*" autocomplete="off"';
  const campo = (k, lbl, v, extra = "", ph = "") => `<label class="campo-m"><span class="lbl">${lbl}</span><input data-ed="${k}" value="${esc(v ?? "").replace(/"/g, "&quot;")}" ${extra} placeholder="${esc(ph)}"></label>`;
  const righe = (k, lbl, v, ph, quante = 3) => `<label class="campo-m"><span class="lbl">${lbl}</span><textarea data-ed="${k}" rows="${righeTesto(v, quante)}" placeholder="${esc(ph)}">${esc(v || "")}</textarea></label>`;
  const azioni = (voci, k, togli) => (voci || []).map((a, i) => `<div class="ed-att">
        ${campo(`${k}${i}-nome`, "Nome", a.nome, "", "es. Morso")}
        <div class="due">${campo(`${k}${i}-colpire`, "Per colpire", a.colpire ?? "", num, "+4")}${campo(`${k}${i}-portata`, "Portata o gittata", a.portata || "", "", "es. mischia, 1,5 m")}</div>
        ${campo(`${k}${i}-danni`, "Danni", a.danni || "", "", "es. 2d4+2 perforanti")}
        ${righe(`${k}${i}-nota`, "Che cosa succede", a.nota, "es. il bersaglio cade prono", 2)}
        <button class="btn link" data-ed-togli="${k}${i}">${togli}</button></div>`).join("");
  const altro = [c.azioniBonus, c.reazioni, (c.leggendarie || {}).azioni].reduce((n, l) => n + (l || []).length, 0) + (c.tana ? 1 : 0) + (c.slot && Object.keys(c.slot).length ? 1 : 0);
  ED.f.mostra(`<div class="modulo">
      ${ED.id ? "" : `<p class="hint ed-nota">Si salva nel Bestiario: lo ritrovi in ogni scontro${ED.perScontro ? ", ed entra subito in questo" : ""}.</p>`}
      ${ED.libera ? `<p class="hint ed-nota">Viene dalle regole libere. Quando salvi, la tua versione va tra ${persona(c) ? "le persone" : "i mostri"} della campagna e prende il posto di quella del manuale. Se poi la elimini, torna quella del manuale.</p>` : ""}
      ${campo("nome", "Nome (lo vedi solo tu)", c.nome, "", "es. Capo dei lupi")}
      ${campo("giocatori", "Nome per i giocatori", c.giocatori, "", "es. Lupo enorme")}
      <div class="tre quattro">${campo("ca", "CA", c.ca, num)}${campo("pf", "PF", c.pf, num)}${campo("ini", "Iniziativa", c.ini ?? 0, num)}${campo("vel", "Velocità", c.vel, "", "9 m")}</div>
      ${campo("dadiPf", "Dadi vita", c.dadiPf || "", "", "es. 2d8+2")}
      <div class="ed-car"><span class="lbl">Punteggi di caratteristica</span><div class="sei">${["for", "des", "cos", "int", "sag", "car"].map(k => campo(`car-${k}`, k.toUpperCase(), (c.car || {})[k] ?? "", num, "10")).join("")}</div></div>
      ${campo("gs", "Grado di sfida", c.gs ?? "", "", "es. 1/4")}
      ${campo("ts", "Tiri salvezza", c.ts || "", "", "es. Des +4, Sag +2")}
      ${campo("abilita", "Abilità", c.abilita || "", "", "es. Percezione +3, Furtività +4")}
      <div class="campo-m"><span class="lbl">Che cos'è</span><div class="seg"><button data-ed-cat="mostro" aria-pressed="${!persona(c)}">Mostro</button><button data-ed-cat="persona" aria-pressed="${persona(c)}">Persona</button></div></div>
      <div class="campo-m"><span class="lbl">Da che parte sta di solito</span><div class="seg"><button data-ed-tipo="nemico" aria-pressed="${c.tipo !== "alleato"}">Contro il gruppo</button><button data-ed-tipo="alleato" aria-pressed="${c.tipo === "alleato"}">Con il gruppo</button></div></div>
      ${c.tipo === "alleato" ? `<label class="spunta"><input type="checkbox" data-ed="pfVisibili"${c.pfVisibili ? " checked" : ""}> I giocatori vedono i suoi PF veri</label>` : ""}
      <p class="lbl-sez">Attacchi e azioni</p>
      <div class="ed-attacchi">${azioni(c.azioni, "a", "Togli questa azione")}</div>
      <button class="btn" data-ed-aggiungi="azioni">+ Aggiungi un attacco o un'azione</button>
      ${righe("tattica", "Cosa fa in combattimento", c.tattica, "es. Attacca chi è isolato, fugge se perde metà dei PF")}
      ${righe("tratti", `Tratti e difese (uno per riga, "Nome: testo")`, scriviTratti(c.tratti), "Difese: resiste al fuoco")}
      <details class="apribile ed-altro" data-apri="ed-altro"${ED.altro ? " open" : ""}><summary>${rigaApribile("Azioni bonus, reazioni, leggendarie", "e slot degli incantesimi e azioni di tana, per chi li ha", altro || null)}</summary><div class="ap-corpo">
        <p class="lbl-sez">Azioni bonus</p>
        <div class="ed-attacchi">${azioni(c.azioniBonus, "b", "Togli questa azione bonus")}</div>
        <button class="btn" data-ed-aggiungi="azioniBonus">+ Aggiungi un'azione bonus</button>
        ${righe("reazioni", `Reazioni (una per riga, "Nome: testo")`, scriviTratti(c.reazioni), "Parata: +2 alla CA contro un attacco")}
        ${righe("leggendarie", `Azioni leggendarie (una per riga, "Nome: testo")`, scriviTratti((c.leggendarie || {}).azioni), "Balzo: si muove di metà velocità")}
        ${campo("leggQuante", "Quante azioni leggendarie per round", (c.leggendarie || {}).quante ?? "", num, "3")}
        ${righe("tana", "Azioni di tana", c.tana, "es. Al 20 dell'iniziativa la nebbia si alza", 2)}
        <div class="ed-slot"><span class="lbl">Slot degli incantesimi, per livello</span><div class="nove">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(l => campo(`slot-${l}`, `${l}°`, (c.slot || {})[l] || "", num, "–")).join("")}</div></div>
      </div></details>
    </div>
    <div class="fondo">
      ${ED.id && !ED.libera ? `<button class="btn${ED.elimina ? " rosso" : ""}" data-ed-elimina>${ED.elimina ? invito("Tocca di nuovo per eliminare") : "Elimina"}</button><button class="btn" data-ed-duplica>Duplica</button>` : ""}
      <button class="btn up" data-ed-salva>Salva</button></div>`, { nuovoPasso: nuovo });
}
/* legge i campi della finestra nella bozza (prima di ridisegnare o salvare, così non si perde niente) */
function leggiEditor() {
  const radice = document.querySelector("#passi .passi-corpo"), v = k => { const x = radice.querySelector(`[data-ed="${k}"]`); return x ? (x.type === "checkbox" ? x.checked : x.value.trim()) : undefined; };
  const n = (k, d) => { const x = parseInt(v(k), 10); return Number.isInteger(x) ? x : d; }, c = ED.bozza;
  c.nome = v("nome"); c.giocatori = v("giocatori"); c.ca = n("ca", 10); c.pf = Math.max(1, n("pf", 1)); c.ini = n("ini", 0); c.vel = v("vel");
  if (v("pfVisibili") !== undefined) c.pfVisibili = v("pfVisibili");
  c.tattica = v("tattica"); c.tratti = vociScritte(v("tratti"), c.tratti);
  /* quello che non tutti hanno: se resta vuoto, non si scrive */
  const metti = (k, x) => { if (x && (Array.isArray(x) ? x.length : typeof x !== "object" || Object.keys(x).length)) c[k] = x; else delete c[k]; };
  metti("dadiPf", v("dadiPf")); metti("tana", v("tana")); metti("reazioni", vociScritte(v("reazioni"), c.reazioni));
  const legg = vociScritte(v("leggendarie"), (c.leggendarie || {}).azioni, "nota");
  metti("leggendarie", legg.length ? { ...c.leggendarie, quante: n("leggQuante", 3), azioni: legg } : null);
  metti("slot", Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(l => [l, n(`slot-${l}`, 0)]).filter(([, q]) => q > 0)));
  ED.altro = !!(radice.querySelector(".ed-altro") || {}).open;
  /* grado di sfida, caratteristiche, tiri salvezza e abilità: facoltativi; i punteggi si tengono solo se ci sono tutti e sei */
  for (const k of ["gs", "ts", "abilita"]) { if (v(k)) c[k] = v(k); else delete c[k]; }
  const sei = Object.fromEntries(["for", "des", "cos", "int", "sag", "car"].map(k => [k, parseInt(v(`car-${k}`), 10)]));
  if (Object.values(sei).every(x => Number.isInteger(x) && x >= 1 && x <= 30)) c.car = sei; else delete c.car;
  const lette = (voci, k) => (voci || []).map((a, i) => azioneScritta(a, { nome: v(`${k}${i}-nome`), colpire: v(`${k}${i}-colpire`), danni: v(`${k}${i}-danni`), portata: v(`${k}${i}-portata`), nota: v(`${k}${i}-nota`) }));
  c.azioni = lette(c.azioni, "a"); metti("azioniBonus", lette(c.azioniBonus, "b"));
}
async function clicEditor(e) {
  const b = e.target.closest("button"); if (!b || !ED) return;
  if (!b.hasAttribute("data-ed-elimina")) ED.elimina = false;
  if (b.dataset.edTipo) { leggiEditor(); ED.bozza.tipo = b.dataset.edTipo; return disegnaEditor(false); }
  if (b.dataset.edCat) { leggiEditor(); if (b.dataset.edCat === "persona") ED.bozza.categoria = "persona"; else delete ED.bozza.categoria; return disegnaEditor(false); }
  if (b.dataset.edAggiungi) { leggiEditor(); const k = b.dataset.edAggiungi; ED.bozza[k] = [...(ED.bozza[k] || []), { nome: "" }]; return disegnaEditor(false); }
  if (b.dataset.edTogli) { leggiEditor(); const k = b.dataset.edTogli[0] === "b" ? "azioniBonus" : "azioni", via = +b.dataset.edTogli.slice(1); ED.bozza[k] = (ED.bozza[k] || []).filter((_, i) => i !== via); return disegnaEditor(false); }
  if (b.hasAttribute("data-ed-elimina")) {
    if (!ED.elimina) { ED.elimina = true; return disegnaEditor(false); }
    await salvaBestiario(B.creature.filter(x => x.id !== ED.id), B.gruppi.filter(g => !g.membri.some(m => m.id === ED.id)));
    toast("Mostro eliminato"); return ED.f.chiudi();
  }
  if (b.hasAttribute("data-ed-duplica")) {
    leggiEditor(); let id = ED.id + "-copia", k = 2; while (B.creature.some(x => x.id === id)) id = `${ED.id}-copia-${k++}`;
    await salvaBestiario([...B.creature, { ...structuredClone(ED.bozza), id, nome: ED.bozza.nome + " (copia)" }]);
    toast("Copia creata"); ED.f.chiudi(true); return apriEditor(id);
  }
  if (b.hasAttribute("data-ed-salva")) {
    leggiEditor(); const c = ED.bozza;
    if (!c.nome) { toast("Serve almeno il nome"); return; }
    c.azioni = c.azioni.filter(a => a.nome); if (c.azioniBonus) { c.azioniBonus = c.azioniBonus.filter(a => a.nome); if (!c.azioniBonus.length) delete c.azioniBonus; }
    if (!c.giocatori) c.giocatori = c.nome;
    if (!ED.id) { let id = slug(c.nome), k = 2; while (B.creature.some(x => x.id === id)) id = `${slug(c.nome)}-${k++}`; c.id = id; }
    await salvaBestiario(ED.id && !ED.libera ? B.creature.map(x => x.id === c.id ? c : x) : [...B.creature, c]);
    if (!ED.id && ED.perScontro) { scelte.push({ creatura: c.id, quanti: 1, modo: "branco" }); cercaPrep = ""; }
    if (ED.libera) { parteBest = sezioneBestiario(c); visto = c.id; }
    toast(ED.libera ? `${c.nome}: la tua versione è nel bestiario della campagna` : ED.id ? "Mostro salvato" : ED.perScontro ? `${c.nome}: salvato nel bestiario e aggiunto allo scontro` : `${c.nome}: salvato nel bestiario, lo ritrovi in ogni scontro`, 5000); ED.f.chiudi();
  }
}
async function salvaBestiario(creature, gruppi = B.gruppi) {
  await arch.scrivi(BEST, { versione: 1, creature, gruppi });
  versione("dm-bestiario", { versione: 1, creature, gruppi });   // nello storico al massimo ogni mezz'ora
}

/* il file privato (privato/bestiario.json): i modelli con lo stesso nome tecnico vengono sostituiti, gli altri restano */
async function importa(file) {
  let dati;
  try { dati = JSON.parse(await file.text()); } catch (_) { toast("Il file non è leggibile", 5000); return; }
  if (!dati || !Array.isArray(dati.creature)) { toast("Questo file non è un bestiario", 5000); return; }
  await aggiungiMostri(dati);
}
/** Quante di queste creature il bestiario le ha già. */
export const mostriGiaPresenti = dati => dati.creature.filter(c => B.creature.some(x => x.id === c.id)).length;
/** Le creature di un bestiario entrano in quello della campagna. Falso se quello salvato non è ancora arrivato. */
export async function aggiungiMostri(dati) {
  if (!bestPronto) return false;
  if (B.creature.length) await versione("dm-bestiario", { versione: 1, creature: B.creature, gruppi: B.gruppi }, "prima dell'importazione", true);
  const nuove = new Map(B.creature.map(c => [c.id, c])), gruppi = new Map(B.gruppi.map(g => [g.id, g]));
  dati.creature.forEach(c => c && c.id && c.nome && nuove.set(c.id, c));
  (dati.gruppi || []).forEach(g => g && g.id && gruppi.set(g.id, g));
  await salvaBestiario([...nuove.values()], [...gruppi.values()]);
  const n = dati.creature.length, g = (dati.gruppi || []).length;
  toast(`${n === 1 ? "Importato un modello" : `Importati ${n} modelli`}${g ? ` e ${g === 1 ? "un gruppo" : `${g} gruppi`}` : ""}`, 5000);
  return true;
}

/* rimette alle creature i PF che avevano (un errore, «Annulla»); se un gruppo era uscito dall'ordine dei turni, rientra al suo posto.
   lista: [{ id, pf }] */
async function riporta(lista, SC) {
  const campi = await conCreature(C.creature.map(c => { const x = lista.find(l => l.id === c.id); return x ? { ...c, pf: x.pf } : c; }), lista.map(x => x.id));
  let st = { ordine: SC.ordine || [], turno: SC.turno || 0 }, cambiato = false;
  for (const g of C.gruppi) if (SC.stato === "in corso" && lista.some(x => g.membri.includes(x.id)) && !st.ordine.some(v => v.id === g.id)) {
    st = inserisciInOrdine(st, { id: g.id, nome: g.nascosto ? "???" : g.nome, tot: g.tot ?? 0, des: g.des ?? null, ...(g.nascosto ? { nascosto: true } : {}) }); cambiato = true;
  }
  await scriviScontro({ ...campi, ...(cambiato ? st : {}) });
}

/* ---------- pulsanti ---------- */
/** Gestisce i pulsanti con data-nz. Restituisce true se il clic era suo; se serve aggiornare lo scontro chiama scrivi(campi). */
export async function clic(b, SC, scrivi) {
  const az = b.dataset.nz; if (!az) return false;
  const g = gruppoDi(b.dataset.g);
  switch (az) {
    case "scegli": lasciando(apriPreparazione); return true;
    case "opzioni": lasciando(() => apriOpzioni(+b.dataset.i)); return true;
    case "entra": lasciando(apriRinforzi); return true;
    case "aggiungi-c": { const c = tutte().find(x => x.id === b.dataset.id); if (c) aggiungeAlProssimo(c); break; }
    case "piu": { const x = scelte[+b.dataset.i]; x.quanti = Math.min(30, x.quanti + 1); break; }
    case "meno": { const x = scelte[+b.dataset.i]; if (x.quanti > 1) x.quanti--; else scelte.splice(+b.dataset.i, 1); break; }
    /* chi riceve i danni: uno, alcuni, tutti */
    case "segna": segnati.has(b.dataset.id) ? segnati.delete(b.dataset.id) : segnati.add(b.dataset.id); break;
    case "tutti": { const v = viviDi(g), tutti = v.every(c => segnati.has(c.id)); v.forEach(c => tutti ? segnati.delete(c.id) : segnati.add(c.id)); break; }
    case "rivela": {
      /* il gruppo intero si fa vedere: nome vero nell'ordine dei turni e stato visibile ai giocatori */
      const creature = C.creature.map(c => g.membri.includes(c.id) ? { ...c, nascosto: false } : c);
      const gruppi = C.gruppi.map(x => x.id === g.id ? { ...x, nascosto: false } : x);
      await arch.aggiorna(CAMPO, { creature, gruppi });
      const via = v => v.id === g.id ? { ...v, nome: g.nome, nascosto: false } : v;
      await scrivi({ campo: pubblico(creature, gruppi), ordine: (SC.ordine || []).map(via), partecipanti: (SC.partecipanti || []).map(via) });
      toast(`${g.nome}: ora i giocatori lo vedono`);
      break;
    }
    case "parte": parteBest = b.dataset.parte; visto = null; break;
    case "ordine": ordineBest = ordineBest === "nome" ? "gs" : "nome"; break;
    case "nuovo": apriEditor(""); return true;
    case "vedi": { visto = b.dataset.id; const c = tutte().find(x => x.id === visto); if (c && !suComputer()) { leggiCreatura(c, !!(SC && SC.stato && SC.stato !== "chiuso")); return true; } break; }
    case "modifica": apriEditor(b.dataset.id); return true;
    case "slot": {
      /* tocco su una losanga: piena = slot usato. Cambia solo quella (regole/losanghe.js) */
      const id = b.dataset.id, l = b.dataset.l, i = +b.dataset.i;
      const creature = C.creature.map(c => {
        if (c.id !== id) return c;
        const v = tocca((c.slotSegni || {})[l], (c.slotUsati || {})[l], +b.dataset.max, i, true);
        return { ...c, slotUsati: { ...(c.slotUsati || {}), [l]: v.length }, slotSegni: { ...(c.slotSegni || {}), [l]: v } };
      });
      await conCreature(creature, [id]);
      break;
    }
    case "riposo": {
      /* riposo lungo di un compagno del master: PF pieni e slot liberi, anche per gli scontri futuri */
      const id = viviDi(g)[0].id;
      await scrivi(await conCreature(C.creature.map(c => c.id !== id ? c : { ...c, pf: c.max, slotUsati: {}, slotSegni: {} }), [id]));
      toast("Riposo lungo: PF pieni e slot liberi");
      break;
    }
    case "lato": {
      const con = !viviDi(g).every(c => c.tipo === "alleato");
      await scrivi(await conCreature(C.creature.map(c => !g.membri.includes(c.id) ? c : { ...c, tipo: con ? "alleato" : "nemico" }), []));
      toast(`${g.nome}: ora ${con ? "con" : "contro"} il gruppo`);
      break;
    }
    case "trasforma": { const v = segnatiDi(g); if (v.length !== 1) { toast("Segna una creatura sola: quella che si trasforma", 3500); return true; } lasciando(() => apriTrasforma(v[0])); return true; }
    case "reaz-usa": {
      const c = C.creature.find(x => x.id === b.dataset.id), libera = !reazioneUsata(c, SC);
      if (libera) await segnaReazioneCreatura(c.id, SC); else await conCreature(C.creature.map(x => x.id !== c.id ? x : { ...x, reazione: null }), []);
      toast(`${c.nome}: ${libera ? "reazione usata" : "ha di nuovo la reazione"}`, 3000);
      break;
    }
    /* torna in piedi con 1 PF; se il suo gruppo era uscito dall'ordine, rientra al suo posto */
    case "rimetti": { const id = b.dataset.id; await riporta([{ id, pf: 1 }], SC); toast(`${C.creature.find(c => c.id === id).nome}: di nuovo in campo con 1 PF`); break; }
    default: return false;
  }
  ridisegna();
  return true;
}
/* la ricerca nel bestiario e il file da importare */
export function input(e) {
  if (e.target.id === "nzSpecie") { if (e.target.value !== specie) { specie = e.target.value; visto = null; ridisegna(); } return true; }
  if (e.target.id === "nzCerca") { cerca = e.target.value; ridisegna(); return true; }
  if (e.target.matches?.("[data-nz-file]") && e.target.files[0]) { importa(e.target.files[0]); e.target.value = ""; return true; }
  return false;
}
