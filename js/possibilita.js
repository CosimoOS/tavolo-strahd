/* La pagina dello scontro per chi gioca: che cosa si può fare, nell'ordine in cui si gioca un turno. Le parti e le righe sono quelle della pagina Azioni
   (js/regole/azioni.js decide che cosa c'è, js/disegno/mosse.js come si disegna): qui in più ci sono i turni in cima e «Fine turno», e ogni cosa si apre
   lì dov'è, con il pulsante che la fa. Quello che in questo turno non si può più fare si raccoglie in una riga sola, nello stesso posto.

   I dadi si tirano al tavolo. Qui un tocco segna ciò che si spende (azione, slot, usi, munizioni, concentrazione) e lo scrive
   sulla scheda; «Annulla» rimette tutto com'era. Che cosa si può fare lo decide js/regole/possibilita.js (funzioni pure, provate).

   Quando non è il proprio turno la pagina è la stessa: in cima ciò che si può fare adesso (la reazione), sotto il prossimo turno, da leggere. */
import { possibilita, usa, conAttacco, toccaAttacco, differenze, annulla, tettoPunti, prezzo, spendeAnche } from "./regole/possibilita.js";
import { aspettando, azioni, colpisce, nota } from "./regole/azioni.js";
import { chiaveTurno, reazioneLibera, segnoReazione, giraAzione, giraBonus, conImpetuosa } from "./regole/turno.js";
import { htmlATerra, bersagliGiocatore } from "./attacco.js";
import { tastierino, vibra } from "./passi.js";
import { opzioni } from "./campagna.js";
import { PERSONAGGI } from "./personaggi/index.js";
import { calcola, sg } from "./regole/base.js";
import { livelloDi } from "./regole/magia.js";
import { nelloScontro } from "./regole/effetti.js";
import { figuraIncantesimo } from "./regole/qualeFigura.js";
import { tabellaAttacchi } from "./regole/tabelle.js";
import { conUnita } from "./regole/testo.js";
import { invito, suComputer } from "./schermo.js";
import { apriGruppo, arma, colore, gruppo, gruppoAperto, mossa, rigaSlot } from "./disegno/mosse.js";
import { FR, esc, ico, los, medaglio, scelta } from "./disegno/pezzi.js";

/* i punti che si spendono, detti in breve: «3 punti», «2 ki» */
const unita = (uso, n) => uso.k === "ki" ? "ki" : uso.cariche ? (n === 1 ? "carica" : "cariche") : n === 1 ? "punto" : "punti";

let SC = null, dati = () => null, stato = () => null, modifica = () => {}, munizione = () => null, cura = () => null, consuma = () => {}, toast = () => {}, ridisegna = () => {};
let T = null;          // la pagina del mio turno: che cosa è aperto, su chi, che cosa è già stato segnato
let Q = null;          // quella di quando non tocca a me: { chiave: lo scontro, per: { personaggio: pagina } }
let inPagina = null;   // quale delle due si vede adesso: i tocchi sono per lei

export function avviaPossibilita({ datiAttacco, statoScheda, modificaScheda, usaMunizione, curaPg, consumaOggetto, avvisa, aggiorna }) {
  dati = nelTurnoDi(datiAttacco); stato = statoScheda; modifica = modificaScheda; munizione = usaMunizione; cura = curaPg; consuma = consumaOggetto; toast = avvisa; ridisegna = aggiorna;
  T = Q = inPagina = null;
}
/* i dati di chi gioca, con gli effetti visti dallo scontro in corso: il Marchio messo in quello di prima non è su nessuno */
const nelTurnoDi = da => k => { const d = da(k); return d && { ...d, effetto: nelloScontro(d.effetto, SC && SC.id) }; };
/* v: ciò che è aperto o scelto in una pagina. Dura quanto il turno. gruppi: le righe di «non più» che si sono aperte */
const nuova = (pg, chiave) => ({ pg, chiave, aperta: null, gruppi: new Set(), su: null, arma: null, punti: 1, dado: null, fatti: [] });
const senzaScelte = v => Object.assign(v, { su: null, arma: null, punti: 1, dado: null });

