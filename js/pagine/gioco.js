/* Le pagine di chi gioca: Scheda, Azioni, Incantesimi, Abilità, Privilegi, Inventario, Note. Una sola versione per il telefono e per il computer: gli stessi
   pezzi (js/disegno/pezzi.js), che stanno in posti diversi (css/disposizione.css). Qui si scrive la pagina e basta: che cosa succede toccando
   sta in js/scheda.js, che passa la scheda aperta e i comandi con impostaGioco({…}).
     d: { tel } dove siamo · D: { C, S, X, via } la scheda di adesso */
import { AB, ABL, sg } from "../regole/base.js";
import { ABN } from "../regole/abilita.js";
import { opzioni } from "../campagna.js";
import { scorte } from "../regole/munizioni.js";
import { maxIspirazione, nascosti } from "../regole/aMano.js";
import { massimo } from "../regole/pf.js";
import { avvisoMorte, statoMorte } from "../regole/morte.js";
import { velIndeb, velocitaOra } from "../regole/condizioni.js";
import { posti } from "../regole/losanghe.js";
import { diciCariche } from "../regole/attacchi.js";
import { azioni as leAzioni } from "../regole/azioni.js";
import { cariche, conUnita, maiuscola } from "../regole/testo.js";
import { datiTurno } from "../regole/datiTurno.js";
import { possibilita } from "../regole/possibilita.js";
import { nelTurno, tabellaAttacchi, tabellaMagie, tabellaRisorse } from "../regole/tabelle.js";
import { inventario } from "../regole/inventario.js";
import { rigaZaino } from "../regole/zaino.js";
import { dueColonne } from "../regole/sezioni.js";
import { cammino } from "../regole/cammino.js";
import { figuraDi, figuraIncantesimo } from "../regole/qualeFigura.js";
import { aTre } from "../regole/gemme.js";
import { nudo } from "../regole/origine.js";
import { soloStemma } from "../regole/ritratti.js";
import { elencoNomi } from "../regole/gruppo.js";
import { elencoScelte } from "../scelteFinestra.js";
import { diarioDelGruppo } from "../diario.js";
import { arma, colore, gruppo, gruppoAperto, inFila, magicoDi, mossa, nomeMagico, rigaSlot, usi } from "../disegno/mosse.js";
import { FR, FREGIO, aggiungi as piuAtt, comandi, conLettere, cuore, esc, fatti, figura, ico, interr, lettera, lista, medaglio, medaglioNumero, medaglioUsi, passi, postoLibero, riga as rigaP, scelta, scudo, sten, stemma, testa, tinte } from "../disegno/pezzi.js";

let F = null, aperta = "";
export const impostaGioco = f => { F = f; };
/** La cosa aperta nel pannello: la sua riga resta accesa. */
export const segnaAperta = che => { const era = aperta; aperta = che || ""; return era !== aperta; };
const su = che => aperta === che ? " su" : "";
const riga = r => rigaP({ ...r, su: !!r.apre && aperta === r.apre });
const piu = (che, t) => F.scrive() ? piuAtt(`data-apri="agg${che ? `:${che}` : ""}"`, t) : "";
/** La scheda di adesso, letta una volta per ogni disegno. */
export function dati() { const { C, S } = F.ctx; return S ? { C, S, X: F.ctx.X, via: nascosti(C, S) } : null; }
/* che cosa si può fare in un turno qualunque, senza uno scontro in corso */
const delTurno = ({ C, S }) => possibilita(datiTurno(C, S, opzioni()), { chiave: "scheda", reazione: true, vivi: [], pozioniBonus: opzioni().pozioniBonus });
/* sul telefono due pagine si dividono una voce del menu, e si scambiano con il selettore; sul computer hanno ciascuna la sua */
const META = { azioni: [["azioni", "Azioni"], ["magia", "Incantesimi"]], abilita: [["abilita", "Abilità"], ["privilegi", "Privilegi"]] };
const meta = (k, ora) => scelta(v => `data-vai="${v}"`, META[k], ora);

/* ---------- lo stendardo ---------- */
const quanto = (hp, max) => Math.max(0, Math.min(1, hp / Math.max(1, max))).toFixed(3);
/* sotto al nome due figure dello stesso peso: il cuore, che si vuota con i punti ferita, e lo scudo con la Classe Armatura. Toccando il cuore si
   segnano danni e cure (js/cose/pf.js) */
export function grande({ C, S, X }) {
  const mx = massimo(S), detto = `Punti ferita: ${S.hp} su ${mx}${S.temp ? `, più ${S.temp} temporanei` : ""}${F.scrive() ? ". Segna danni e cure" : ""}`;
  return sten({ cl: `grande${S.hp === 0 ? " a-terra" : ""}`, tinta: C.stemma, quanto: quanto(S.hp, mx), nome: C.name, att: `data-mk="grande"`, dentro: `<button type="button" class="chi" data-apri="io" aria-label="${esc(C.name)}: chi sei">${stemma(C.stemma, { piena: true })}<b class="nome">${esc(C.name)}</b><small>${esc(C.classe)}${/\d/.test(C.classe) ? "" : ` ${X.L}`}</small></button>
    <div class="due-f"><button type="button" data-apri="pf" aria-label="${detto}">${cuore(S.hp / Math.max(1, mx), S.hp)}${S.temp ? `<span class="spalla n">+${S.temp}</span>` : ""}<small>su ${mx} PF</small></button><button type="button" data-apri="num:ca" aria-label="Classe Armatura: ${X.ca}">${scudo(X.ca)}<small>armatura</small></button></div>` });
}
/** L'altro personaggio di chi gioca: un gagliardetto accanto al suo stendardo. piccolo: sul telefono, dove un viso non si riconoscerebbe e resta lo stemma. */
export const altro = (p, piccolo = false) => p ? sten({ el: "button", cl: "pen altro", tinta: p.stemma, quanto: p.max ? quanto(p.hp, p.max) : 1, att: `data-passa="${esc(p.k)}" data-mk="altro" title="Passa a ${esc(p.nome)}" aria-label="Passa a ${esc(p.nome)}"`, dentro: stemma(piccolo ? soloStemma(p.stemma) : p.stemma) }) : "";

