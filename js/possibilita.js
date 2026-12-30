/* La pagina «Tocca a te» dello scontro leggero: tutto ciò che può fare chi sta giocando, nell'ordine in cui si gioca un turno.
   Che cosa va fatto PRIMA di attaccare (il Marchio del cacciatore…), gli attacchi con i loro numeri, che cosa si aggiunge
   quando si colpisce, le azioni bonus, poi il resto.

   I dadi si tirano al tavolo. Qui un tocco segna ciò che si spende (azione, slot, usi, munizioni, concentrazione) e lo scrive
   sulla scheda; «Annulla» rimette tutto com'era. Che cosa si può fare lo decide js/regole/possibilita.js (funzioni pure, provate).

   Quando non è il proprio turno la stessa pagina si apre in una finestra: si usano le reazioni e si prepara il turno dopo.
   Sul computer non serve la finestra: sta già nella pagina, accanto all'ordine dei turni. */
import { possibilita, usa, conAttacco, toccaAttacco, differenze, annulla, daAprire, restaDaFare, tettoPunti, prezzo, spendeAnche } from "./regole/possibilita.js";
import { chiaveTurno, reazioneLibera, segnoReazione, giraAzione, giraBonus, conImpetuosa } from "./regole/turno.js";
import { htmlATerra, bersagliGiocatore } from "./attacco.js";
import { finestra, tastierino, vibra } from "./passi.js";
import { opzioni } from "./campagna.js";
import { icona } from "./icone.js";
import { sg } from "./regole/base.js";
import { livelloDi } from "./regole/magia.js";
import { nelloScontro } from "./regole/effetti.js";
import { cariche } from "./regole/testo.js";
import { suComputer } from "./schermo.js";