const conta = pg => { const d = dati(pg.id); return possibilita(d, { chiave: chiaveTurno(SC), reazione: reazioneLibera(d.reazione, SC, pg.id), vivi: bersagliGiocatore().map(c => c.id), pozioniBonus: opzioni().pozioniBonus }); };
const trova = (p, id) => [p.prima, p.colpisci, p.incantesimi, p.altri, p.bonus, p.azioni, p.reazioni, p.sempre, p.manovre].flat().find(x => x.id === id);
/* tutto ciò che serve per disegnare la pagina: le stesse righe della pagina Azioni. mio: è il suo turno */
function quadro(v, mio) {
  const C = PERSONAGGI[v.pg.id], S = stato(v.pg.id), X = calcola(C, S), p = conta(v.pg), a = azioni(C, S, X, p, { lotta: true });
  return { C, S, p, mio, slot: a.slot, parti: new Map((mio ? a.sezioni : aspettando(a.sezioni)).map(s => [s.k, s])), armi: new Map(tabellaAttacchi(X, S).map(x => [x.id, x])) };
}

/* ---------- una riga, e che cosa c'è sotto quando si apre ---------- */
const fatta = (v, r) => v.fatti.some(f => f.id === r.id);
/* motivo: se non si può, si dice perché al posto di che cosa fa */
function riga(q, v, r, motivo = true) {
  const su = v.aperta === r.id, ok = fatta(v, r);
  const testo = ok ? `<span class="fatta">${ico("fatto")}fatto in questo turno</span>` : motivo ? "" : esc(conUnita(r.breve));
  /* qui la concentrazione si dice a parole: chi sta per lanciare deve saperlo prima */
  const conc = r.conc && !r.num && !ok && !r.spenta ? `${testo || esc(conUnita(r.breve))}<span class="e-conc">richiede concentrazione</span>` : testo;
  return `<li class="tt-voce${su ? " su" : ""}">${mossa(q, ok ? { ...r, spenta: "" } : conc === testo ? r : { ...r, conc: false }, { att: `data-tt="apri" data-id="${esc(r.id)}" aria-expanded="${su}"`, sotto: conc, ferme: true, giu: true })}${su ? `<div class="tt-corpo">${corpo(q, v, r)}</div>` : ""}</li>`;
}
/* si può usare adesso? Fuori dal proprio turno solo la reazione, e ciò che non costa niente */
const adesso = (q, x) => q.mio || x.costo === null || x.costo === "reazione";
function corpo(q, v, r) {
  /* l'Azione impetuosa non è una voce del turno: è un'azione in più, e si usa quando si vuole nel proprio */
  if (r.id === "impetuosa") return `<p>${esc(r.testo)}</p>${r.spenta ? "" : q.mio ? `<div class="tt-comandi"><button class="b pieno" type="button" data-tt="impetuosa">Usa</button></div>` : `<p class="tt-dett">Si fa nel tuo turno.</p>`}`;
  const x = trova(q.p, r.id); if (!x) return "";
  const dett = [x.tipo === "incantesimo" && !x.sposta ? livelloDi(x) : "", x.conc ? "concentrazione" : "",
    x.slot && x.uso ? x.uso.restano === 1 ? "resta 1 uso" : `restano ${x.uso.restano} usi` : "", spendeAnche(x.uso), x.di, x.uso && x.uso.cariche ? `costa ${prezzo(x.uso)}` : "", ...(x.num && !r.num ? colpisce(x.num) : []), x.num && x.num.meta ? "metà dei danni se il tiro riesce" : "", x.nota !== r.testo ? x.nota : ""].filter(Boolean).join(", ");
  /* l'attacco di opportunità si fa nel turno di un altro: le armi da mischia servono lì, senza cercarle */
  const mischia = x.id === "opportunita" ? q.p.armi.filter(a => !a.distanza).map(a => q.armi.get(a.wid)).filter(Boolean).map(a => `<li>${arma(q, a)}</li>`).join("") : "";
  return (r.testo ? `<p>${esc(conUnita(r.testo))}</p>` : "") + (dett ? `<p class="tt-dett">${esc(dett.charAt(0).toUpperCase() + dett.slice(1))}</p>` : "") + (mischia ? `<ul class="tt-armi">${mischia}</ul>` : "")
    + (x.interrompe && x.disponibile ? `<p class="tt-attento">Finisce la concentrazione su ${esc(x.interrompe)}.</p>` : "")
    + (!(x.segna || x.apre) || !x.disponibile ? r.spenta && !fatta(v, r) ? `<p class="tt-dett">${esc(x.perche)}.</p>` : "" : adesso(q, x) ? scelte(x, v) + comandi(x, v) : `<p class="tt-dett">Si fa nel tuo turno.</p>`);
}
/* con un solo nemico in piedi il bersaglio è lui */
const suChi = v => { const b = bersagliGiocatore(); return b.find(c => c.id === v.su) || (b.length === 1 ? b[0] : null); };
const armiDi = v => dati(v.pg.id).attacchi.filter(a => !a.magic);
const qualeArma = v => { const a = armiDi(v); return a.find(w => w.wid === v.arma) || (a.length === 1 ? a[0] : null); };
function scelte(x, v) {
  const chip = (tt, id, nome, on, sotto = "") => `<button class="chip${on ? " on" : ""}" type="button" data-tt="${tt}" data-id="${esc(id)}" aria-pressed="${on}">${esc(nome)}${sotto ? `<small>${esc(sotto)}</small>` : ""}</button>`;
  if (x.vuole === "bersaglio") {
    const b = bersagliGiocatore(), su = suChi(v);
    return b.length ? `<p class="tt-chiedi">Su chi?</p><div class="chips">${b.map(c => chip("su", c.id, c.nome, su === c, c.ferite === "illeso" ? "" : c.ferite)).join("")}</div>` : "";
  }
  if (x.vuole === "arma") { const a = armiDi(v), una = qualeArma(v); return a.length ? `<p class="tt-chiedi">Quale arma?</p><div class="chips">${a.map(w => chip("arma", w.wid, w.n, una === w)).join("")}</div>` : ""; }
  return "";
}
function comandi(x, v) {
  if (x.apre) return `<div class="tt-comandi"><button class="b pieno" type="button" data-at="oggetto">Scegli l'oggetto</button></div>`;
  const manca = x.vuole === "bersaglio" && bersagliGiocatore().length && !suChi(v) ? "Scegli prima su chi" : x.vuole === "arma" && armiDi(v).length && !qualeArma(v) ? "Scegli prima l'arma" : "";
  const spento = manca ? ` disabled data-perche="${manca}"` : "";
  if (x.cura) {   /* si tira il dado al tavolo e si tocca il numero uscito */
    const tot = v.dado ? v.dado + x.piu : 0;
    return `<p class="tt-chiedi">Che cosa è uscito sul d${x.dado}? Poi si aggiunge ${x.piu}.</p>${tastierino(x.dado, v.dado, `data-tt="dado" data-n`)}
      <div class="tt-comandi"><button class="b pieno" type="button" data-tt="cura"${tot ? "" : ` disabled data-perche="Scegli prima il numero uscito sul dado"`}>${tot ? `Recupera ${tot} PF` : "Recupera"}</button></div>`;
  }
  if (x.slot || x.rende) {
    const lista = x.slot || x.rende, liberi = x.rende ? lista : lista.filter(s => s.liberi > 0), [primo, ...altri] = liberi;
    const fa = x.rende ? "Recupera uno slot" : x.tipo === "incantesimo" ? "Lancia" : "Usa", scritta = s => s.danni ? `${s.danni} <small>slot di ${s.liv}°</small>` : `${fa} <small>${x.rende ? "" : "slot "}di ${s.liv}°</small>`;
    return `<div class="tt-comandi"><button class="b pieno" type="button" data-tt="usa" data-liv="${primo.liv}"${spento}>${scritta(primo)}</button></div>
      ${altri.length ? `<div class="tt-altri"><span>${x.rende ? "Oppure" : "Con uno slot più alto"}</span>${altri.map(s => `<button class="b" type="button" data-tt="usa" data-liv="${s.liv}"${spento} aria-label="${fa} con uno slot di ${s.liv}° livello">${s.liv}°${s.danni ? ` <small>${s.danni}</small>` : ""}</button>`).join("")}</div>` : ""}`;
  }
  if (x.uso && x.uso.punti) {   /* una riserva a punti (Imposizione delle mani), o un privilegio «da 1 a 5 punti»: quanti, e su chi */
    const fin = tettoPunti(x.uso), n = Math.min(v.punti, fin), cura = /\bcura/i.test(x.testo), detti = unita(x.uso, n);
    return `<div class="tt-punti"><span class="passi"><button type="button" data-tt="meno" aria-label="${x.uso.cariche ? "Una carica in meno" : "Un punto in meno"}"${n <= 1 ? " disabled" : ""}>−</button><b class="n">${n}<span> ${detti}</span></b><button type="button" data-tt="piu" aria-label="${x.uso.cariche ? "Una carica in più" : "Un punto in più"}"${n >= fin ? " disabled" : ""}>+</button>${fin > 5 ? `<button type="button" data-tt="piu5" aria-label="Cinque punti in più"${n + 5 > fin ? " disabled" : ""}>+5</button>` : ""}</span></div>
      <div class="tt-comandi${cura ? " due" : ""}">${cura ? `<button class="b pieno" type="button" data-tt="usa">Su un compagno</button><button class="b" type="button" data-tt="usa" data-me="1">Su di me</button>` : `<button class="b pieno" type="button" data-tt="usa">Usa ${n} ${detti}</button>`}</div>`;
  }
  const costa = prezzo(x.uso);
  const fa = x.sposta ? "Sposta" : x.tipo === "incantesimo" || x.num ? "Lancia" : { azione: "Usa l'azione", bonus: "Usa l'azione bonus", reazione: "Usa la reazione" }[x.costo] || (x.uso ? "Usa" : "Fatto");
  return `<div class="tt-comandi"><button class="b pieno" type="button" data-tt="usa"${spento}>${fa}${costa ? ` <small>${costa}</small>` : ""}</button></div>`;
}