/* ---------- come stai ---------- */
const metri = v => { const m = /^([\d.,]+)\s*m$/.exec(String(v)); return m ? `${m[1]}<span class="u">m</span>` : typeof v === "number" ? `${String(v).replace(".", ",")}<span class="u">m</span>` : esc(v); };
/* la velocità è quella di adesso, d'oro quando una condizione la cambia; la base si legge e si corregge toccandola */
const velocita = ({ S, X }) => { const v = velocitaOra({ ...S, vel: X.vel }); return v.per ? [`<span class="oro">${metri(v.metri)}</span>`, `velocità<span class="sr">, ${esc(v.per)}</span>`, "num:vel"] : [metri(v.metri), "velocità", "num:vel"]; };
const numeri = ({ S, X }) => fatti([[esc(typeof X.ini === "number" ? sg(X.ini) : X.ini), "iniziativa", "num:ini"], velocita({ S, X }), [X.pp, "percezione", "num:pp"]]);
export function stato({ C, S, X }, col = 3, chi = "") {
  const eff = (S.effetti || []).filter(e => !e.mano).map(e => e.nome), mano = (S.effetti || []).filter(e => e.mano), max = maxIspirazione(C, S), dopo = chi ? `@${chi}` : "";
  const dur = S.durate || {}, conds = S.conds.map(c => dur[c] ? `${c} (${dur[c]})` : c);
  const cella = ([k, che, v, t]) => `<button type="button" class="cella ${t}${su(k + dopo)}" data-apri="${k}${dopo}"><span class="che">${che}</span><span class="val"><span${typeof v === "number" ? ` class="n"` : ""}>${typeof v === "number" ? v : esc(v)}</span>${FR}</span></button>`;
  return `<div class="stato" style="--col:${col}">${[
    ["cond", "Condizioni ed effetti", [...conds, ...eff, ...(mano.length ? [mano.length === 1 ? "un numero a mano" : `${mano.length} numeri a mano`] : [])].join(", ") || "nessuno", S.conds.length ? "male" : eff.length || mano.length ? "bene" : ""],
    ["conc", "Concentrazione", S.conc || "nessuna", S.conc ? "bene" : ""], ["temp", "PF temporanei", S.temp || 0, S.temp ? "bene" : ""], ["indeb", "Indebolimento", velIndeb(S.exh) ? `${S.exh} · ${velIndeb(S.exh)}` : S.exh || 0, S.exh ? "bene" : ""],
    ["res", "Resistenze", X.res.map(r => r.toLowerCase()).join(", ") || "nessuna", ""]].map(cella).join("")}${max ? `<div class="cella"><span class="che">Ispirazione</span><span class="val">${usi(S, "insp", max, { avere: true, detto: "Ispirazione" })}</span></div>` : ""}</div>`;
}
const morte = ({ C, S }) => { if (S.hp > 0 && !S.deathS && !S.deathF) return ""; const a = avvisoMorte(S), morto = statoMorte(S) === "morto", f = C.femminile ? "a" : "o", tre = (k, n) => `<div class="riga-m"><span>${n}</span><span class="los pips">${posti((S.segni || {})[k], S[k], 3, true).reduce((v, i) => (v[i] = 1, v), [0, 0, 0]).map((x, i) => `<button type="button" class="pip${x ? " on" : ""}" data-dk="${k}" data-i="${i}" aria-pressed="${!!x}" aria-label="${n}, tiro ${i + 1}"><i></i></button>`).join("")}</span></div>`;
  return `<section class="morte" data-mk="morte"><header><h2>${esc((morto ? `Mort${f}` : a.etichetta) || "Tiri contro la morte")}</h2></header>${tre("deathS", "Successi")}${tre("deathF", "Fallimenti")}${morto ? `<p class="poco">Se qualcuno può riportarl${f} in vita, si rialza con 1 PF. Altrimenti si dice addio, e si entra con un personaggio nuovo.</p><div class="due-b"><button type="button" class="b" data-fa="rivive">È tornat${f} in vita</button><button type="button" class="b" data-fa="addio">Dire addio</button></div>` : a.nota ? `<p class="poco">${esc(a.nota)}</p>` : ""}</section>`; };
/* il livello concesso dal master, il 1° livello da completare, una scelta rimasta indietro: una cosa per volta */
function daFare() {
  const lv = F.livello(), a = lv.avvisi[0]; if (!a) return "";
  return `<div class="manca" data-mk="manca"><p><b>${esc(a.testo)}</b><span class="poco">${esc(a.sopra)}</span></p><button type="button" class="b pieno" data-fa="${a.fa}">${a.fa === "sali" ? "Sali" : "Scegli"}</button></div>`;
}