const CAR = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };
/* i punti che si spendono, detti in breve: «3 punti», «2 ki» */
const unita = (uso, n) => uso.k === "ki" ? "ki" : uso.cariche ? (n === 1 ? "carica" : "cariche") : n === 1 ? "punto" : "punti";
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const attr = t => esc(t).replace(/"/g, "&quot;");

let SC = null, dati = () => null, stato = () => null, modifica = () => {}, munizione = () => null, cura = () => null, consuma = () => {}, toast = () => {}, ridisegna = () => {};
let T = null;   // la pagina del mio turno: che cosa è aperto, su chi, che cosa è già stato segnato
let F = null;   // la finestra di quando non tocca a me (telefono)
let Q = null;   // la stessa cosa sul computer, dentro la pagina: { chiave: lo scontro, per: { personaggio: pagina } }
let inPagina = null;   // quale (il mio turno o l'attesa) sta nella pagina adesso: i tocchi sono per lei

export function avviaPossibilita({ datiAttacco, statoScheda, modificaScheda, usaMunizione, curaPg, consumaOggetto, avvisa, aggiorna }) {
  dati = nelTurnoDi(datiAttacco); stato = statoScheda; modifica = modificaScheda; munizione = usaMunizione; cura = curaPg; consuma = consumaOggetto; toast = avvisa; ridisegna = aggiorna;
  T = F = Q = inPagina = null;
}
/* i dati di chi gioca, con gli effetti visti dallo scontro in corso: il Marchio messo in quello di prima non è su nessuno */
const nelTurnoDi = da => k => { const d = da(k); return d && { ...d, effetto: nelloScontro(d.effetto, SC && SC.id) }; };
/* v: ciò che è aperto o scelto in una pagina. Dura quanto il turno (o quanto la finestra) */
const nuova = (pg, chiave) => ({ pg, chiave, aperta: undefined, gruppi: new Set(), su: null, arma: null, punti: 1, dado: null, fatti: [] });
const senzaScelte = v => Object.assign(v, { su: null, arma: null, punti: 1, dado: null });

const conta = pg => { const d = dati(pg.id); return possibilita(d, { chiave: chiaveTurno(SC), reazione: reazioneLibera(d.reazione, SC, pg.id), vivi: bersagliGiocatore().map(c => c.id), pozioniBonus: opzioni().pozioniBonus }); };
const trova = (p, id) => [p.prima, p.colpisci, p.incantesimi, p.altri, p.bonus, p.azioni, p.reazioni, p.sempre, p.manovre].flat().find(x => x.id === id);

/* ---------- una voce ---------- */
/* losanghe piccole, solo da guardare. Come sulla scheda: vuote = disponibili, piene = usate */
const pips = (restano, max, detto) => `<span class="pips-slot" role="img" aria-label="${detto}">${Array.from({ length: max }, (_, i) => `<i${i < restano ? "" : ' class="pieno"'}></i>`).join("")}</span>`;
/* quanto ne resta, accanto al nome: gli slot del livello con cui si lancerebbe, gli usi, i punti */
function quanto(x) {
  if (x.slot) { const s = x.slot.find(s => s.liberi > 0) || x.slot[0]; return s ? `<span class="tt-dx"><small>${s.liv}°</small>${pips(s.liberi, s.max, `${s.liberi} slot liberi su ${s.max} di ${s.liv}° livello`)}</span>` : ""; }
  const u = x.uso; if (!u) return "";
  if (u.cariche) return u.max > 6 ? `<span class="tt-dx num">${u.restano}<small>/${u.max}</small></span>` : `<span class="tt-dx">${pips(u.restano, u.max, cariche(u.restano, u.max))}</span>`;
  if (u.tetto) return `<span class="tt-dx num">${u.costo}–${u.tetto} <small>${unita(u, u.tetto)}</small></span>`;
  if (prezzo(u) && !u.una) return `<span class="tt-dx num">${u.costo} <small>${unita(u, u.costo)}</small></span>`;
  return u.punti || u.max > 6 ? `<span class="tt-dx num">${u.restano}<small>/${u.max}</small></span>` : `<span class="tt-dx">${pips(u.restano, u.max, `${u.restano} su ${u.max}`)}</span>`;
}
/* i numeri di un attacco: per colpire (o la CD) e i danni */
const numeri = n => `<span class="tt-num"><b class="oro">${n.colpire != null ? sg(n.colpire) : `CD ${n.cd}`}</b>${n.colpire == null && n.ts ? `<em>${CAR[n.ts] || ""}</em>` : ""}${n.danni ? `<b>${n.danni}</b>` : ""}<em>${esc(n.tipoDanni)}${n.raggi > 1 ? ` · ${n.raggi} raggi` : ""}${n.meta ? " · metà se riesce" : ""}</em></span>`;

const spenta = x => x.segna && !x.disponibile;
function voce(x, v, puo, motivo = true) {
  const su = v.aperta === x.id, fatta = v.fatti.some(f => f.id === x.id), no = spenta(x) && !fatta;
  const sotto = (x.num ? numeri(x.num) : "") + (fatta ? `<small class="tt-si">${icona("fatto")}Fatto in questo turno</small>` : no && motivo ? `<small class="tt-no">${esc(x.perche)}</small>` : !x.num && !su && x.testo ? `<small class="tt-uno">${esc(x.testo)}</small>` : "");
  return `<div class="tt-voce${su ? " su" : ""}${no ? " spenta" : ""}">
    <button class="tt-riga" type="button" data-tt="apri" data-id="${x.id}" aria-expanded="${su}"><span class="riga-t"><b>${esc(x.nome)}</b>${sotto}</span>${quanto(x)}${icona("giu", "tt-giu")}</button>
    ${su ? `<div class="tt-corpo">${corpo(x, v, puo)}</div>` : ""}</div>`;
}
function corpo(x, v, puo) {
  const dett = [x.tipo === "incantesimo" && !x.sposta ? livelloDi(x) : "", x.conc ? "concentrazione" : "",
    x.slot && x.uso ? x.uso.restano === 1 ? "resta 1 uso" : `restano ${x.uso.restano} usi` : "", spendeAnche(x.uso), x.di, x.uso && x.uso.cariche ? `costa ${prezzo(x.uso)}` : "", x.nota].filter(Boolean).join(" · ");
  /* l'attacco di opportunità si fa nel turno di un altro: i numeri delle armi da mischia servono lì, senza cercarli */
  const mischia = x.id === "opportunita" ? conta(v.pg).armi.filter(a => !a.distanza).map(a => `<div class="tt-breve"><b>${esc(a.nome)}</b><span class="tt-num"><b class="oro">${sg(a.colpire)}</b>${a.danni ? `<b>${a.danni}</b>` : ""}<em>${esc(a.tipoDanni)}${/^\+/.test(a.piu) ? ` ${esc(a.piu)}` : ""}</em></span></div>`).join("") : "";
  return (x.testo ? `<p>${esc(x.testo)}</p>` : "") + (dett ? `<p class="tt-dett">${esc(dett)}</p>` : "") + mischia
    + (x.interrompe && x.disponibile ? `<p class="tt-attento">Finisce la concentrazione su ${esc(x.interrompe)}.</p>` : "")
    + (!(x.segna || x.apre) || !x.disponibile ? "" : puo(x) ? scelte(x, v) + comandi(x, v) : `<p class="tt-dett">Si fa nel tuo turno.</p>`);
}
/* con un solo nemico in piedi il bersaglio è lui */
const suChi = v => { const b = bersagliGiocatore(); return b.find(c => c.id === v.su) || (b.length === 1 ? b[0] : null); };
const armiDi = v => dati(v.pg.id).attacchi.filter(a => !a.magic);
const qualeArma = v => { const a = armiDi(v); return a.find(w => w.wid === v.arma) || (a.length === 1 ? a[0] : null); };
function scelte(x, v) {
  const chip = (tt, id, nome, on, sotto = "") => `<button class="chip${on ? " on" : ""}" type="button" data-tt="${tt}" data-id="${attr(id)}" aria-pressed="${on}">${esc(nome)}${sotto ? `<small>${esc(sotto)}</small>` : ""}</button>`;
  if (x.vuole === "bersaglio") {
    const b = bersagliGiocatore(), su = suChi(v);
    return b.length ? `<p class="tt-chiedi">Su chi?</p><div class="chips">${b.map(c => chip("su", c.id, c.nome, su === c, c.ferite === "illeso" ? "" : c.ferite)).join("")}</div>` : "";
  }
  if (x.vuole === "arma") { const a = armiDi(v), una = qualeArma(v); return a.length ? `<p class="tt-chiedi">Quale arma?</p><div class="chips">${a.map(w => chip("arma", w.wid, w.n, una === w)).join("")}</div>` : ""; }
  return "";
}
function comandi(x, v) {
  if (x.apre) return `<div class="tt-comandi"><button class="btn up" type="button" data-at="oggetto">Scegli l'oggetto</button></div>`;
  const manca = x.vuole === "bersaglio" && bersagliGiocatore().length && !suChi(v) ? "Scegli prima su chi" : x.vuole === "arma" && armiDi(v).length && !qualeArma(v) ? "Scegli prima l'arma" : "";
  const spento = manca ? ` disabled data-perche="${manca}"` : "";
  if (x.cura) {   /* si tira il dado al tavolo e si tocca il numero uscito */
    const tot = v.dado ? v.dado + x.piu : 0;
    return `<p class="tt-chiedi">Che cosa è uscito sul d${x.dado}? Poi si aggiunge ${x.piu}.</p>${tastierino(x.dado, v.dado, `data-tt="dado" data-n`)}
      <div class="tt-comandi"><button class="btn up" type="button" data-tt="cura"${tot ? "" : ` disabled data-perche="Scegli prima il numero uscito sul dado"`}>${tot ? `Recupera ${tot} PF` : "Recupera"}</button></div>`;
  }
  if (x.slot || x.rende) {
    const lista = x.slot || x.rende, liberi = x.rende ? lista : lista.filter(s => s.liberi > 0), [primo, ...altri] = liberi;
    const fa = x.rende ? "Recupera uno slot" : x.tipo === "incantesimo" ? "Lancia" : "Usa", scritta = s => s.danni ? `${s.danni} <small>slot di ${s.liv}°</small>` : `${fa} <small>${x.rende ? "" : "slot "}di ${s.liv}°</small>`;
    return `<div class="tt-comandi"><button class="btn up" type="button" data-tt="usa" data-liv="${primo.liv}"${spento}>${scritta(primo)}</button></div>
      ${altri.length ? `<div class="tt-altri"><span>${x.rende ? "Oppure" : "Con uno slot più alto"}</span>${altri.map(s => `<button class="btn gold" type="button" data-tt="usa" data-liv="${s.liv}"${spento} aria-label="${fa} con uno slot di ${s.liv}° livello">${s.liv}°${s.danni ? ` <small>${s.danni}</small>` : ""}</button>`).join("")}</div>` : ""}`;
  }
  if (x.uso && x.uso.punti) {   /* una riserva a punti (Imposizione delle mani), o un privilegio «da 1 a 5 punti»: quanti, e su chi */
    const fin = tettoPunti(x.uso), n = Math.min(v.punti, fin), cura = /\bcura/i.test(x.testo), detti = unita(x.uso, n);
    return `<div class="tt-punti"><button class="btn step" type="button" data-tt="meno" aria-label="${x.uso.cariche ? "Una carica in meno" : "Un punto in meno"}"${n <= 1 ? " disabled" : ""}>−</button><output><b>${n}</b> ${detti}</output><button class="btn step" type="button" data-tt="piu" aria-label="${x.uso.cariche ? "Una carica in più" : "Un punto in più"}"${n >= fin ? " disabled" : ""}>+</button>${fin > 5 ? `<button class="btn step" type="button" data-tt="piu5" aria-label="Cinque punti in più"${n + 5 > fin ? " disabled" : ""}>+5</button>` : ""}</div>
      <div class="tt-comandi${cura ? " due" : ""}">${cura ? `<button class="btn up" type="button" data-tt="usa">Su un compagno</button><button class="btn gold" type="button" data-tt="usa" data-me="1">Su di me</button>` : `<button class="btn up" type="button" data-tt="usa">Usa ${n} ${detti}</button>`}</div>`;
  }
  const costa = prezzo(x.uso);
  const fa = x.sposta ? "Sposta" : x.tipo === "incantesimo" || x.num ? "Lancia" : { azione: "Usa l'azione", bonus: "Usa l'azione bonus", reazione: "Usa la reazione" }[x.costo] || (x.uso ? "Usa" : "Fatto");
  return `<div class="tt-comandi"><button class="btn up" type="button" data-tt="usa"${spento}>${fa}${costa ? ` <small>${costa}</small>` : ""}</button></div>`;
}

/* ---------- le sezioni ---------- */
const sez = (titolo, nota, dentro, classe = "") => dentro ? `<div class="tt-sez${classe}"><h3 class="sez">${titolo}${nota ? ` <span>${nota}</span>` : ""}</h3><div class="carta lista tt-lista">${dentro}</div></div>` : "";
/* il resto sta chiuso, con i nomi in vista: si apre con un tocco. parti: [[titoletto, voci], …] */
function gruppo(v, id, titolo, parti, puo, nota = "") {
  const voci = parti.flatMap(p => p[1]); if (!voci.length) return "";
  const su = v.gruppi.has(id);
  return `<div class="tt-gruppo${su ? " su" : ""}"><button class="tt-riga" type="button" data-tt="gruppo" data-id="${id}" aria-expanded="${su}"><span class="riga-t"><b>${titolo}</b><small class="tt-uno">${nota || esc(voci.map(x => x.nome).join(", "))}</small></span><span class="tt-dx num">${voci.length}</span>${icona("giu", "tt-giu")}</button>
    ${su ? `<div class="tt-dentro">${parti.filter(p => p[1].length).map(([tit, l]) => (tit ? `<h4>${tit}</h4>` : "") + l.map(x => voce(x, v, puo, false)).join("")).join("")}</div>` : ""}</div>`;
}
function arma(a, p, puo) {
  const m = a.munizione, senza = m && m.n <= 0, spento = !p.stato.azione ? "Gli attacchi di questo turno sono finiti" : senza ? `${m.nome}: finite` : "";
  const piu = a.piu ? `${a.piu}${p.attivo && p.attivo.su && !p.attivo.caduto && /^\+/.test(a.piu) ? ` su ${p.attivo.su}` : ""}` : "";
  return `<div class="tt-arma"><span class="riga-t"><b>${esc(a.nome)}</b><span class="tt-num"><b class="oro">${sg(a.colpire)}</b>${a.danni ? `<b>${a.danni}</b>` : ""}<em>${esc(a.tipoDanni)}</em></span>
      ${piu ? `<small class="tt-piu">${esc(piu)}</small>` : ""}${m ? `<small${senza ? ' class="tt-no"' : ""}>${esc(m.nome)}: ${m.n}</small>` : a.nota ? `<small>${esc(a.nota)}</small>` : ""}</span>
    ${puo ? `<button class="btn gold" type="button" data-tt="colpo" data-id="${attr(a.wid)}" aria-label="Attacco fatto con ${attr(a.nome)}"${spento ? ` disabled data-perche="${attr(spento)}"` : ""}>Fatto</button>` : ""}</div>`;
}
const cd = p => p.magia.map(m => `${p.magia.length > 1 ? `${esc(m.nome)}: ` : ""}CD ${m.cd}, per colpire ${sg(m.colpire)}`).join(" · ");
/* le condizioni che contano adesso, il movimento, la concentrazione in corso */
const avvisi = p => p.avvisi.length ? `<ul class="tt-avvisi">${p.avvisi.map(a => `<li><b>${esc(a.nome)}</b> ${esc(a.testo)}</li>`).join("")}</ul>` : "";
const inCorso = p => p.attivo ? `<div class="conc-banner vetro"><span class="icona">${icona("magia")}</span><span class="riga-t"><b>${esc(p.attivo.nome)}</b><small>${esc([p.attivo.su ? `su ${p.attivo.su}` : "", "concentrazione"].filter(Boolean).join(" · "))}</small></span><button class="bv piccolo" type="button" data-tt="termina">Termina</button></div>` : "";

/* nelle sezioni sta ciò che si può fare adesso (o che si è appena fatto); il resto si raccoglie in fondo, in «Non adesso», con il perché.
   Torna due pezzi: la sequenza dell'attacco, e il resto del turno. Sul telefono uno sotto l'altro, sul computer due colonne (se c'è posto). */
function sezioni(p, v, puo, mio) {
  const adesso = lista => lista.filter(x => !spenta(x) || v.fatti.some(f => f.id === x.id));
  const l = lista => adesso(lista).map(x => voce(x, v, puo)).join(""), { fatti, tot, segnati } = p.attacchi, finiti = !p.stato.azione;
  const no = [p.prima, p.incantesimi, p.manovre, p.colpisci, p.bonus, p.altri, p.azioni, ...(mio ? [p.reazioni, p.sempre] : [])].flat().filter(x => !adesso([x]).length), motivi = [...new Set(no.map(x => x.perche))];
  const notaPrima = finiti ? "vale dal prossimo turno" : p.prima.some(x => x.costo === "bonus" && x.disponibile) ? "azione bonus" : "";
  const conto = mio && tot ? `<span class="pips" aria-label="${fatti} attacchi fatti su ${tot}">${Array.from({ length: tot }, (_, i) => `<button class="pip${segnati.includes(i) ? " on" : ""}" type="button" data-tt="conto" data-i="${i}" data-n="${segnati.includes(i) ? -1 : 1}" aria-label="${segnati.includes(i) ? "Attacco fatto: tocca per riaverlo" : "Attacco da fare: tocca per segnarlo"}"></button>`).join("")}</span>` : "";
  const notaAtt = !mio ? (tot > 1 ? `${tot} attacchi` : "") : finiti ? `${conto} finiti` : `${conto} ${fatti} di ${tot}`;
  const proprie = adesso(p.azioni).filter(x => x.tipo !== "comune"), comuni = adesso(p.azioni).filter(x => x.tipo === "comune");
  const impetuosa = mio && p.impetuosa ? `<button class="btn impetuosa pronta" type="button" data-tt="impetuosa">Azione impetuosa<small>un'altra azione in questo turno · ${p.impetuosa.restano === 1 ? "1 uso" : `${p.impetuosa.restano} usi`}</small></button>` : "";
  return [sez("Prima di attaccare", notaPrima, l(p.prima), mio && !finiti ? " tt-evidenza" : "")
    + sez("Attacchi", notaAtt, p.armi.map(a => arma(a, p, mio)).join("") + l(p.incantesimi) + l(p.manovre)) + impetuosa
    + sez("Quando colpisci", "", l(p.colpisci)),
    sez("Azione bonus", "", l(p.bonus))
    + `<div class="tt-sez tt-resto"><h3 class="sez solo-grande">Il resto del turno</h3><div class="carta lista tt-lista">${gruppo(v, "azione", "Altro con l'azione", [[`Incantesimi <span>${cd(p)}</span>`, adesso(p.altri)], ["Privilegi e oggetti", proprie], ["Le azioni di tutti", comuni]], puo)}${mio ? gruppo(v, "reazioni", "Reazioni", [["", adesso(p.reazioni)]], puo) + gruppo(v, "sempre", "Quando vuoi", [["", adesso(p.sempre)]], puo) : ""}${gruppo(v, "no", "Non adesso", motivi.map(m => [esc(m), no.filter(x => x.perche === m)]), puo, esc(motivi.join(" · ")))}</div></div>`];
}
const colonne = pezzi => `<div class="tt-corpi">${pezzi.map(x => `<div class="tt-col">${x}</div>`).join("")}</div>`;
/* in fondo, sempre a portata: l'ultima cosa segnata con «Annulla», la scheda e la fine del turno */
const ultimo = v => { const u = v.fatti[v.fatti.length - 1], nuovo = v.appena; v.appena = false; return u ? `<p class="tt-ultimo${nuovo ? " nuovo" : ""}" role="status"><span>${esc(u.nome)}</span><button class="btn link" type="button" data-tt="annulla">Annulla</button></p>` : ""; };
const fineTurno = (resta, passando, classe = "") => `<button class="btn rosso${classe}" type="button" data-az="fine"${passando ? ` disabled data-perche="Un attimo: sto passando il turno"` : ""}>Fine turno${resta.length ? `<small>${resta.length > 1 ? "restano" : "resta"}: ${resta.join(", ")}</small>` : ""}</button>`;
const fondo = (v, resta, passando) => `<div class="tt-fondo vetro">${ultimo(v)}<div class="tt-due"><button class="btn" type="button" data-az="scheda">${icona("scheda")}Scheda</button>
    ${fineTurno(resta, passando)}</div></div>`;
/* il computer non ha bisogno di un fondo: «Fine turno» sta in alto, accanto al titolo, e non si muove da lì; sotto, l'ultima cosa segnata
   (dentro la testa, così segnandone una le righe della pagina non scendono). Quando non resta più niente da fare il comando si accende */
const pagina = (testa, corpo, v, resta, passando) => suComputer()
  ? `<div class="tt"><header class="tt-testa">${testa}${fineTurno(resta, passando, ` tt-fine${resta.length ? "" : " pronta"}`)}${ultimo(v)}</header>${corpo}</div>`
  : `<div class="tt"><header class="tt-testa">${testa}</header>${corpo}</div>${fondo(v, resta, passando)}`;

/** La pagina del turno di pg. passando: il turno si sta già passando. "" se la scheda non c'è (chi gioca «a mano»). */
export function htmlPossibilita(pg, scontro, { passando = false } = {}) {
  SC = scontro; const d = dati(pg.id); if (!d) return "";
  const chiave = `${pg.id}|${chiaveTurno(SC)}`; if (!T || T.chiave !== chiave) T = nuova(pg, chiave);
  inPagina = T; if (Q) delete Q.per[pg.id];
  const titolo = `<h2>${esc(pg.nome)}, tocca a te</h2>`;
  if (d.morte && d.morte.stato !== "in-piedi") return pagina(titolo, htmlATerra(pg, d.morte), T, d.morte.stato === "a-terra" && d.morte.turno !== chiaveTurno(SC) ? ["tiro contro la morte"] : [], passando);
  const p = conta(pg); if (T.aperta === undefined) T.aperta = daAprire(p);
  const g = (k, nome, libera, piu = "") => `<button class="gettone${libera ? "" : " usato"}" type="button" data-tt="${k}" aria-pressed="${!libera}" aria-label="${nome}: ${libera ? "libera, tocca per segnarla usata" : "usata, tocca per riaverla"}">${nome}${piu}</button>`;
  return pagina(`${titolo}
      ${p.fermo ? "" : `<div class="gettoni">${g("azione", "Azione", p.stato.azione, p.stato.azioni > 1 ? ` <small>×${p.stato.azioni}</small>` : "")}${g("bonus", "Bonus", p.stato.bonus)}${g("reazione", "Reazione", p.stato.reazione)}</div>`}
      <p class="tt-mov">Movimento <b>${esc(p.movimento.metri)}</b>${p.movimento.nota ? ` · ${esc(p.movimento.nota)}` : ""}</p>`,
    `${avvisi(p)}${inCorso(p)}
    ${p.fermo ? `<p class="tt-fermo">In questo turno non puoi fare niente: passa il turno.</p>` : colonne(sezioni(p, T, () => true, true))}`, T, restaDaFare(p), passando);
}

/* ---------- la finestra, quando non tocca a me ---------- */
/** Sotto il pulsante che la apre: se la reazione c'è ancora (con più personaggi basta che ce l'abbia uno). */
export const notaPossibilita = (miei, scontro) => miei.some(x => { const d = dati(x.id); return d && reazioneLibera(d.reazione, scontro, x.id); })
  ? "le reazioni adesso, e il tuo prossimo turno" : "reazione già usata · il tuo prossimo turno";
export function apriPossibilita(miei, scontro) {
  SC = scontro; const lista = miei.filter(x => dati(x.id)); if (!lista.length) return;
  F = { ...nuova(lista[0], "finestra"), aperta: null, lista };
  F.f = finestra({ chiave: "possibilita", titolo: "Che cosa puoi fare", onChiudi: () => { F = null; },
    onClick: e => { const b = e.target.closest("[data-tt]"); if (b && !b.disabled) clic(b, F); } });
  disegnaFinestra();
}
/** Lo scontro è cambiato (o è cominciato il mio turno: chiudi): la finestra segue. */
export function aggiornaPossibilita(scontro, chiudi = false) {
  SC = scontro; if (!F || !F.f.aperta) return;
  if (chiudi || !SC || SC.stato !== "in corso") { const f = F.f; F = null; f.chiudi(true); } else disegnaFinestra(false);
}
/* quello che c'è nella finestra (telefono) e nella pagina (computer): con quale personaggio, che cosa si può adesso, che cosa poi */
const nonAdesso = x => x.costo === null || x.costo === "reazione";
function attesa(v) {
  const p = conta(v.pg), l = lista => lista.map(x => voce(x, v, nonAdesso)).join("");
  return {
    chi: v.lista.length > 1 ? `<div class="chips tt-chi">${v.lista.map(x => `<button class="chip${x.id === v.pg.id ? " on" : ""}" type="button" data-tt="chi" data-id="${x.id}" aria-pressed="${x.id === v.pg.id}">${esc(x.nome)}</button>`).join("")}</div>` : "",
    adesso: `${avvisi(p)}${inCorso(p)}${p.stato.reazione ? sez("Reazioni", "una per round", l(p.reazioni)) : `<p class="aiuto">Hai già usato la reazione: torna all'inizio del tuo prossimo turno.</p>`}${sez("Quando vuoi", "", l(p.sempre))}`,
    poi: [`<h2 class="tt-poi">Nel tuo turno</h2>`, ...sezioni(p, v, nonAdesso, false)].join(""),
  };
}
function disegnaFinestra(nuovo = true) {
  const a = attesa(F);
  F.f.mostra(`${a.chi}
    ${a.adesso}
    ${a.poi}
    <div class="fondo">${ultimo(F)}<button class="btn${F.fatti.length ? " up" : ""}" type="button" data-tt="chiudi">Chiudi</button></div>`, { nuovoPasso: nuovo });
}
/** Sul computer, quando non tocca a me: le reazioni e il prossimo turno stanno nella pagina. miei: i miei personaggi in campo.
    scheda: quale si sta guardando; la pagina parla di quello, e si passa all'altro dagli stemmi in alto. */
export function htmlAttesa(miei, scontro, scheda) {
  SC = scontro; const lista = miei.filter(x => dati(x.id)); if (!lista.length) return "";
  const pg = lista.find(x => x.id === scheda) || lista[0], d = dati(pg.id);
  if (!Q || Q.chiave !== SC.id) Q = { chiave: SC.id, per: {} };
  const v = Q.per[pg.id] || (Q.per[pg.id] = { ...nuova(pg, "pagina"), aperta: null });
  v.lista = lista; inPagina = v;
  const a = attesa(v), aTerra = d.morte && d.morte.stato !== "in-piedi";   // a terra: che cosa succede lo dicono i vitali, accanto
  return `<div class="tt tt-attesa">${aTerra ? `<p class="tt-fermo">${esc(pg.nome)} è a terra: finché non recupera punti ferita non può fare niente.</p>` : `${ultimo(v)}${colonne([`<h2 class="tt-poi">Adesso</h2>${a.adesso}`, a.poi])}`}</div>`;
}

/* ---------- i tocchi ---------- */
export const clicPossibilita = b => clic(b, inPagina);
/* fa una cosa sulla scheda e tiene com'era prima: è ciò che «Annulla» rimette */
function esegui(v, nome, fn, voce = null) {
  const id = v.pg.id, copia = () => JSON.parse(JSON.stringify(stato(id) || {})), prima = copia();
  fn(id); const d = differenze(prima, copia());
  if (d) { v.fatti.push({ id: voce, nome, ...d }); v.appena = true; }
  v.aperta = null; senzaScelte(v); vibra([30]); mostra(v);
}
const mostra = v => { if (v === F) disegnaFinestra(false); ridisegna(); };
const scrivi = (id, campi) => modifica(id, St => { Object.assign(St, campi); });

function clic(b, v) {
  if (!v) return;
  const ds = b.dataset, ch = chiaveTurno(SC), id = v.pg.id, per = dati(id).perAzione, ora = segnoReazione(SC, id);
  switch (ds.tt) {
    case "apri": v.aperta = v.aperta === ds.id ? null : ds.id; senzaScelte(v); break;
    case "gruppo": v.gruppi.has(ds.id) ? v.gruppi.delete(ds.id) : v.gruppi.add(ds.id); break;
    case "chi": Object.assign(v, nuova(v.lista.find(x => x.id === ds.id), v.chiave), { aperta: null }); break;
    case "chiudi": v.f.chiudi(); return;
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
    case "impetuosa": return esegui(v, "Azione impetuosa: un'altra azione", k => modifica(k, St => { St.ai = (St.ai || 0) + 1; St.az = conImpetuosa(St.az, ch); }));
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
  mostra(v);
}