/* ---------- le parti della pagina ---------- */
/* titolo, quello che si può fare, e in fondo una riga sola con i nomi di ciò che per questo turno è andato: si apre e si legge lo stesso */
function parte(q, v, k, { nome = "", prima = [], destra = "", sotto = "", dopo = "" } = {}) {
  const s = q.parti.get(k); if (!s) return "";
  const via = r => r.poi && !fatta(v, r), perche = nota(k, q.p), righe = [], andate = [];
  s.voci.forEach(r => via(r) ? andate.push(r) : righe.push(riga(q, v, r)));
  s.gruppi.forEach(g => g.voci.every(via) ? andate.push(...g.voci) : righe.push(insieme(q, v, g)));
  if (andate.length) { const id = `no-${k}`, su = v.gruppi.has(id), motivi = [...new Set(andate.map(r => r.spenta))];
    righe.push(`<li>${gruppo({ nomi: andate.map(r => r.nome), nota: perche || motivi.length > 1 ? "" : motivi[0] }, { att: `data-tt="andate" data-id="${id}"`, su, cl: " andate", dentro: `<ul>${su ? andate.map(r => riga(q, v, r, !perche)).join("") : ""}</ul>` })}</li>`); }
  return `<section data-mk="t-${k}"><header><h2>${nome || s.titolo}</h2>${destra || (perche ? `<span class="tt-nota">${perche}</span>` : "")}</header>${sotto}<ul>${prima.join("")}${righe.join("")}</ul>${dopo}</section>`;
}
/* gli incantesimi e le azioni di tutti: chiusi dicono i nomi, si aprono lì */
function insieme(q, v, g) {
  const su = gruppoAperto(g.id), dentro = su ? `<ul>${g.voci.map(r => riga(q, v, r)).join("")}${g.vai ? `<li><button type="button" class="riga tutti-i" data-vai="${g.vai}"><span>Tutti gli incantesimi</span>${FR}</button></li>` : ""}</ul>` : "";
  return `<li>${gruppo(g, { att: `data-tt="gruppo" data-id="${esc(g.id)}"`, su, dentro })}</li>`;
}
/* un'arma si tocca ogni volta che si attacca. Finiti gli attacchi resta lì con i suoi numeri: i danni dell'ultimo colpo si tirano dopo averlo segnato */
function conArma(q, w) {
  const { p, mio } = q, a = q.armi.get(w.wid) || { nome: w.nome, tipo: w.tipoDanni, anche: [], colpire: sg(w.colpire), danni: w.danni }, m = w.munizione, senza = m && m.n <= 0;
  const spento = !p.stato.azione ? "Gli attacchi di questo turno sono finiti" : senza ? `${m.nome}: finite` : "", su = p.attivo && p.attivo.su && !p.attivo.caduto && /^\+/.test(w.piu) ? ` su ${p.attivo.su}` : "";
  return `<li>${arma(q, a, { cl: mio && spento ? " spenta" : "", piu: m ? [senza ? `${m.nome.toLowerCase()} finite` : `${m.n}\u00a0${m.nome.toLowerCase()}`] : [], oro: w.piu ? w.piu + su : "",
    att: mio ? `data-tt="colpo" data-id="${esc(w.wid)}" aria-label="Attacco fatto con ${esc(a.nome)}"${spento ? ` disabled data-perche="${esc(spento)}"` : ""}` : "" })}</li>`;
}
function attacchi(q, v) {
  const { p, mio } = q, { fatti, tot, segnati } = p.attacchi, s = q.parti.get("attacchi"), numeri = p.armi.length || s.voci.some(r => r.num);
  const losanga = i => { const on = segnati.includes(i); return `<button class="pip${on ? " on" : ""}" type="button" data-tt="conto" data-i="${i}" data-n="${on ? -1 : 1}" aria-label="${on ? "Attacco fatto: tocca per riaverlo" : "Attacco da fare: tocca per segnarlo"}"><i></i></button>`; };
  const resta = tot - fatti, conto = mio && tot ? `<p class="conto-a">${!resta ? "Attacchi finiti" : `${resta} ${resta === 1 ? "attacco" : "attacchi"}${fatti ? resta === 1 ? " rimasto" : " rimasti" : ""}`}<span class="los pips">${Array.from({ length: tot }, (_, i) => losanga(i)).join("")}</span></p>` : !mio && tot > 1 ? `<p class="conto-a">${tot} attacchi</p>` : "";
  const impetuosa = mio && p.impetuosa ? `<button class="b impetuosa" type="button" data-tt="impetuosa">${medaglio("fulmine", colore(q.C), { piatto: true })}<span>Azione impetuosa<small>un'altra azione in questo turno</small></span></button>` : "";
  return parte(q, v, "attacchi", { prima: p.armi.map(w => conArma(q, w)), destra: conto, sotto: numeri ? `<div class="colonne"><span>colpire</span><span>danni</span></div>` : "",
    dopo: (mio && !fatti && p.armi.length ? `<p class="poco tt-come">${invito("Tocca")} l'arma ogni volta che attacchi.</p>` : "") + impetuosa });
}
/* le condizioni che contano adesso, e la concentrazione in corso */
const avvisi = p => p.avvisi.length ? `<ul class="tt-avvisi">${p.avvisi.map(a => `<li><b>${esc(a.nome)}</b> ${esc(conUnita(a.testo))}</li>`).join("")}</ul>` : "";
const inCorso = ({ C, p }) => p.attivo ? `<div class="conc-banner">${medaglio(figuraIncantesimo({ n: p.attivo.nome, t: p.attivo.testo }), colore(C), { piatto: true })}<span><b>${esc(p.attivo.nome)}</b><small>${esc([p.attivo.su ? `su ${p.attivo.su}` : "", "concentrazione"].filter(Boolean).join(", "))}</small></span><button class="b piccolo" type="button" data-tt="termina">Termina</button></div>` : "";
/* l'ultima cosa segnata, con «Annulla»: resta in vista anche scorrendo */
const ultimo = v => { const u = v.fatti[v.fatti.length - 1], nuovo = v.appena; v.appena = false; return u ? `<p class="tt-ultimo${nuovo ? " nuovo" : ""}" role="status"><span>${esc(u.nome)}</span><button class="b piccolo" type="button" data-tt="annulla">Annulla</button></p>` : ""; };
/* sul telefono una sotto l'altra, sul computer in due colonne */
const colonne = (a, b) => suComputer() ? `<div class="mosse due-m"><div>${a}</div><div>${b}</div></div>` : `<div class="mosse">${a}${b}</div>`;