/* ---------- Scheda ---------- */
/* sotto a un elenco, ciò che si è tolto e si può rimettere */
const viaDa = (D, tipo) => { const v = D.via.filter(x => x.tipo === tipo); return v.length && [`data-apri="via:${tipo}"`, "occhio", v.length === 1 ? `Tolto: ${esc(v[0].nome)}` : `${v.length} tolti`]; };
const tolti = (D, tipo) => { const v = viaDa(D, tipo); return v ? `<button type="button" class="b piccolo tolti" ${v[0]}>${v[2]}</button>` : ""; };
/** Gli attacchi: due numeri in colonna; il potere che un'arma ha dentro sta subito sotto, con il suo nome e le losanghe. */
export function attacchi(D, { titolo = "Attacchi", dopo = true, conNota = true, voci = [] } = {}) {
  const { C, S, X } = D, att = tabellaAttacchi(X, S), nota = conNota && C.atkNota ? C.atkNota(X.L) : "", ris = new Map(tabellaRisorse(C, S, X).map(r => [r.k, r]));
  const col = colore(C);
  const potere = (a, c) => { const r = ris.get(c.k), nome = r && nudo(r.nome) !== nudo(a.nome) ? r.nome : "Cariche", apre = r ? `ris:${c.k}` : `atk:${a.id}`;
    return `<div class="riga pot${su(apre)}">${medaglio(figuraDi(`${nome} ${a.nome}`, "altro"), col, { piatto: true, usi: c.manca ? 0 : c.restano / Math.max(1, c.max) })}<button type="button" class="apre" data-apri="${esc(apre)}"><b>${esc(nome)}</b><small>${esc(c.manca ? diciCariche(c) : r && r.torna ? r.torna : `di ${a.nome}`)}</small></button>${c.manca ? FR : c.max <= 8 ? usi(S, c.k, c.max, { detto: "carica" }) : `<span class="n">${c.restano}/${c.max}</span>`}</div>`; };
  const una = a => arma(D, a, { att: `data-apri="atk:${esc(a.id)}"`, cl: su(`atk:${a.id}`) }) + (a.cariche ? potere(a, a.cariche) : "");
  /* con le armi stanno i trucchetti che si usano come un'arma, e ciò che si fa al posto di un attacco */
  return `<section class="attacchi" data-mk="attacchi"><header><h2>${titolo}</h2>${att.length || voci.some(r => r.num) ? `<div class="colonne"><span>colpire</span><span>danni</span></div>` : ""}</header>${att.length ? "" : `<p class="poco">Nessun attacco: aggiungine uno, o prendi un'arma dall'inventario.</p>`}${att.length || voci.length ? lista([...att.map(una), ...voci.map(r => voce(D, r))]) : ""}
    ${nota ? `<p class="poco nota">${esc(nota)}</p>` : ""}${dopo ? `<div class="sotto-l"><span class="poco"><button type="button" data-apri="num:attacchi">${X.perAzione > 1 ? `${X.perAzione} attacchi per azione` : "un attacco per azione"}</button>, <button type="button" data-apri="num:critico">critico ${X.critMin >= 20 ? "con 20" : `con ${X.critMin}–20`}</button></span>${piu("atk", "Un attacco")}${tolti(D, "atk")}</div>` : ""}</section>`;
}
const conta = (S, r) => r.numeri ? passi(`data-pool="${esc(r.k)}" data-n="-1" data-max="${r.max}"${r.restano ? "" : " disabled"}`, `data-pool="${esc(r.k)}" data-n="1" data-max="${r.max}"${r.restano < r.max ? "" : " disabled"}`, r.restano, `di ${r.max}`) : usi(S, r.k, r.max);
/** Una risorsa: il medaglione che si svuota e, sul bordo, una gemma per ogni uso, piena quando è spesa. */
export const gemma = (C, S, r, x = {}) => medaglioUsi(figuraDi(r.nome, "altro"), colore(C), { max: r.max, restano: r.restano, spesi: r.numeri ? [] : posti((S.segni || {})[r.k], S[r.k], r.max), numeri: r.numeri, ...x });
/** Quanto resta, a parole. */
export const quantoResta = r => !r.restano ? (r.max > 1 ? "finiti" : "già usato") : r.max > 1 ? `${r.restano} su ${r.max}` : "disponibile";
/* sul telefono una griglia di medaglioni: si tocca tutto il medaglione, e da lì si usa. Le file corte stanno in mezzo */
export const inGriglia = v => { const col = aTre(v.length); return `<ul class="poteri">${v.map((x, i) => `<li style="grid-column:${col[i]}/span 2">${x}</li>`).join("")}</ul>`; };
const RIPOSI = [[`data-apri="riposo:breve"`, "fuoco", "Riposo breve"], [`data-apri="riposo:lungo"`, "luna", "Riposo lungo"]];
export function risorse(D, { tel = false } = {}) {
  const { C, S, X } = D, l = tabellaRisorse(C, S, X), col = colore(C);
  const potere = r => `<button type="button" class="potere" data-apri="ris:${esc(r.k)}">${gemma(C, S, r)}<b>${esc(r.nome)}</b><small>${esc(r.torna || "")}</small><span class="sr">, ${quantoResta(r)}</span></button>`;
  const mossa = r => riga({ cl: "mossa", prima: medaglio(figuraDi(r.nome, "altro"), col, { piatto: true, usi: r.restano / Math.max(1, r.max) }), apre: `ris:${r.k}`, n: esc(r.nome), s: esc(r.torna || ""), dopo: conta(S, r) });
  return `<section data-mk="risorse"><header><h2>Risorse</h2>${piu("ris", "Una risorsa")}</header>${l.length ? (tel ? inGriglia(l.map(potere)) : lista(l.map(mossa))) : `<p class="poco">Niente da contare: qui ci sta tutto quello che ha degli usi.</p>`}${tolti(D, "ris")}${!tel && F.scrive() ? comandi(RIPOSI) : ""}</section>`;
}
const munizioni = ({ S }) => { const mun = scorte(S, opzioni().munizioniInfinite); return mun.length ? `<section data-mk="munizioni"><header><h2>Munizioni</h2></header>${lista(mun.map(m => riga({ apre: `mun:${m.id}`, n: esc(m.nome), dopo: passi(`data-mun="${esc(m.id)}" data-d="-1"${m.n ? "" : " disabled"}`, `data-mun="${esc(m.id)}" data-d="1"`, m.n) })))}</section>` : ""; };
/** Quanto resta a ognuno, a colpo d'occhio, per il master: gli stessi medaglioni. */
export const medaglioni = ({ C, S, X }, chi) => { const v = tabellaRisorse(C, S, X).filter(r => r.max > 0);
  return v.map(r => `<li><button type="button" class="potere" data-apri="ris:${esc(r.k)}@${esc(chi)}">${gemma(C, S, r)}<b>${esc(r.nome)}</b><small>${quantoResta(r)}</small></button></li>`).join(""); };
