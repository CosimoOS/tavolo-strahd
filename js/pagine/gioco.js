/* Le pagine di chi gioca: Scheda, Incantesimi, Abilità, Privilegi, Zaino, Note. Una sola versione per il telefono e per il computer: gli stessi
   pezzi (js/disegno/pezzi.js), che stanno in posti diversi (css/disposizione.css). Qui si scrive la pagina e basta: che cosa succede toccando
   sta in js/scheda.js, che passa la scheda aperta e i comandi con impostaGioco({…}).
     d: { tel } dove siamo · D: { C, S, X, via } la scheda di adesso */
import { AB, ABL, sg } from "../regole/base.js";
import { opzioni } from "../campagna.js";
import { definizione } from "../regole/oggetti.js";
import { caScritta } from "../regole/armature.js";
import { scorte } from "../regole/munizioni.js";
import { maxIspirazione, nascosti } from "../regole/aMano.js";
import { massimo } from "../regole/pf.js";
import { avvisoMorte } from "../regole/morte.js";
import { posti } from "../regole/losanghe.js";
import { diciCariche } from "../regole/attacchi.js";
import { cariche } from "../regole/testo.js";
import { datiTurno } from "../regole/datiTurno.js";
import { possibilita } from "../regole/possibilita.js";
import { nelTurno, pezziCa, tabellaAttacchi, tabellaMagie, tabellaRisorse } from "../regole/tabelle.js";
import { maxSintonia, rigaZaino } from "../regole/zaino.js";
import { dueColonne, zainoASezioni } from "../regole/sezioni.js";
import { cammino, figuraDi } from "../regole/cammino.js";
import { nudo } from "../regole/origine.js";
import { elencoNomi } from "../regole/gruppo.js";
import { elencoScelte } from "../scelteFinestra.js";
import { vociStemma } from "../stemmi.js";
import { FR, aggiungi as piuAtt, conPiu, esc, fatti, ico, lista, los, medaglio, passi, riga as rigaP, scelta, sten, stemma, testa, tinte } from "../disegno/pezzi.js";

let F = null, aperta = "";
export const impostaGioco = f => { F = f; };
/** La cosa aperta nel pannello: la sua riga resta accesa. */
export const segnaAperta = che => { const era = aperta; aperta = che || ""; return era !== aperta; };
const su = che => aperta === che ? " su" : "";
const riga = r => rigaP({ ...r, su: aperta === r.apre });
const piu = (che, t) => F.scrive() ? piuAtt(`data-apri="agg${che ? `:${che}` : ""}"`, t) : "";
/** La scheda di adesso, letta una volta per ogni disegno. */
export function dati() { const { C, S } = F.ctx; return S ? { C, S, X: F.ctx.X, via: nascosti(C, S) } : null; }
const usi = (S, k, max, x = {}) => los(k, max, posti((S.segni || {})[k], S[k], max, x.avere), x);

/* ---------- lo stendardo ---------- */
const quanto = (hp, max) => Math.max(0, Math.min(1, hp / Math.max(1, max))).toFixed(3);
export function grande({ C, S, X }) {
  const mx = massimo(S), temp = S.temp ? `<small class="temp">+${S.temp} temporanei</small>` : "";
  return sten({ cl: `grande${S.hp === 0 ? " a-terra" : ""}`, tinta: C.stemma, quanto: quanto(S.hp, mx), nome: C.name, att: `data-mk="grande"`, dentro: `<button type="button" class="chi" data-apri="io" aria-label="${esc(C.name)}: chi sei">${stemma(C.stemma, { piena: true })}<b class="nome">${esc(C.name)}</b><small>${esc(C.classe)}${/\d/.test(C.classe) ? "" : ` ${X.L}`}</small></button>
    <div class="numeri"><button type="button" data-apri="pf"><b><i>${S.hp}</i><span>/${mx}</span></b><small>punti ferita</small></button><button type="button" data-apri="num:ca"><b>${X.ca}</b><small>armatura</small></button></div>${temp}${segna()}` });
}
/* Danno e Cura, sullo stendardo: si tocca, si scrive quanto, si conferma. Aperta e chiusa sono due forme diverse (data-mk): se il ridisegno
   riusasse il pulsante toccato, diventerebbe «conferma» a metà clic e manderebbe il campo ancora vuoto */