/** Che cosa può fare pg nel suo turno. "" se la scheda non c'è (chi gioca «a mano»). */
export function htmlPossibilita(pg, scontro) {
  SC = scontro; const d = dati(pg.id); if (!d) return "";
  const chiave = `${pg.id}|${chiaveTurno(SC)}`; if (!T || T.chiave !== chiave) T = nuova(pg, chiave);
  inPagina = T; if (Q) delete Q.per[pg.id];
  const pagina = dentro => `<div class="tt" data-mk="tt-${esc(pg.id)}">${dentro}</div>`;
  if (d.morte && d.morte.stato !== "in-piedi") return pagina(ultimo(T) + htmlATerra(pg, d.morte));
  const q = quadro(T, true), { p } = q, di = (k, x) => parte(q, T, k, x);
  /* pronta sotto gli attacchi, l'Azione impetuosa non si ripete più in basso */
  if (p.impetuosa && q.parti.has("quando")) { const s = q.parti.get("quando"), voci = s.voci.filter(r => r.id !== "impetuosa"); voci.length ? q.parti.set("quando", { ...s, voci }) : q.parti.delete("quando"); }
  /* ciò che si spende in un turno: una losanga, che toccata si riempie come tutte le altre. Accanto, quanto ci si muove */
  const g = (k, nome, segni) => { const libera = segni.includes(0); return `<button type="button"${libera ? "" : ` class="usato"`} data-tt="${k}" aria-pressed="${!libera}" aria-label="${nome}: ${libera ? "libera, tocca per segnarla usata" : "usata, tocca per riaverla"}">${los(k, segni.length, segni.flatMap((s, i) => s ? [i] : []), { ferme: true })}<span>${nome}</span></button>`; };
  const m = p.movimento, movimento = `<div><span class="n">${esc(m.metri.replace(/ m$/, ""))}<span class="u">m</span></span><span>Movimento</span></div>`;
  if (p.fermo) return pagina(`${avvisi(p)}${inCorso(q)}${ultimo(T)}<p class="tt-fermo">In questo turno non puoi fare niente: passa il turno.</p>`);
  return pagina(`<div class="tt-capo"><div class="fatti del-turno" style="--n:4">${g("azione", "Azione", p.stato.segni)}${g("bonus", "Bonus", [+!p.stato.bonus])}${g("reazione", "Reazione", [+!p.stato.reazione])}${movimento}</div>${m.nota ? `<p class="poco">Movimento: ${esc(m.nota.replaceAll(" · ", ", "))}</p>` : ""}${rigaSlot(q.S, q.slot)}</div>
    ${avvisi(p)}${inCorso(q)}${ultimo(T)}${colonne(di("prima") + attacchi(q, T) + di("colpisci") + di("bonus"), di("azione") + di("reazione") + di("quando"))}`);
}
/** Quando non tocca a me: la reazione adesso, e il prossimo turno da leggere. miei: i miei personaggi in campo; scheda: quale si sta guardando, e la
    pagina parla di quello. All'altro si passa dal selettore, come toccando il suo stendardo. */