/** Le stesse, in righe: accanto agli stendardi del Tavolo, sul computer. Le losanghe si toccano, il nome apre la sua pagina. */
export const righeRisorse = ({ C, S, X }, chi) => lista(tabellaRisorse(C, S, X).filter(r => r.max > 0).map(r => riga({ cl: "mossa", prima: medaglio(figuraDi(r.nome, "altro"), colore(C), { piatto: true, usi: r.restano / r.max }), apre: `ris:${r.k}@${chi}`, n: esc(r.nome),
  dopo: `<span class="dopo">${r.numeri || r.max > 6 ? `<span class="n">${r.restano}<small> di ${r.max}</small></span>` : usi(S, r.k, r.max)}${FR}</span>` })));
function scheda(d, D) {
  const testaS = d.tel ? "" : testa("Scheda", F.scrive() ? piuAtt(`data-apri="agg"`) : "");   // sul telefono in cima c'è il Sigillo (js/telaio.js)
  /* sul telefono gli attacchi e le munizioni stanno nella pagina Azioni; sul computer c'è posto anche qui */
  return `${testaS}${numeri(D)}${daFare()}${morte(D)}${stato(D, d.tel ? 2 : 3)}${d.tel ? FREGIO : ""}${risorse(D, d)}${!d.tel ? munizioni(D) + attacchi(D) : F.scrive() ? comandi([...RIPOSI, [`data-apri="agg"`, "piu", "Aggiungi alla scheda"]]) : ""}`;
}

/* ---------- Azioni: che cosa si può fare, diviso per quello che costa (js/regole/azioni.js) ---------- */
/* toccandola si apre la sua pagina. Un'azione che possono fare tutti non ne ha una: il testo intero si apre lì dov'è */
function voce(D, r) {
  if (!r.comune) return mossa(D, r, { att: r.vai ? `data-vai="${r.vai}"` : `data-apri="${esc(r.apri)}"`, cl: su(r.apri) });
  const ap = gruppoAperto(r.id); return mossa(D, r, { att: `data-gruppo="${esc(r.id)}" aria-expanded="${ap}"`, sotto: ap ? esc(conUnita(r.testo)) : "", cl: ap ? " lunga aperto" : "", giu: true });
}
/* un gruppo si apre lì, oppure porta alla pagina di quelle cose. Le azioni di tutti si leggono già per intero */
const insieme = (D, g) => { const ap = gruppoAperto(g.id); return gruppo(g, g.vai ? { att: `data-vai="${g.vai}"`, vai: true } : { att: `data-gruppo="${esc(g.id)}"`, su: ap, dentro: ap ? lista(g.voci.map(r => r.comune ? mossa(D, r, { sotto: esc(conUnita(r.testo)), cl: " lunga" }) : voce(D, r))) : "" }); };
function azioni(d, D) {
  const { C, S, X } = D, a = leAzioni(C, S, X, delTurno(D)), di = new Map(a.sezioni.map(s => [s.k, s]));
  const una = k => { const s = di.get(k); return s ? `<section data-mk="m-${k}"><header><h2>${s.titolo}</h2></header>${lista([...s.voci.map(r => voce(D, r)), ...s.gruppi.map(g => insieme(D, g))])}</section>` : ""; };
  /* la nota sotto agli attacchi qui non serve: ciò che dice sta in «Quando colpisci» */
  const armi = `${una("prima")}${attacchi(D, { conNota: false, voci: (di.get("attacchi") || { voci: [] }).voci })}${munizioni(D)}${una("colpisci")}${una("bonus")}`, resto = `${una("azione")}${una("reazione")}${una("quando")}`, slot = rigaSlot(S, a.slot);
  return d.tel ? `${testa("Azioni")}${F.haMagia() ? meta("azioni", "azioni") : ""}${slot}<div class="mosse">${armi}${resto}</div>` : `${testa("Azioni", slot)}<div class="mosse due-m"><div>${armi}</div><div>${resto}</div></div>`;
}