let modo = "";
export const armaSegna = m => { modo = m; };
export const modoSegna = () => modo;
const segna = () => !F.scrive() ? "" : `<form class="segna" data-segna-form data-mk="segna-${modo || "chiusa"}" autocomplete="off">${modo ? `<input inputmode="numeric" maxlength="3" aria-label="Quanti punti ferita" data-quanti><button type="submit" class="ok">${{ danno: "Danno", cura: "Cura", temp: "Temporanei" }[modo]}</button><button type="button" class="no" data-segna="" aria-label="Annulla">${ico("chiudi")}</button>` : `<button type="button" data-segna="danno">Danno</button><button type="button" data-segna="cura">Cura</button>`}</form>`;
/** L'altro personaggio di chi gioca: un gagliardetto accanto al suo stendardo. */
export const altro = p => p ? sten({ el: "button", cl: "pen altro", tinta: p.stemma, quanto: p.max ? quanto(p.hp, p.max) : 1, att: `data-passa="${esc(p.k)}" data-mk="altro" title="Passa a ${esc(p.nome)}" aria-label="Passa a ${esc(p.nome)}"`, dentro: stemma(p.stemma) }) : "";
export const stretta = ({ C, S, X }, via) => { const mx = massimo(S); return `<button type="button" class="stretta${via ? " via" : ""}" data-mk="stretta" data-apri="pf" style="${tinte(C.stemma)};--quanto:${quanto(S.hp, mx)}"${S.hp >= mx ? " data-pieno" : ""} aria-label="${esc(C.name)}, ${S.hp} punti ferita su ${mx}"><span class="stoffa" aria-hidden="true"><i></i></span>${stemma(C.stemma)}<span class="nome">${esc(C.name)}</span><span class="pf">${S.hp}<span>/${mx}</span></span><span class="ca" title="Classe Armatura">${X.ca}</span></button>`; };

/* ---------- come stai ---------- */
const metri = v => { const m = /^([\d.,]+)\s*m$/.exec(String(v)); return m ? `${m[1]}<span class="u">m</span>` : typeof v === "number" ? `${String(v).replace(".", ",")}<span class="u">m</span>` : esc(v); };
const numeri = X => fatti([[esc(typeof X.ini === "number" ? sg(X.ini) : X.ini), "iniziativa", "num:ini"], [metri(X.vel), "velocità", "num:vel"], [X.pp, "percezione", "num:pp"]]);
export function stato({ C, S, X }, col = 3, chi = "") {
  const eff = (S.effetti || []).filter(e => !e.mano).map(e => e.nome), mano = (S.effetti || []).filter(e => e.mano), max = maxIspirazione(C, S), dopo = chi ? `@${chi}` : "";
  const dur = S.durate || {}, conds = S.conds.map(c => dur[c] ? `${c} (${dur[c]})` : c);
  const cella = ([k, che, v, t]) => `<button type="button" class="cella ${t}${su(k + dopo)}" data-apri="${k}${dopo}"><span class="che">${che}</span><span class="val"><span${typeof v === "number" ? ` class="n"` : ""}>${typeof v === "number" ? v : esc(v)}</span>${FR}</span></button>`;
  return `<div class="stato" style="--col:${col}">${[
    ["cond", "Condizioni ed effetti", [...conds, ...eff, ...(mano.length ? [mano.length === 1 ? "un numero a mano" : `${mano.length} numeri a mano`] : [])].join(", ") || "nessuno", S.conds.length ? "male" : eff.length || mano.length ? "bene" : ""],
    ["conc", "Concentrazione", S.conc || "nessuna", S.conc ? "bene" : ""], ["temp", "PF temporanei", S.temp || 0, S.temp ? "bene" : ""], ["indeb", "Indebolimento", S.exh || 0, S.exh ? "male" : ""],
    ["res", "Resistenze", X.res.map(r => r.toLowerCase()).join(", ") || "nessuna", ""]].map(cella).join("")}${max ? `<div class="cella"><span class="che">Ispirazione</span><span class="val">${usi(S, "insp", max, { avere: true, detto: "Ispirazione" })}</span></div>` : ""}</div>`;
}
const morte = ({ S }) => { if (S.hp > 0 && !S.deathS && !S.deathF) return ""; const a = avvisoMorte(S), tre = (k, n) => `<div class="riga-m"><span>${n}</span><span class="los pips">${posti((S.segni || {})[k], S[k], 3, true).reduce((v, i) => (v[i] = 1, v), [0, 0, 0]).map((x, i) => `<button type="button" class="pip${x ? " on" : ""}" data-dk="${k}" data-i="${i}" aria-pressed="${!!x}" aria-label="${n}, tiro ${i + 1}"><i></i></button>`).join("")}</span></div>`;
  return `<section class="morte" data-mk="morte"><header><h2>${esc(a.etichetta || "Tiri contro la morte")}</h2></header>${tre("deathS", "Successi")}${tre("deathF", "Fallimenti")}${a.nota ? `<p class="poco">${esc(a.nota)}</p>` : ""}</section>`; };