export function htmlAttesa(miei, scontro, scheda) {
  SC = scontro; const lista = miei.filter(x => dati(x.id)); if (!lista.length) return "";
  const pg = lista.find(x => x.id === scheda) || lista[0], d = dati(pg.id);
  if (!Q || Q.chiave !== SC.id) Q = { chiave: SC.id, per: {} };
  const v = inPagina = Q.per[pg.id] || (Q.per[pg.id] = nuova(pg, "attesa")), chi = lista.length > 1 ? scelta(k => `data-passa="${esc(k)}"`, lista.map(x => [x.id, esc(x.nome)]), pg.id) : "";
  if (d.morte && d.morte.stato !== "in-piedi") return `<div class="tt attesa">${chi}<p class="tt-fermo">${esc(pg.nome)} è a terra: finché non recupera punti ferita non può fare niente.</p></div>`;
  const q = quadro(v, false), di = (k, x) => parte(q, v, k, x), pronta = !q.p.stato.reazione ? {} : { destra: `<span class="tt-nota pronta">Disponibile</span>` };
  /* prima ciò che si può fare adesso, poi il proprio turno con ogni cosa nello stesso posto di quando tocca a lui */
  return `<div class="tt attesa" data-mk="tt-${esc(pg.id)}">${chi}${avvisi(q.p)}${inCorso(q)}${ultimo(v)}${colonne(di("reazione", pronta), di("quando"))}
    <h2 class="tt-poi">Nel tuo turno</h2>${colonne(di("prima") + attacchi(q, v) + di("colpisci") + di("bonus"), di("azione"))}</div>`;
}