/* ---------- Incantesimi ---------- */
function magia(d, D) {
  const { C, S, X } = D, t = tabellaMagie(C, S, X), col = colore(C), uguali = t.classi.every(c => c.cd === t.classi[0].cd && c.colpire === t.classi[0].colpire);
  /* i numeri di chi lancia: con due classi che ne hanno di uguali si scrivono una volta. Sotto, una riga per classe: quanti ne restano da scegliere,
     con il pulsante, o quanti ne ha scelti (si tocca e si cambiano). Prima chi ne ha da scegliere */
  const manca = t.classi.find(c => c.manca), inOrdine = [...t.classi.filter(c => c.manca), ...t.classi.filter(c => !c.manca)];
  const scelti = c => { const s = `<span><b>${esc(c.nome)}</b> <span class="${c.manca ? "oro" : "poco"}">${c.detto}</span></span>`, scrive = F.scrive();
    return scrive && !c.manca ? `<li><button type="button" data-inc="${esc(c.id)}">${s}${FR}</button></li>` : `<li>${s}${scrive ? `<button type="button" class="b${c === manca ? " pieno" : ""}" data-inc="${esc(c.id)}" aria-label="Scegli: ${esc(c.nome)}">Scegli</button>` : ""}</li>`; };
  const suoi = c => [[c.colpire, "per colpire", `num:magia|${c.id}`], [c.cd, "CD salvezza", `num:cd|${c.id}`]];
  const numeri = !t.classi.length ? "" : `${uguali ? `${fatti(suoi(t.classi[0]))}<ul class="scelti">${inOrdine.map(scelti).join("")}</ul>` : inOrdine.map(c => `<ul class="scelti">${scelti(c)}</ul>${fatti(suoi(c))}`).join("")}${FREGIO}`;
  /* la classe si dice solo quando cambia i numeri con cui si lancia */
  const segni = v => maiuscola(inFila(v.costa, v.cd != null && `CD ${v.cd}`, v.colpire != null && `${sg(v.colpire)} per colpire`, v.breve, uguali ? "" : v.classe.toLowerCase()));
  const fa = v => v.fa === "attivo" ? `<span class="ora-si">Attivo</span>` : v.fa === "lancia" ? `<button type="button" class="b piccolo" data-lancia="${esc(v.nome)}" data-liv="${v.liv}"${v.conc ? " data-conc-l" : ""}>Lancia</button>`
    : v.fa === "usa" ? `<button type="button" class="b piccolo" data-lancia-ogg="${esc(v.nome)}" data-da="${esc(v.ogg)}">${v.potere ? "Usa" : "Lancia"}</button>` : v.fa === "concentrati" ? `<button type="button" class="b piccolo" data-conc="${esc(v.nome)}">Concentrati</button>` : "";
  const voce = v => riga({ cl: "mossa", prima: medaglio(figuraIncantesimo({ n: v.nome, t: v.testo }), col, { piatto: true }), apre: v.apri, n: conLettere(esc(v.nome), `${v.conc ? "C" : ""}${v.rituale ? "R" : ""}`), s: esc(conUnita(segni(v))), dopo: v.usi || v.fa ? `<span class="dopo">${v.usi ? usi(S, v.usi.k, v.usi.max) : ""}${fa(v)}</span>` : "" });
  const sezione = (k, titolo, dopo, dentro) => `<section data-mk="${esc(k)}"><header class="in-mezzo"><h2>${titolo}</h2>${dopo}</header>${dentro}</section>`;
  const vuota = (l, primo) => `<p class="poco">${!t.livelli.some(x => x.voci.length) && primo ? "Ancora nessun incantesimo." : `Nessun incantesimo di questo livello: gli slot servono ${C.punizione ? "anche per le punizioni o " : ""}per lanciare più in alto quelli che hai.`}</p>`;
  const niente = !t.classi.length && !t.livelli.length && !t.oggetti.length && !t.doni.length, tutte = [...t.livelli.flatMap(l => l.voci), ...t.oggetti.flatMap(g => g.voci), ...t.doni];
  /* i trucchetti ancora da scegliere si dicono accanto al loro titolo */
  const trucchetti = () => { const m = t.classi.flatMap(c => c.conti).filter(x => x.parte === "trucchetti").reduce((n, x) => n + x.mancano, 0); return `<span class="poco">${m ? `<span class="oro">${m} da scegliere</span>` : "A volontà"}</span>`; };
  const liberi = ({ restano, max }) => `<span class="poco">${restano === 1 ? "1 slot libero" : `${restano} slot`}${max > 1 ? ` su ${max}` : ""}${restano === 1 ? "" : " liberi"}</span>`;
  const sezioni = [...t.livelli.map((l, i) => ({ righe: l.voci, html: sezione(`l${l.liv}`, esc(l.titolo), l.slot ? (l.slot.max <= 6 ? liberi(l.slot) + usi(S, l.slot.k, l.slot.max, { detto: "slot" }) : `<button type="button" class="n" data-apri="slot">${l.slot.restano}/${l.slot.max}</button>`) : l.liv ? "" : trucchetti(), l.voci.length ? lista(l.voci.map(voce)) : vuota(l, !i)) })),
    ...t.oggetti.map(g => ({ righe: g.voci, html: sezione(`o${g.apri}`, `<button type="button" data-apri="${esc(g.apri)}">${esc(g.nome)}</button>`, g.uso ? (g.uso.max <= 6 ? usi(S, g.uso.k, g.uso.max, { detto: "carica" }) : `<span class="poco">${esc(cariche(g.uso.restano, g.uso.max))}</span>`) : "", lista(g.voci.map(voce))) })),
    ...(t.doni.length ? [{ righe: t.doni, html: sezione("doni", "Da doni e talenti", "", lista(t.doni.map(voce))) }] : [])];
  const legenda = ["C", "R"].filter(l => tutte.some(v => l === "C" ? v.conc : v.rituale)).map(l => `<span class="ins">${lettera(l)}${{ C: "concentrazione", R: "rituale" }[l]}</span>`).join("");
  return `${testa("Incantesimi", t.classi.length ? "" : piu("inc"))}${d.tel ? meta("azioni", "magia") : ""}${niente ? `<p class="sotto">Per ${esc(C.name)} non ce ne sono. Uno dato da un oggetto o da un dono si aggiunge da qui.</p>` : ""}${numeri}
    <div class="mosse${d.tel ? "" : " due-m"}">${d.tel ? sezioni.map(s => s.html).join("") : dueColonne(sezioni).map(c => `<div>${c.map(s => s.html).join("")}</div>`).join("")}</div>
    ${legenda || t.classi.length ? `<div class="sotto-l legenda"><p class="poco">${legenda}</p>${t.classi.length ? piu("inc", "A mano") : ""}</div>` : ""}${tolti(D, "inc")}`;
}