/* il livello concesso dal master, il 1° livello da completare, una scelta rimasta indietro: una cosa per volta */
const ANNULLA_LIV = `<button type="button" class="b piccolo" data-fa="annullaLiv">Annulla l'ultimo livello</button>`;
function daFare() {
  const lv = F.livello(), a = lv.avvisi[0]; if (!a) return "";
  return `<div class="manca" data-mk="manca"><p><b>${esc(a.testo)}</b><span class="poco">${esc(a.sopra)}</span></p><button type="button" class="b pieno" data-fa="${a.fa}">${a.fa === "sali" ? "Sali" : "Scegli"}</button></div>`;
}

/* ---------- Scheda ---------- */
/* sotto a un elenco, ciò che si è tolto e si può rimettere */
const tolti = (D, tipo) => { const v = D.via.filter(x => x.tipo === tipo); return v.length ? `<button type="button" class="b piccolo tolti" data-apri="via:${tipo}">${v.length === 1 ? `Tolto: ${esc(v[0].nome)}` : `${v.length} tolti`}</button>` : ""; };
const inFila = (...v) => v.filter(Boolean).join(", ");
/** Gli attacchi: due numeri in colonna; il potere che un'arma ha dentro sta subito sotto, con il suo nome e le losanghe. */
export function attacchi(D, { titolo = "Attacchi", dopo = true } = {}) {
  const { C, S, X } = D, att = tabellaAttacchi(X, S), nota = C.atkNota ? C.atkNota(X.L) : "", ris = new Map(tabellaRisorse(C, S, X).map(r => [r.k, r]));
  const potere = (a, c) => { const r = ris.get(c.k), nome = r && nudo(r.nome) !== nudo(a.nome) ? r.nome : "Cariche", apre = r ? `ris:${c.k}` : `atk:${a.id}`;
    return `<div class="riga pot${su(apre)}">${medaglio(figuraDi(`${nome} ${a.nome}`, "altro"), vociStemma(C.stemma).colore, { piatto: true, usi: c.manca ? 0 : c.restano / Math.max(1, c.max) })}<button type="button" class="apre" data-apri="${esc(apre)}"><b>${esc(nome)}</b><small>${esc(c.manca ? diciCariche(c) : r && r.torna ? r.torna : `di ${a.nome}`)}</small></button>${c.manca ? FR : c.max <= 8 ? usi(S, c.k, c.max, { detto: "carica" }) : `<span class="n">${c.restano}/${c.max}</span>`}</div>`; };
  const una = a => `<button type="button" class="riga att${su(`atk:${a.id}`)}" data-apri="atk:${esc(a.id)}"><span><b>${conPiu(esc(a.nome), a.magico ? `+${a.magico}` : /\+\d/.test(a.nome) ? "" : magicoDi({ d: definizione(S, a.nome) }))}</b><small>${esc(inFila(a.tipo, ...a.anche, a.distanza && "a distanza"))}</small></span><span class="n">${esc(a.colpire)}</span><span class="n">${esc(a.danni || "—")}</span></button>${a.cariche ? potere(a, a.cariche) : ""}`;
  return `<section class="attacchi" data-mk="attacchi"><header><h2>${titolo}</h2>${att.length ? `<div class="colonne"><span>colpire</span><span>danni</span></div>` : ""}</header>${att.length ? lista(att.map(una)) : `<p class="poco">Nessun attacco: aggiungine uno, o prendi un'arma dallo zaino.</p>`}
    ${nota ? `<p class="poco nota">${esc(nota)}</p>` : ""}${dopo ? `<div class="sotto-l"><span class="poco"><button type="button" data-apri="num:attacchi">${X.perAzione > 1 ? `${X.perAzione} attacchi per azione` : "un attacco per azione"}</button>, <button type="button" data-apri="num:critico">critico ${X.critMin >= 20 ? "con 20" : `con ${X.critMin}–20`}</button></span>${piu("atk", "Un attacco")}${tolti(D, "atk")}</div>` : ""}</section>`;
}
const conta = (S, r) => r.numeri ? passi(`data-pool="${esc(r.k)}" data-n="-1" data-max="${r.max}"${r.restano ? "" : " disabled"}`, `data-pool="${esc(r.k)}" data-n="1" data-max="${r.max}"${r.restano < r.max ? "" : " disabled"}`, r.restano, `di ${r.max}`) : usi(S, r.k, r.max);
export function risorse(D) {
  const { C, S, X } = D, l = tabellaRisorse(C, S, X), mun = scorte(S, opzioni().munizioniInfinite);
  return `<section data-mk="risorse"><header><h2>Risorse</h2>${piu("ris", "Una risorsa")}</header>${l.length ? lista(l.map(r => riga({ apre: `ris:${r.k}`, n: esc(r.nome), s: esc(r.torna || ""), dopo: conta(S, r) }))) : `<p class="poco">Niente da contare: qui ci sta tutto quello che ha degli usi.</p>`}${tolti(D, "ris")}
    ${F.scrive() ? `<div class="coppia riposi"><button type="button" class="b" data-apri="riposo:breve">Riposo breve</button><button type="button" class="b" data-apri="riposo:lungo">Riposo lungo</button></div>` : ""}</section>
  ${mun.length ? `<section data-mk="munizioni"><header><h2>Munizioni</h2></header>${lista(mun.map(m => riga({ apre: `mun:${m.id}`, n: esc(m.nome), dopo: passi(`data-mun="${esc(m.id)}" data-d="-1"${m.n ? "" : " disabled"}`, `data-mun="${esc(m.id)}" data-d="1"`, m.n) })))}</section>` : ""}`;
}
/** Quanto resta a ognuno, a colpo d'occhio: un medaglione per ogni potere o oggetto con gli usi, che si svuota come sulla pagina Privilegi. */
export function medaglioni({ C, S, X }, chi) {
  const col = vociStemma(C.stemma).colore, dice = r => !r.restano ? (r.max > 1 ? "finiti" : "già usato") : r.max > 1 ? `${r.restano} su ${r.max}` : "disponibile";
  return tabellaRisorse(C, S, X).filter(r => r.max > 0).map(r => `<li><button type="button" data-apri="ris:${esc(r.k)}@${esc(chi)}">${medaglio(figuraDi(r.nome, "altro"), col, { usi: r.restano / r.max })}<b>${esc(r.nome)}</b><small>${dice(r)}</small></button></li>`).join("");
}
function scheda(d, D) {
  const testaS = d.tel ? `<div class="p1" data-mk="p1">${grande(D)}${altro(F.altro())}</div>` : testa("Scheda", F.scrive() ? piuAtt(`data-apri="agg"`) : "");
  return `${testaS}${numeri(D.X)}${daFare()}${morte(D)}${stato(D, d.tel ? 2 : 3)}${risorse(D)}${attacchi(D)}${d.tel ? `<div class="sotto-l">${piu("", "Aggiungi alla scheda")}</div>` : ""}`;
}

/* ---------- Incantesimi ---------- */
function magia(d, D) {
  const { C, S, X } = D, t = tabellaMagie(C, S, X);
  const classe = c => `${fatti([[c.colpire, "per colpire", `num:magia|${c.id}`], [c.cd, "CD del tiro salvezza", `num:cd|${c.id}`]])}<div class="sotto-l"><p class="poco">${esc(inFila(t.classi.length > 1 ? c.nome : "", c.quanti))}</p>${F.scrive() && !c.manca ? `<button type="button" class="b piccolo" data-inc="${esc(c.id)}">Cambia gli incantesimi</button>` : ""}</div>${c.manca && F.scrive() ? `<div class="manca"><p><b>Ci sono incantesimi da scegliere</b><span class="poco">${esc(c.nome)}</span></p><button type="button" class="b pieno" data-inc="${esc(c.id)}">Scegli</button></div>` : ""}`;
  const segni = v => inFila(v.classe, v.tempo, v.costa, v.cd != null && `CD ${v.cd}`, v.colpire != null && `${sg(v.colpire)} per colpire`, v.conc && "concentrazione", v.rituale && "rituale", v.pronto && "sempre pronto");
  const fa = v => v.fa === "attivo" ? `<span class="ora-si">attivo</span>` : v.fa === "lancia" ? `<button type="button" class="b piccolo" data-lancia="${esc(v.nome)}" data-liv="${v.liv}"${v.conc ? " data-conc-l" : ""}>Lancia</button>`
    : v.fa === "usa" ? `<button type="button" class="b piccolo" data-lancia-ogg="${esc(v.nome)}" data-da="${esc(v.ogg)}">${v.potere ? "Usa" : "Lancia"}</button>` : v.fa === "concentrati" ? `<button type="button" class="b piccolo" data-conc="${esc(v.nome)}">Concentrati</button>` : "";
  const voce = v => riga({ apre: v.apri, n: esc(v.nome), s: esc(segni(v)), dopo: v.usi || v.fa ? `<span class="dopo">${v.usi ? usi(S, v.usi.k, v.usi.max) : ""}${fa(v)}</span>` : "" });
  const gruppo = (k, titolo, dopo, dentro) => `<section data-mk="${esc(k)}"><header class="in-mezzo"><h2>${titolo}</h2>${dopo}</header>${dentro}</section>`;
  const vuota = (l, primo) => `<p class="poco">${!t.livelli.some(x => x.voci.length) && primo ? "Ancora nessun incantesimo." : `Nessun incantesimo di questo livello: gli slot servono ${C.punizione ? "anche per le punizioni o " : ""}per lanciare più in alto quelli che hai.`}</p>`;
  const niente = !t.classi.length && !t.livelli.length && !t.oggetti.length && !t.doni.length;
  return `${testa("Incantesimi", piu("inc"))}${niente ? `<p class="sotto">Per ${esc(C.name)} non ce ne sono. Uno dato da un oggetto o da un dono si aggiunge da qui.</p>` : ""}${t.classi.map(classe).join("")}
    ${t.livelli.map((l, i) => gruppo(`l${l.liv}`, esc(l.titolo), l.slot ? (l.slot.max <= 6 ? usi(S, l.slot.k, l.slot.max, { detto: "slot" }) : `<button type="button" class="n" data-apri="slot">${l.slot.restano}/${l.slot.max}</button>`) : l.liv ? "" : `<span class="poco">a volontà</span>`, l.voci.length ? lista(l.voci.map(voce)) : vuota(l, !i))).join("")}
    ${t.oggetti.map(g => gruppo(`o${g.apri}`, `<button type="button" data-apri="${esc(g.apri)}">${esc(g.nome)}</button>`, g.uso ? (g.uso.max <= 8 ? usi(S, g.uso.k, g.uso.max, { detto: "carica" }) : `<span class="poco">${esc(cariche(g.uso.restano, g.uso.max))}</span>`) : "", lista(g.voci.map(voce)))).join("")}
    ${t.doni.length ? gruppo("doni", "Da doni e talenti", "", lista(t.doni.map(voce))) : ""}${tolti(D, "inc")}`;
}

/* ---------- Abilità ---------- */
/* sul telefono Abilità e Privilegi si scambiano con il selettore; sul computer hanno ciascuna la sua voce nel menu */
const DUE = ora => scelta(v => `data-vai="${v}"`, [["abilita", "Abilità"], ["privilegi", "Privilegi"]], ora);
function abilita(d, { C, X }) {
  const una = ([n, v, f, apre, doppia]) => `<button type="button" class="ab${f ? " forte" : ""}${su(apre)}" data-apri="${esc(apre)}"><span>${esc(n)}${doppia ? `<small class="sr"> maestria</small>` : ""}</span><span class="n">${v}</span></button>`;
  return `${testa("Abilità", piu("kv", d.tel ? "Aggiungi" : "Una competenza"))}${d.tel ? DUE("abilita") : ""}<div data-mk="abilita">
    ${fatti([[sg(X.P), "competenza", "num:comp"], [X.passive.percezione, "Percezione passiva", "num:pp"], ...(d.tel ? [] : [[X.passive.indagare, "Indagare passiva", "num:ab:Indagare"], [X.passive.intuizione, "Intuizione passiva", "num:ab:Intuizione"]])])}
    <div class="car" style="--col:3">${AB.map(k => `<div><header><button type="button" class="car-t" data-apri="num:${k}"><h2>${ABL[k]}<span>${X.scores[k]}</span></h2><span class="n">${sg(X.M[k])}</span></button></header>${[["Tiro salvezza", sg(X.saves[k]), !!X.tsComp[k], `num:ts:${k}`], ...X.skills.filter(s => s.a === k).map(s => [s.n, sg(s.v), s.p, `num:ab:${s.n}`, s.m])].map(una).join("")}</div>`).join("")}</div>
    <p class="poco" style="margin-top:30px">In oro quelle in cui ${F.ctx.master ? "ha" : "hai"} competenza.</p></div>`;
}

/* ---------- Privilegi: il cammino ---------- */
function privilegi(d, D) {
  const { C, S, X } = D, col = vociStemma(C.stemma).colore, lv = F.livello(), ris = tabellaRisorse(C, S, X), quando = {};
  nelTurno(C, S, X, possibilita(datiTurno(C, S, opzioni()), { chiave: "scheda", reazione: true, vivi: [], pozioniBonus: opzioni().pozioniBonus })).forEach(g => g.voci.forEach(v => { const k = nudo(v.nome); if (!v.comune && !quando[k]) quando[k] = { azione: "azione", bonus: "azione bonus", reazione: "reazione", colpisci: "quando colpisci" }[g.k] || ""; }));
  const c = cammino(C, S, X, { risorse: ris, quando });
  const dice = p => { const u = p.usi; return u && !u.restano ? (u.max > 1 ? "finiti" : "già usato") : [p.quando || p.da, u && u.max > 1 ? `${u.restano} su ${u.max}` : ""].filter(Boolean).join(", "); };
  const passo = p => `<li class="passo${su(p.apri)}"><button type="button" data-apri="${p.apri}">${medaglio(p.figura, col, { usi: p.usi ? p.usi.restano / Math.max(1, p.usi.max) : null })}${p.liv ? `<span class="liv n">${p.liv}°</span>` : ""}<b>${esc(p.nome)}</b><small>${esc(dice(p))}</small></button></li>`;
  const poi = (g, p) => `<li class="passo poi${su(`gru:${p.gruppo}`)}"><button type="button" data-apri="gru:${esc(p.gruppo)}">${medaglio(p.figura, col, { poi: true })}<span class="liv n">${p.liv}°</span><b>${esc(p.nome)}</b><small>il prossimo</small></button></li>`;
  const scelte = elencoScelte(lv.daFare, F.scrive()), n = d.tel ? 3 : 5, quanti = g => Math.min(n, Math.max(g.poteri.length, Math.ceil(g.titolo.length / 13)));
  return `${testa("Privilegi", piu("priv"))}${d.tel ? DUE("privilegi") : ""}<div data-mk="privilegi">
    ${scelte ? `<section class="da-scegliere"><header><h2>Da scegliere</h2></header>${scelte}</section>` : ""}
    ${c.classi.map(g => `<section class="classe" data-mk="c${esc(g.id)}"><header><h2><button type="button" data-apri="gru:${esc(g.id)}">${esc(g.nome)}</button></h2><span class="poco">livello ${g.livello}${g.sotto ? `, ${esc(g.sotto)}` : ""}</span></header><ol class="cammino">${g.poteri.map(passo).join("")}${g.poi ? poi(g, g.poi) : ""}</ol></section>`).join("")}
    <div class="gruppi">${c.altri.map(g => `<section style="--quanti:${quanti(g)}" data-mk="g${esc(g.id)}"><header><h2><button type="button" data-apri="gru:${esc(g.id)}">${esc(g.titolo)}</button></h2></header><ul class="cammino sciolto">${g.poteri.map(passo).join("")}</ul></section>`).join("")}</div>
    <section data-mk="competenze"><header><h2>Competenze</h2>${piu("kv", "Una competenza")}</header>${C.kv.length ? `<dl class="comp">${C.kv.map(([a, b], i) => `<div><dt>${esc(a)}</dt><dd><button type="button" data-apri="kv:${i}">${esc(b)}</button></dd></div>`).join("")}</dl>` : `<p class="poco">Lingue, strumenti, armature: con «Una competenza» le scrivi tu.</p>`}</section>
    <div class="sotto-l">${lv.righe.length ? `<button type="button" class="b piccolo" data-apri="scelte">Le scelte dei livelli</button>` : ""}${lv.puoSalire && F.scrive() ? `<button type="button" class="b piccolo" data-fa="sali">Sali di livello</button>` : ""}${lv.puoAnnullare ? ANNULLA_LIV : ""}${tolti(D, "priv")}</div></div>`;
}

/* ---------- Zaino ---------- */
export const magicoDi = r => { const d = r.d; if (!d) return ""; const n = (d.arma && d.arma.magic) || (d.difesa && d.difesa.bonus) || 0; return n > 0 ? `+${n}` : d.raro || d.sint ? "*" : ""; };
function zaino(d, D) {
  const { S, C, X } = D, sez = zainoASezioni(S), max = maxSintonia(S, C), n = (S.attuned || []).length;
  const cosa = r => riga({ apre: `ogg:${r.i}`, cl: "roba", n: conPiu(esc(r.nome), magicoDi(r)), s: esc(inFila(F.tenuto(r) ? "il gruppo non sa che cos'è" : r.sotto.replaceAll(" · ", ", "), r.addosso && "addosso", r.sintonia && "in sintonia")), dopo: `<span class="dopo">${r.n !== 1 ? `<span class="n">${r.n}</span>` : ""}${FR}</span>` });
  const una = s => `<section data-mk="z${esc(s.id)}"><header><h2>${esc(s.nome)}</h2></header>${s.righe.length ? lista(s.righe.map(cosa)) : `<p class="poco">Ancora vuota. Apri una cosa e scegli dove sta.</p>`}</section>`;
  const parte = (S.daParte || []).map(v => { const nome = rigaZaino(v.t, []).nome, era = [v.indossato && "addosso", v.sintonia && "in sintonia", v.armi.length && "tra gli attacchi"].filter(Boolean), dal = v.dal ? `dal ${new Date(v.dal).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : "";
    return `<div class="riga roba ferma"><span><b>${esc(nome)}</b><small>${esc(inFila(dal, era.length ? `era ${elencoNomi(era)}` : ""))}</small></span><span class="dopo"><button type="button" class="b piccolo" data-riprendi="${v.id}">Riprendi</button><button type="button" class="via" data-scorda="${v.id}" aria-label="Togli per sempre ${esc(nome)}">${ico("chiudi")}</button></span></div>`; });
  const pezzi = pezziCa(X);
  return `${testa("Zaino", piu("ogg"))}<div class="purse" id="purse" data-mk="purse" data-fermo></div>
    ${d.tel ? sez.map(una).join("") : `<div class="due-z">${dueColonne(sez).map(c => `<div>${c.map(una).join("")}</div>`).join("")}</div>`}
    ${parte.length ? `<section data-mk="parte"><header><h2>Da parte</h2><span class="poco">non conta nei numeri</span></header>${lista(parte)}</section>` : ""}
    <div class="fondo-z"><p class="poco${n > max ? " troppe" : ""}">In sintonia ${n} su ${max}</p>${F.scrive() ? `<button type="button" class="b piccolo" data-apri="sezioni">Sistema le sezioni</button>` : ""}</div>
    ${pezzi ? `<p class="poco"><button type="button" data-apri="num:ca">CA ${X.ca}</button>: ${esc(pezzi.map(([a, v]) => `${a} ${v}`).join(", "))}.${F.scrive() && caScritta(S, X.voci) != null ? ` <button type="button" class="b piccolo" data-ca-mano>Torna alla CA scritta a mano (${S.ca})</button>` : ""}</p>` : ""}`;
}
const note = (d, { S }) => `${testa("Note")}<textarea class="nota-g" id="notes" placeholder="Appunti, nomi, cose da ricordare" aria-label="Note di sessione">${esc(S.notes || "")}</textarea>`;

export const PAGINE_GIOCO = { scheda, magia, abilita, privilegi, zaino, note };