/* ---------- i tocchi ---------- */
export const clicPossibilita = b => clic(b, inPagina);
/* fa una cosa sulla scheda e tiene com'era prima: è ciò che «Annulla» rimette */
function esegui(v, nome, fn, voce = null) {
  const id = v.pg.id, copia = () => JSON.parse(JSON.stringify(stato(id) || {})), prima = copia();
  fn(id); const d = differenze(prima, copia());
  if (d) { v.fatti.push({ id: voce, nome, ...d }); v.appena = true; }
  v.aperta = null; senzaScelte(v); vibra([30]); ridisegna();
}
/* aperta in fondo allo schermo, una riga si porta su quanto basta: il suo pulsante non resta sotto al menu */
const inVista = () => { const r = document.querySelector("#vistaScontro .tt-voce.su"); if (r) r.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); };
const scrivi = (id, campi) => modifica(id, St => { Object.assign(St, campi); });

function clic(b, v) {
  if (!v) return;
  const ds = b.dataset, ch = chiaveTurno(SC), id = v.pg.id, per = dati(id).perAzione, ora = segnoReazione(SC, id);
  switch (ds.tt) {
    case "apri": v.aperta = v.aperta === ds.id ? null : ds.id; senzaScelte(v); ridisegna(); return v.aperta ? inVista() : undefined;
    case "gruppo": apriGruppo(ds.id); break;
    case "andate": v.gruppi.has(ds.id) ? v.gruppi.delete(ds.id) : v.gruppi.add(ds.id); break;
    case "su": v.su = ds.id; break;
    case "arma": v.arma = ds.id; break;
    case "dado": v.dado = +ds.n; break;
    case "meno": v.punti = Math.max(1, v.punti - 1); break;
    case "piu": case "piu5": v.punti = Math.min(tettoPunti(trova(conta(v.pg), v.aperta).uso), v.punti + (ds.tt === "piu5" ? 5 : 1)); break;
    /* i gettoni: un tocco per segnarli usati o per riaverli (il master concede un'eccezione) */
    case "azione": return esegui(v, "Azione", k => modifica(k, St => { St.az = giraAzione(St.az, ch); }));
    case "bonus": return esegui(v, "Azione bonus", k => modifica(k, St => { St.az = giraBonus(St.az, ch); }));
    case "reazione": return esegui(v, "Reazione", k => modifica(k, St => { St.reazione = reazioneLibera(St.reazione, SC, id) ? ora : null; }));
    case "conto": return esegui(v, +ds.n > 0 ? "Un attacco fatto" : "Un attacco di nuovo da fare", k => modifica(k, St => { St.az = toccaAttacco(St.az, ch, per, +ds.i); }));
    case "colpo": { const a = conta(v.pg).armi.find(x => x.wid === ds.id); if (!a) return;
      return esegui(v, `Attacco: ${a.nome}`, k => { munizione(k, a.wid); modifica(k, St => { St.az = conAttacco(St.az, ch, per); }); }); }
    case "impetuosa": return esegui(v, "Azione impetuosa: un'altra azione", k => modifica(k, St => { St.ai = (St.ai || 0) + 1; St.az = conImpetuosa(St.az, ch); }), "impetuosa");
    case "termina": return esegui(v, `Concentrazione finita: ${conta(v.pg).attivo.nome}`, k => scrivi(k, { conc: "", effetto: null }));
    case "cura": { const x = trova(conta(v.pg), v.aperta), n = v.dado + x.piu; if (!v.dado) return;
      return esegui(v, `${x.nome}: +${n} PF`, k => { cura(k, n, v.pg.nome); scrivi(k, usa(stato(k), x, { chiave: ch })); }, x.id); }
    case "usa": {
      const x = trova(conta(v.pg), v.aperta); if (!x || !x.disponibile) return;
      const liv = +ds.liv || 0, quanto = x.uso ? Math.min(v.punti, tettoPunti(x.uso)) : 1, c = suChi(v), w = qualeArma(v);
      const dove = x.vuole === "bersaglio" && c ? { bersaglio: c.id, nome: c.nome, scontro: SC.id } : x.vuole === "arma" && w ? { arma: w.wid, nome: w.n } : {};
      const nome = [x.nome + (dove.nome ? ` su ${dove.nome}` : ""), x.rende ? `slot di\u00a0${liv}° recuperato` : liv ? `slot\u00a0di\u00a0${liv}°` : "", x.uso && x.uso.punti ? (ds.me ? `+${quanto} PF` : `${quanto} ${unita(x.uso, quanto)}`) : ""].filter(Boolean).join("\u00a0· ");   // se va a capo, il puntino resta in fondo alla riga
      if (x.costo === "reazione") toast("Reazione segnata: dillo al master", 4000);
      return esegui(v, nome, k => { if (ds.me) cura(k, quanto, v.pg.nome); scrivi(k, usa(stato(k), x, { chiave: ch, liv, dove, quanto, ora })); if (x.consuma) consuma(k, x.consuma); }, x.id);
    }
    case "annulla": { const u = v.fatti.pop(); if (!u) return;
      modifica(id, St => { Object.assign(St, annulla(St, u)); }); toast("Annullato", 2500); vibra([20]); break; }
    default: return;
  }
  ridisegna();
}