/* ---------- Abilità: i sei medaglioni con il modificatore, i tiri salvezza sotto, le diciotto abilità in ordine alfabetico ---------- */
/* il nome per intero dove c'è posto, se no le prime tre lettere (css/pezzi.css): chi ascolta sente sempre quello intero */
const nomeCar = k => `<span class="lungo">${ABL[k]}</span><span class="corto">${ABN[k]}</span>`;
function abilita(d, { C, X }) {
  const col = colore(C), oro = "con competenza", sei = una => `<ul class="carat">${AB.map(k => `<li>${una(k)}</li>`).join("")}</ul>`;
  const car = k => `<button type="button" class="${su(`num:${k}`).trim()}" data-apri="num:${k}" aria-label="${ABL[k]}: ${sg(X.M[k])}, punteggio ${X.scores[k]}">${medaglioNumero(sg(X.M[k]), col)}<span class="n liv">${X.scores[k]}</span><b class="che">${nomeCar(k)}</b></button>`;
  const ts = k => `<button type="button" class="ts${X.tsComp[k] ? " si" : ""}${su(`num:ts:${k}`)}" data-apri="num:ts:${k}" aria-label="Tiro salvezza su ${ABL[k]}: ${sg(X.saves[k])}${X.tsComp[k] ? `, ${oro}` : ""}"><span class="n">${sg(X.saves[k])}</span><span class="che">${nomeCar(k)}</span></button>`;
  const una = s => `<li><button type="button" class="ab${s.p ? " forte" : ""}${su(`num:ab:${s.n}`)}" data-apri="num:ab:${esc(s.n)}"><span>${esc(s.n)}${s.p ? `<span class="sr">, ${s.m ? "maestria" : oro}</span>` : ""}</span><span class="n">${sg(s.v)}</span></button></li>`;
  /* «competenza +3» è scritta nello stesso oro delle voci che ce l'hanno: dice quanto vale, e che cosa vuol dire quel colore */
  return `${testa("Abilità", piu("num"))}${d.tel ? meta("abilita", "abilita") : ""}<div class="mis" data-mk="abilita">${sei(car)}
    <section class="salvi"><header><h2>Tiri salvezza</h2></header>${sei(ts)}</section>
    <section class="abi-s"><header><h2>Abilità</h2><button type="button" class="comp" data-apri="num:comp">competenza ${sg(X.P)}</button></header><ul class="abi-l">${X.skills.map(una).join("")}</ul></section>
    <section class="passive"><header><h2>Sensi passivi</h2></header><ul class="abi-l">${[["Percezione", X.passive.percezione, "num:pp"], ["Intuizione", X.passive.intuizione, "num:ab:Intuizione"], ["Indagare", X.passive.indagare, "num:ab:Indagare"]].map(([n, v, k]) => `<li><button type="button" class="ab" data-apri="${k}"><span>${n}</span><span class="n">${v}</span></button></li>`).join("")}</ul></section></div>`;
}

/* ---------- Privilegi: il cammino ---------- */
function privilegi(d, D) {
  const { C, S, X } = D, col = colore(C), lv = F.livello(), ris = tabellaRisorse(C, S, X), quando = {};
  nelTurno(C, S, X, delTurno(D)).forEach(g => g.voci.forEach(v => { const k = nudo(v.nome); if (!v.comune && !quando[k]) quando[k] = { azione: "azione", bonus: "azione bonus", reazione: "reazione", colpisci: "quando colpisci" }[g.k] || ""; }));
  const c = cammino(C, S, X, { risorse: ris, quando });
  const dice = p => { const u = p.usi; return u && !u.restano ? (u.max > 1 ? "finiti" : "già usato") : [p.quando || p.da, u && u.max > 1 ? `${u.restano} su ${u.max}` : ""].filter(Boolean).join(", "); };
  const passo = p => `<li class="passo${su(p.apri)}"><button type="button" data-apri="${p.apri}">${medaglio(p.figura, col, { usi: p.usi ? p.usi.restano / Math.max(1, p.usi.max) : null })}${p.liv ? `<span class="liv n">${p.liv}°</span>` : ""}<b>${esc(p.nome)}</b><small>${esc(dice(p))}</small></button></li>`;
  const poi = (g, p) => `<li class="passo poi${su(`gru:${p.gruppo}`)}"><button type="button" data-apri="gru:${esc(p.gruppo)}">${medaglio(p.figura, col, { poi: true })}<span class="liv n">${p.liv}°</span><b>${esc(p.nome)}</b><small>il prossimo</small></button></li>`;
  const scelte = elencoScelte(lv.daFare, F.scrive());
  /* ciò che non sale di livello è un elenco: il medaglione, il nome e che cosa fa (o quanti usi restano) */
  const voce = p => riga({ cl: "mossa", apre: p.apri, prima: medaglio(p.figura, col, { piatto: true, usi: p.usi ? p.usi.restano / Math.max(1, p.usi.max) : null }), n: esc(p.nome), s: esc(conUnita((p.usi && dice(p)) || p.testo || dice(p))) });
  return `${testa("Privilegi", piu("priv"))}${d.tel ? meta("abilita", "privilegi") : ""}<div data-mk="privilegi">
    ${scelte ? `<section class="da-scegliere"><header><h2>Da scegliere</h2></header>${scelte}</section>` : ""}
    ${c.classi.map(g => `<section class="classe" data-mk="c${esc(g.id)}"><header><h2><button type="button" data-apri="gru:${esc(g.id)}">${esc(g.nome)}</button></h2><span class="poco">livello ${g.livello}${g.sotto ? `, ${esc(g.sotto)}` : ""}</span></header><ol class="cammino">${g.poteri.map(passo).join("")}${g.poi ? poi(g, g.poi) : ""}</ol></section>`).join("")}
    <div class="gruppi">${c.altri.map(g => `<section data-mk="g${esc(g.id)}"><header><h2><button type="button" data-apri="gru:${esc(g.id)}">${esc(g.titolo)}</button></h2></header>${lista(g.poteri.map(voce))}</section>`).join("")}</div>
    <section data-mk="competenze"><header><h2>Competenze</h2>${piu("kv", "Una competenza")}</header>${C.kv.length ? `<dl class="comp">${C.kv.map(([a, b], i) => `<div><dt>${esc(a)}</dt><dd><button type="button" data-apri="kv:${i}">${esc(b)}</button></dd></div>`).join("")}</dl>` : `<p class="poco">Lingue, strumenti, armature: con «Una competenza» le scrivi tu.</p>`}</section>
    ${comandi([lv.righe.length && [`data-apri="scelte"`, "abilita", "Le scelte dei livelli"], viaDa(D, "priv"), lv.puoSalire && F.scrive() && [`data-fa="sali"`, "su", "Sali di livello"], lv.puoAnnullare && [`data-fa="annullaLiv"`, "annulla", "Annulla l'ultimo livello", "male"]])}</div>`;
}

/* ---------- Inventario ---------- */
/* chi ha in sintonia che cosa: un medaglione per posto, tratteggiato se è libero. Più di quattro vanno sotto al nome */
const inSintonia = (s, col) => `<section class="sint" data-mk="sint"><button type="button" class="riga sint-r${s.posti.length > 4 ? " tanti" : ""}${su("sint")}" data-apri="sint"><span><b>In sintonia</b><small${s.troppe ? ` class="male"` : ""}>${esc(s.detto)}</small></span>${s.posti.length ? `<span class="posti">${s.posti.map(p => p ? medaglio(p.figura, col, { piatto: true }) : postoLibero()).join("")}<span class="sr">${s.n} su ${s.max}</span></span>` : FR}</button></section>`;
/* ciò che si è lasciato da qualche parte: resta scritto, con il suo posto, finché non lo si riprende */
function daParte(S) {
  return (S.daParte || []).map(v => { const nome = rigaZaino(v.t, []).nome, era = [v.indossato && "addosso", v.sintonia && "in sintonia", v.armi.length && "tra gli attacchi"].filter(Boolean), dal = v.dal ? `dal ${new Date(v.dal).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : "";
    return `<div class="riga roba ferma"><span><b>${esc(nome)}</b><small>${esc(inFila(dal, era.length ? `era ${elencoNomi(era)}` : ""))}</small></span><span class="dopo"><button type="button" class="b piccolo" data-riprendi="${v.id}">Riprendi</button><button type="button" class="via" data-scorda="${v.id}" aria-label="Togli per sempre ${esc(nome)}">${ico("chiudi")}</button></span></div>`; });
}
function zaino(d, D) {
  const { C, S, X } = D, v = inventario(C, S, X, { tenuto: F.tenuto }), col = colore(C), fermo = F.scrive() ? "" : " disabled", parte = daParte(S);
  const nome = r => nomeMagico(r.nome, magicoDi(r)), quanti = r => r.n !== 1 ? `<span class="n">${r.n}</span>` : "";
  /* ciò che conta sulla scheda ha un medaglione e un interruttore: acceso è addosso, o pronto tra gli attacchi. Il resto è un elenco, con la sua figura */
  const conInt = r => riga({ cl: "mossa roba-n", apre: r.apri, prima: medaglio(r.figura, col, { piatto: true, usi: r.acceso ? 1 : 0 }), n: nome(r), s: esc(r.detto), dopo: `<span class="dopo">${quanti(r)}${interr(`${r.comando === "pronta" ? `data-pronta="${esc(r.t)}"` : `data-addosso="${r.i}"`}${fermo}`, r.acceso, `${r.nome}: ${r.comando}`)}</span>` });
  const cosa = r => r.comando ? conInt(r) : riga({ cl: "roba cosina", apre: r.apri, prima: figura(r.figura), n: nome(r), s: esc(r.detto), dopo: `<span class="dopo">${quanti(r)}${FR}</span>` });
  /* finché la CA è un numero scritto a mano, accendere un'armatura passa il conto all'app: si dice prima, dove si accende */
  const doveCa = v.caAMano == null ? null : v.sezioni.find(s => s.righe.some(r => r.comando === "addosso"));
  const una = s => `<section${s.righe.some(r => r.comando) ? ` class="con-int"` : ""} data-mk="z${esc(s.id)}"><header><h2>${esc(s.nome)}</h2>${s.parola ? `<span class="poco">${s.parola}</span>` : ""}</header>${s.righe.length ? lista(s.righe.map(cosa)) : `<p class="poco">Ancora vuota. Apri una cosa e scegli dove sta.</p>`}${s === doveCa ? `<p class="poco nota-ca">La CA è scritta a mano: ${v.caAMano}. Accendi ciò che ${F.ctx.master ? "ha" : "hai"} addosso e la conta l'app.</p>` : ""}</section>`;
  const pezzi = [...v.sezioni.map(s => ({ righe: s.righe, html: una(s) })), ...(parte.length ? [{ righe: parte.map(() => ({ detto: "era" })), html: `<section data-mk="parte"><header><h2>Da parte</h2><span class="poco">non conta nei numeri</span></header>${lista(parte)}</section>` }] : [])];
  const sint = inSintonia(v.sintonia, col), tutte = l => l.map(x => x.html).join("");
  /* lo zaino di chi comincia senza niente */
  const niente = pezzi.length ? "" : `<div class="vuota zaino-v" data-mk="vuoto"><h2>Lo zaino è vuoto</h2><p class="sotto">Le cose che aggiungi si dividono da sole: armi, armatura, pozioni, oggetti magici.</p>${F.scrive() ? `<button type="button" class="b pieno" data-apri="agg:ogg">Aggiungi la prima</button>` : ""}</div>`;
  return `${testa("Inventario", piu("ogg"))}<div class="purse" id="purse" data-mk="purse" data-fermo></div>
    ${niente ? sint + niente : d.tel ? sint + tutte(pezzi) : `<div class="due-m">${dueColonne(pezzi, 70).map((c, i) => `<div>${i ? "" : sint}${tutte(c)}</div>`).join("")}</div>`}
    ${F.scrive() && !niente ? comandi([[`data-apri="sezioni"`, "ordine", "Sistema le sezioni"]]) : ""}`;
}
/* ---------- Note ---------- */
/* «Salvato» solo quando l'archivio l'ha confermato; finché non c'è niente di scritto non c'è niente da dire (js/sincronia.js) */
const COM_E = { salvata: ["Salvato", "bene"], salvo: ["Salvo…", ""], errore: ["Non ancora salvata, riprovo", "male"], due: ["Due versioni", "male"] };
function personali({ C, S }) {
  const scrive = F.scrive(), { come, altra } = F.nota(), [detto, tono] = !scrive ? ["Sola lettura", ""] : come === "salvata" && !S.notes ? ["", ""] : COM_E[come];
  return `<div class="nota-t"><span>${esc(C.name)}</span><span class="${tono}" role="status">${detto}</span></div>
    ${come === "due" ? `<section class="nota-due" role="alert" data-mk="due"><h2>Due versioni</h2><p>Questa nota è cambiata anche altrove. La tua è qui sotto, l'altra è questa:</p><div class="nota-altra" tabindex="0" role="group" aria-label="L'altra versione">${esc(altra) || "(vuota)"}</div>
      <div class="azioni"><button type="button" class="b" data-nota-tieni="mia">Tieni la mia</button><button type="button" class="b" data-nota-tieni="altra">Tieni l'altra</button><button type="button" class="b pieno" data-nota-tieni="tutte">Tieni tutte e due</button></div></section>` : ""}
    <textarea class="nota-g" id="notes" placeholder="Appunti, nomi, cose da ricordare" aria-label="Note di ${esc(C.name)}" aria-describedby="notaChi"${scrive ? "" : " readonly"}>${esc(S.notes || "")}</textarea>
    <p class="poco nota-chi" id="notaChi">Stanno su questa scheda: le può leggere anche il resto del gruppo.</p>`;
}
const note = (d, D) => `${testa("Note")}${scelta(v => `data-note="${v}"`, [["personali", "Personali"], ["diario", "Diario del gruppo"]], F.vistaNote())}${F.vistaNote() === "diario" ? `<div class="diario" data-mk="diario">${diarioDelGruppo()}</div>` : personali(D)}`;

export const PAGINE_GIOCO = { scheda, azioni, magia, abilita, privilegi, zaino, note };
