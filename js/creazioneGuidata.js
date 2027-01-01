/* Creazione guidata di un personaggio: una domanda alla volta nella finestra a passi (js/passi.js).
   La apre il master dalla pagina Campagna (e sceglie chi lo gioca), o un giocatore dal pannello «Chi sei» (è suo).
   Chi è, razza, classe, caratteristiche, background, abilità, equipaggiamento, riepilogo (con il livello da cui parte). I conti e i controlli stanno in js/regole/creazione.js, provati dai test:
   qui ci sono i passi, i tocchi e il salvataggio nel gruppo (campagna/gruppo).
   Sul computer (css/pc.css) i passi stanno tutti a sinistra, ognuno con quello che si è già deciso, e ci si torna con un clic. */
import { CLASSI } from "./classi/index.js";
import { componi } from "./classi/componi.js";
import { opzioni } from "./campagna.js";
import { RAZZE, BACKGROUND, SERIE, PUNTI, razzaDi, bonusRazza as bonusDi, backgroundDi, costoPunti, punteggiValidi, problemi, creaPersonaggio, conPunteggio, conMetodo } from "./regole/creazione.js";
import { AB, ABN, ABL, SK, mod, sg, clone, calcola, normalizza } from "./regole/base.js";
import { SERVE } from "./regole/abilita.js";
import { inBreveClasse } from "./regole/multiclasse.js";
import { ARMI, arma } from "./regole/armi.js";
import { DOTAZIONI } from "./regole/equipaggiamento.js";
import { nuovoId, conPersonaggio, persona } from "./regole/gruppo.js";
import { livelloGruppo } from "./regole/livelli.js";
import { gruppoAttuale, nomeDi, PERSONAGGI } from "./personaggi/index.js";
import { salvaGruppo } from "./gruppo.js";
import { finestra } from "./passi.js";
import { asiHtml, asiScritto, asiTocco, talentoInVista } from "./aumento.js";
import { talento } from "./regole/talenti.js";
import { prontoAsi, statoAsi } from "./regole/aumenti.js";
import { MANUALI } from "./regole/origine.js";
import { icona } from "./icone.js";
import { invito, suComputer } from "./schermo.js";
import { cuore, medaglio, scudo, stemma, stemmaDi, tinte, vociStemma, COLORI_STEMMA, FIGURE_STEMMA } from "./stemmi.js";
import { sceltaStemma, toccoStemma } from "./disegno/sceltaStemma.js";
import { sten } from "./disegno/pezzi.js";
import { figuraClasse } from "./regole/qualeFigura.js";
import * as Seg from "./creazioneSeguace.js";

function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const $ = id => document.getElementById(id);
const NOMI = SK.map(s => s[0]);
const NUMERI = ["nessuna", "una", "due", "tre", "quattro", "cinque", "sei"];
const unici = v => [...new Set(v)];
const a = n => n === 1 ? "una caratteristica" : `${NUMERI[n]} caratteristiche`;
const elenco = v => v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} e ${v.at(-1)}`;
const articolo = nome => `${/^(s[^aeiou]|z|gn|ps|x)/i.test(nome) ? "uno" : "un"} ${nome.toLowerCase()}`;
/* il passo del talento c'è solo per chi ne riceve uno dalla razza */
const TUTTI = ["chi", "razza", "classe", "punteggi", "background", "abilita", "talento", "equip", "riepilogo"];
const seguace = z => z.tipo === "seguace", passi = z => seguace(z) ? Seg.PASSI : TUTTI.filter(p => p !== "talento" || razza(z).talento), passo = z => passi(z)[z.passo];
const TITOLI = { ...Seg.TITOLI, chi: "Nome e stemma", razza: "Razza", classe: "Classe", punteggi: "Caratteristiche", background: "Background", abilita: "Abilità", talento: "Talento", equip: "Equipaggiamento", riepilogo: "Riepilogo" };

/* le due caratteristiche che servono di più a ogni classe (i consigli delle regole libere) */
const PRINCIPALI = { barbaro: ["for", "cos"], bardo: ["car", "des"], chierico: ["sag", "cos"], druido: ["sag", "cos"], guerriero: ["for", "cos"], ladro: ["des", "int"],
  mago: ["int", "cos"], monaco: ["des", "sag"], paladino: ["for", "car"], ranger: ["des", "sag"], stregone: ["car", "cos"], artefice: ["int", "cos"], warlock: ["car", "cos"] };
const principali = z => PRINCIPALI[z.classe] || [];
const METODI = [
  ["serie", "Serie fissa", "Sei numeri già pronti (15, 14, 13, 12, 10, 8): decidi a quale caratteristica va ciascuno."],
  ["punti", "27 punti", "Si parte da 8 dappertutto e si spendono 27 punti: fino al 13 ogni punto costa 1, il 14 e il 15 costano 2."],
  ["mano", "A mano", "Scrivi i numeri usciti dai dadi (di solito quattro d6, togliendo il più basso): da 3 a 18."],
];

/* di: chi lo crea è un giocatore, e il personaggio è suo (null = è il master, che sceglie) · dopo(id): appena è nato */
let D = { archivio: null, avvisa: () => {}, di: null, dopo: () => {} };
let Z = null;   // lo stato della creazione in corso, null se la finestra è chiusa

/* il primo colore che nessun personaggio usa ancora: così gli stemmi si distinguono a colpo d'occhio */
const usati = () => Object.values(PERSONAGGI).map(C => vociStemma(C.stemma));
function stemmaLibero() {
  const v = usati(), colore = COLORI_STEMMA.find(c => !v.some(x => x.colore === c)) || COLORI_STEMMA[0], figura = FIGURE_STEMMA.find(f => !v.some(x => x.figura === f)) || FIGURE_STEMMA[0];
  return stemmaDi(figura, colore);
}

/* a che livello è il gruppo: si guardano le schede di chi gioca adesso */
async function guardaGruppo(z) {
  const g = gruppoAttuale(), tutti = Object.keys(g.personaggi).filter(k => PERSONAGGI[k]), vivi = tutti.filter(k => !g.personaggi[k].congedo), ids = vivi.length ? vivi : tutti;   // se non gioca più nessuno vale il livello di chi c'era
  const livelli = await Promise.all(ids.map(k => D.archivio.leggi(`personaggi/${k}`).then(d => (d && d.level) || PERSONAGGI[k].def.level, () => PERSONAGGI[k].def.level)));
  if (Z !== z || !livelli.length) return;
  z.gruppo = livelloGruppo(livelli); if (!z.livelloToccato) z.livello = z.gruppo;
  if (passo(z) === "riepilogo" && !z.salvo) disegna();
}
/** Apre la creazione guidata. */
export function apriCreazione(d) {
  D = { archivio: null, avvisa: () => {}, di: null, dopo: () => {}, ...d };
  Z = { tipo: "pg", seg: Seg.nuovo(), passo: 0, fin: 0, msg: "", salvo: false, nome: "", stemma: stemmaLibero(), di: D.di || "", femminile: false,
    livello: 1, gruppo: 0, livelloToccato: false,
    razza: "", variante: "", altra: { nome: "", bonus: {}, vel: "9" }, liberi: [], liberiDue: [], abilitaRazza: [], talento: null, altri: false,
    classe: "", metodo: "serie", punteggi: null, toccati: false,
    background: "", altro: { nome: "", abilita: [] }, abilita: [], equip: null };
  Z.f = finestra({ chiave: "creazione", titolo: "Nuovo personaggio", onClick: clic, onIndietro: indietro, onChiudi: () => { Z = null; },
    modificata: () => !!Z && !Z.salvo && (Z.passo > 0 || !!Z.nome.trim()) });
  disegna(true); guardaGruppo(Z);
  if ($("cgNome")) $("cgNome").focus();
}

/* ---------- dalle scelte ai dati che le regole si aspettano ---------- */
const numero = t => { const n = parseFloat(String(t).replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : 9; };
const bonusPuliti = b => Object.fromEntries(AB.map(k => [k, Math.max(-2, Math.min(3, parseInt(b[k], 10) || 0))]).filter(([, n]) => n));
function scelte(z) {
  return {
    id: "", nome: z.nome, stemma: z.stemma, femminile: z.femminile,
    razza: z.razza === "altra" ? { id: "altra", nome: z.altra.nome, bonus: bonusPuliti(z.altra.bonus), vel: numero(z.altra.vel) } : z.razza,
    variante: z.variante, liberi: z.liberi, liberiDue: z.liberiDue, ...(z.talento ? { talento: z.talento } : {}), abilitaRazza: z.abilitaRazza, classe: z.classe, punteggi: z.punteggi || {},
    background: z.background === "altro" ? { id: "altro", nome: z.altro.nome, abilita: z.altro.abilita } : sceglie(z.background) ? { id: z.background, abilita: z.altro.abilita } : z.background,
    abilita: z.abilita, ...(z.equip ? { equip: z.equip } : {}), finoAl: z.livello,
  };
}
/* un background che fa scegliere le sue due abilità */
const sceglie = id => !!(backgroundDi(id) || {}).abilitaLibere;
const razza = z => razzaDi(z.razza === "altra" ? { id: "altra", nome: z.altra.nome, bonus: bonusPuliti(z.altra.bonus), vel: numero(z.altra.vel) } : z.razza, z.variante) || { bonus: {} };
/* le abilità che arrivano da sole: dal background e dalla razza (quelle a scelta della razza no) */
function fisse(z) { const r = razza(z), b = backgroundDi(scelte(z).background) || {}; return { razza: r.abilita || [], background: b.abilita || [] }; }

/* una scelta ne tocca altre: cambiata la razza, la classe o il background, ciò che non vale più si toglie da solo */
function ripulisci(z) {
  const r = razza(z), cl = CLASSI[z.classe];
  if (!(r.varianti || []).some(v => v.id === z.variante)) z.variante = "";
  z.liberiDue = z.liberiDue.filter(k => !(k in r.bonus)).slice(0, r.liberiDue || 0);
  z.liberi = z.liberi.filter(k => !(k in r.bonus) && !z.liberiDue.includes(k)).slice(0, r.liberi || 0);
  if (!r.talento) z.talento = null;
  const tra = (backgroundDi(z.background) || {}).abilitaTra;
  z.altro.abilita = z.altro.abilita.filter(n => !(r.abilita || []).includes(n) && (!tra || tra.includes(n)));
  const f = fisse(z), gia = [...f.razza, ...f.background];
  z.abilitaRazza = r.abilitaLibere ? z.abilitaRazza.filter(n => !gia.includes(n) && (!r.abilitaTra || r.abilitaTra.includes(n))).slice(0, r.abilitaLibere) : [];
  z.abilita = cl ? z.abilita.filter(n => cl.creazione.abilita.tra.includes(n) && !gia.includes(n) && !z.abilitaRazza.includes(n)) : [];
}

/* cosa manca per passare al passo dopo: una frase, vuota se si può andare avanti */
function manca(z) {
  if (seguace(z) && passo(z) !== "chi") return Seg.manca(z, passo(z));
  const r = razza(z), cl = CLASSI[z.classe];
  switch (passo(z)) {
    case "chi": return z.nome.trim() ? "" : "Scrivi il nome.";
    case "razza": return !z.razza ? "Scegli una razza." : r.varianti && !z.variante ? `Manca una scelta: ${r.titoloVarianti.toLowerCase()}` : "";
    case "classe": return cl ? "" : "Scegli una classe.";
    case "punteggi":
      if (!punteggiValidi(z.metodo, z.punteggi)) return z.metodo === "mano" ? "Scrivi tutti e sei i punteggi: ognuno va da 3 a 18." : "I punteggi non tornano: ricontrollali.";
      return r.liberiDue && z.liberiDue.length !== r.liberiDue ? `Scegli ${a(r.liberiDue)} a cui dare +2.` : r.liberi && z.liberi.length !== r.liberi ? `Scegli ${a(r.liberi)} a cui dare +1.` : "";
    case "background":
      if (!z.background) return "Scegli un background.";
      return sceglie(z.background) && z.altro.abilita.length !== 2 ? "Scegli le due abilità del background." : "";
    case "abilita": {
      const q = cl.creazione.abilita.quante;
      if (z.abilita.length !== q) return `Scegli ${NUMERI[q]} abilità tra quelle della classe.`;
      return r.abilitaLibere && z.abilitaRazza.length !== r.abilitaLibere ? `Scegli ${r.abilitaLibere === 1 ? "l'abilità" : `le ${NUMERI[r.abilitaLibere]} abilità`} che dà la razza.` : "";
    }
    case "talento": return z.talento && prontoAsi(z.talento) ? "" : z.talento && z.talento.feat ? "Il talento chiede ancora una scelta." : "Scegli un talento.";
    default: return "";
  }
}
/* i valori di partenza del passo in cui si entra */
function prepara(z) {
  const p = passo(z), cl = CLASSI[z.classe];
  if (p === "base") Seg.carica(() => { if (Z === z && passo(z) === "base") disegna(); });
  if (p === "punteggi" && !z.punteggi) z.punteggi = conMetodo(z.metodo, null, principali(z));
  if (p === "talento" && !z.talento) z.talento = { ...statoAsi(), mode: "feat" };
  if (p === "equip" && !z.equip && cl) z.equip = clone(cl.creazione.equip);
}

/* ---------- i passi ---------- */
const fondo = (testo, attr = "data-cg-avanti") => `<div class="fondo colonna"><p class="gr-msg" id="cgMsg" role="alert">${esc(Z.msg)}</p>${suComputer() && Z.passo ? `<button class="btn" type="button" data-cg-indietro>Indietro</button>` : ""}<button class="btn up" type="button" ${attr}>${testo}</button></div>`;
const carta = (attr, scelta, nome, testo, numero = "", segno = "") => `<button class="carta${segno ? " c-segno" : ""}" type="button" ${attr} aria-pressed="${scelta}">${segno ? `<span class="app isola">${segno}</span>` : ""}<span class="c-nome"><b>${esc(nome)}</b><small>${esc(testo)}</small></span>${numero ? `<span class="c-num">${esc(numero)}</span>` : ""}</button>`;
const tasti = (voci, attr, scelte, spente = []) => voci.map(([id, n]) => `<button type="button" ${attr}="${esc(id)}" aria-pressed="${scelte.includes(id)}"${spente.includes(id) ? " disabled" : ""}${SERVE[id] ? ` title="${esc(SERVE[id])}"` : ""}>${esc(n)}</button>`).join("");
const tutte = NOMI.map(n => [n, n]);

function passoChi(z) {
  const g = gruppoAttuale();
  return `<p class="domanda">Chi è?</p>
    <div class="seg">${tasti([["pg", "Personaggio"], ["seguace", "Seguace"]], "data-cg-tipo", [z.tipo])}</div>
    <p class="aiuto">${seguace(z) ? "Un compagno di viaggio che qualcuno di voi muove, anche in combattimento. Ha una scheda più semplice e sale con il gruppo." : "Chi giochi tu: razza, classe e storia si scelgono nei prossimi passi."}</p>
    <div class="cg-chi"><span class="cg-stemma" id="cgStemma">${stemma(z.stemma, { piena: true })}</span>
      <label class="campo-m"><span class="lbl">Nome</span><input id="cgNome" data-cg="nome" type="text" maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(z.nome)}"></label></div>
    <p class="lbl-sez">Il suo stemma</p>
    <div class="app isola" style="${tinte(z.stemma)}">${sceltaStemma(z.stemma)}</div>
    ${D.di ? "" : `<p class="lbl-sez">Chi ${z.femminile ? "la" : "lo"} gioca</p>
    <div class="seg">${tasti([["", "Nessuno"], ...g.giocatori.map(x => [x.id, nomeDi(x.id)])], "data-cg-di", [z.di])}</div>
    <p class="hint">Chi ${z.femminile ? "la" : "lo"} gioca se ${z.femminile ? "la" : "lo"} ritrova tra le sue schede. Si cambia quando vuoi dalla pagina Campagna.</p>`}
    <p class="lbl-sez">Nei messaggi dell'app</p>
    <div class="seg">${tasti([["0", "Lui"], ["1", "Lei"]], "data-cg-lei", [z.femminile ? "1" : "0"])}</div>
    ${fondo("Avanti")}`;
}

function dentroRazza(z, r) {
  if (r.varianti) return `<div class="cg-dentro"><p class="lbl-sez">${esc(r.titoloVarianti)}</p>
    <div class="seg ms-abilita">${tasti(r.varianti.map(v => { const n = v.nome.replace(/^Drago /, ""); return [v.id, `${n[0].toUpperCase()}${n.slice(1)}${v.res ? ` · ${v.res[0].toLowerCase()}` : ""}`]; }), "data-cg-variante", [z.variante])}</div></div>`;
  if (r.altra) return `<div class="cg-dentro"><label class="campo-m"><span class="lbl">Nome della razza</span><input data-cg="altra.nome" type="text" maxlength="30" autocomplete="off" value="${esc(z.altra.nome)}"></label>
    <p class="lbl-sez">Bonus alle caratteristiche</p>
    <div class="ms-griglia">${AB.map(k => `<label class="campo-m"><span class="lbl">${ABL[k]}</span><input type="text" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="0" data-cg-bonus="${k}" value="${esc(z.altra.bonus[k] ?? "")}"></label>`).join("")}</div>
    <label class="campo-m"><span class="lbl">Velocità (m)</span><input data-cg="altra.vel" type="text" inputmode="decimal" maxlength="4" autocomplete="off" value="${esc(z.altra.vel)}"></label></div>`;
  return "";
}
function passoRazza(z) {
  const altri = RAZZE.filter(r => r.fonte), una = r => carta(`data-cg-razza="${r.id}"`, z.razza === r.id, r.nome, r.fonte ? `${r.testo} (${MANUALI[r.fonte] || r.fonte})` : r.testo) + (z.razza === r.id ? dentroRazza(z, r) : "");
  return `<p class="domanda">Di che razza è?</p>
    <div class="carte">${RAZZE.filter(r => !r.fonte && !r.altra).map(una).join("")}</div>
    <details class="apribile cg-altri"${z.altri || altri.some(r => r.id === z.razza) ? " open" : ""}><summary><span class="ap-testo"><b>Da altri manuali</b><small>Chiedi al master se si possono usare</small></span><span class="ap-n">${altri.length}</span>${icona("giu", "apri")}</summary>
      <div class="ap-corpo"><div class="carte">${altri.map(una).join("")}</div></div></details>
    <div class="carte">${una(RAZZE.at(-1))}</div>
    ${fondo("Avanti")}`;
}

const creabili = () => Object.values(CLASSI).filter(c => c.creazione).sort((a, b) => a.nome.localeCompare(b.nome, "it"));
function passoClasse(z) {
  const { colore } = vociStemma(z.stemma);
  return `<p class="domanda">Qual è la sua classe?</p>
    <div class="carte">${creabili().map(c => carta(`data-cg-classe="${c.id}"`, z.classe === c.id, c.nome, inBreveClasse(c.id), `d${c.dadoVita}`, medaglio(figuraClasse(c.id), colore))).join("")}</div>
    <p class="hint">Il numero a destra è il dado vita: più è grande, più punti ferita guadagna a ogni livello.</p>
    ${fondo("Avanti")}`;
}

const bonusRazza = (z, r, k) => bonusDi(scelte(z))[k];
function totale(z, r, k) {
  const v = z.punteggi[k]; if (!Number.isInteger(v)) return "";
  const t = v + bonusRazza(z, r, k);
  return `${t}<small>${sg(mod(t))}</small>`;
}
function passoPunteggi(z) {
  const r = razza(z), cl = CLASSI[z.classe], princ = principali(z), p = z.punteggi;
  const spesi = costoPunti(p), rimasti = spesi == null ? 0 : PUNTI - spesi;
  const comando = k => {
    const v = p[k];
    if (z.metodo === "serie") return `<select data-cg-serie="${k}" aria-label="${ABL[k]}">${SERIE.map(n => `<option${n === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
    if (z.metodo === "mano") return `<input type="text" inputmode="numeric" maxlength="2" autocomplete="off" data-cg-mano="${k}" aria-label="${ABL[k]}" value="${esc(v ?? "")}">`;
    const puo = n => conPunteggio("punti", p, k, n) !== p;
    return `<span class="stepper"><button class="btn step" type="button" data-cg-meno="${k}" aria-label="${ABL[k]}: un punto in meno"${puo(v - 1) ? "" : " disabled"}>−</button><b>${v}</b>` +
      `<button class="btn step" type="button" data-cg-piu="${k}" aria-label="${ABL[k]}: un punto in più"${puo(v + 1) ? "" : " disabled"}>+</button></span>`;
  };
  return `<p class="domanda">Le sue caratteristiche</p>
    <div class="seg">${tasti(METODI, "data-cg-metodo", [z.metodo])}</div>
    <p class="aiuto">${METODI.find(m => m[0] === z.metodo)[2]}</p>
    <div class="cg-punteggi">${AB.map(k => { const b = bonusRazza(z, r, k);
      return `<div class="cg-riga${princ.includes(k) ? " cg-serve" : ""}"><span class="cg-nome"><b>${ABL[k]}</b>${b ? `<small>${sg(b)} dalla razza</small>` : ""}</span>${comando(k)}<span class="cg-tot" data-cg-tot="${k}">${totale(z, r, k)}</span></div>`; }).join("")}</div>
    ${z.metodo === "punti" ? `<p class="cg-punti">Punti da spendere: <b>${rimasti}</b> su ${PUNTI}</p>` : ""}
    <p class="hint">A destra il punteggio finale e il suo modificatore, cioè quello che si somma ai tiri.${princ.length && cl ? ` Per ${articolo(cl.nome)} contano soprattutto ${elenco(princ.map(k => ABL[k]))}.` : ""}</p>
    ${[["liberiDue", 2], ["liberi", 1]].filter(([k]) => r[k]).map(([quali, n]) => `<p class="lbl-sez">${esc(r.nome)}: +${n} a ${a(r[quali])} a scelta</p>
      <div class="seg">${tasti(AB.filter(k => !(k in r.bonus)).map(k => [k, ABL[k]]), `data-cg-${n === 2 ? "due" : "libero"}`, z[quali], n === 1 ? z.liberiDue : [])}</div>`).join("")}
    ${fondo("Avanti")}`;
}

function passoBackground(z) {
  const diRazza = razza(z).abilita || [];
  const dentro = b => `<div class="cg-dentro">${b.altro ? `<label class="campo-m"><span class="lbl">Nome del background</span><input data-cg="altro.nome" type="text" maxlength="30" autocomplete="off" value="${esc(z.altro.nome)}"></label>` : ""}
    <p class="lbl-sez">Le sue due abilità</p><div class="seg ms-abilita">${tasti(b.abilitaTra ? b.abilitaTra.map(n => [n, n]) : tutte, "data-cg-bgab", z.altro.abilita, diRazza)}</div>
    ${diRazza.length ? `<p class="hint">${elenco(diRazza)}: ce l'ha già dalla razza.</p>` : ""}</div>`;
  return `<p class="domanda">Cosa faceva prima?</p>
    <p class="aiuto">Il background è la vita del personaggio prima dell'avventura: dà due abilità e qualche oggetto.</p>
    <div class="carte">${BACKGROUND.map(b => carta(`data-cg-bg="${b.id}"`, z.background === b.id, b.nome, b.testo + (b.abilita && b.id !== "accolito" ? ` ${elenco(b.abilita)}.` : "")) + (z.background === b.id && b.abilitaLibere ? dentro(b) : "")).join("")}</div>
    ${fondo("Avanti")}`;
}

/* sul computer c'è posto per dire a che cosa serve ogni abilità, e quanto ci sommerebbe al 1° livello */
function carteAbilita(z, r, tra, spente) {
  const bonus = n => { const k = SK.find(s => s[0] === n)[1], v = (z.punteggi || {})[k]; return Number.isInteger(v) ? sg(mod(v + bonusRazza(z, r, k)) + 2) : ""; };
  return `<div class="carte">${tra.map(n => carta(`data-cg-ab="${esc(n)}"${spente.includes(n) ? " disabled" : ""}`, z.abilita.includes(n), n, SERVE[n], bonus(n))).join("")}</div>`;
}
function passoAbilita(z) {
  const cl = CLASSI[z.classe], r = razza(z), f = fisse(z), gia = unici([...f.background, ...f.razza]);
  const { quante, tra } = cl.creazione.abilita, spente = [...gia, ...z.abilitaRazza];
  const da = [f.background.length ? `${elenco(f.background)} dal background` : "", f.razza.length ? `${elenco(f.razza)} dalla razza` : ""].filter(Boolean);
  return `<p class="domanda">In cosa è competente?</p>
    <p class="aiuto">${articolo(cl.nome).replace(/^u/, "U")} ne sceglie ${NUMERI[quante]} tra queste: scelte ${z.abilita.length} su ${quante}.</p>
    ${suComputer() ? carteAbilita(z, r, tra, spente) : `<div class="seg ms-abilita">${tasti(tra.map(n => [n, n]), "data-cg-ab", z.abilita, spente)}</div>`}
    ${da.length ? `<p class="hint">Ha già ${da.join(" e ")}.</p>` : ""}
    ${r.abilitaLibere ? `<p class="lbl-sez">${esc(r.nome)}: ${r.abilitaLibere === 1 ? "un'altra" : `altre ${NUMERI[r.abilitaLibere]}`} a scelta (${z.abilitaRazza.length} su ${r.abilitaLibere})</p>
      <div class="seg ms-abilita">${tasti(r.abilitaTra ? r.abilitaTra.map(n => [n, n]) : tutte, "data-cg-abr", z.abilitaRazza, [...gia, ...z.abilita])}</div>` : ""}
    ${fondo("Avanti")}`;
}

/* il talento della razza: le stesse domande di quando si sale di livello, con i punteggi e le abilità scelti fin qui */
function passoTalento(z) {
  const s = scelte(z), P = creaPersonaggio({ ...s, talento: null, id: "anteprima" }, CLASSI); const X = { skills: SK.map(([n]) => ({ n, p: P.skills.includes(n) })) };
  return `<p class="domanda">Che talento ha?</p><p class="aiuto">Lo dà la razza: uno solo, dal 1° livello.</p>
    <div class="choice cg-talento">${asiHtml(z.talento, { S: P.def, X, magia: !!CLASSI[z.classe].magia(1), armature: CLASSI[z.classe].armature || [], etichette: P.tags, tasha: (opzioni() || {}).tasha, solo: "feat" })}</div>
    ${fondo("Avanti")}`;
}

const opzioniArmi = () => [["semplice", "Armi semplici"], ["da guerra", "Armi da guerra"]]
  .map(([cat, t]) => `<optgroup label="${t}">${ARMI.filter(a => a.cat === cat).map(a => `<option>${esc(a.n)}</option>`).join("")}</optgroup>`).join("");
function passoEquip(z) {
  const e = z.equip, b = backgroundDi(scelte(z).background) || {};
  const riga = (testo, sotto, attr) => `<li><span class="riga-t"><b>${esc(testo)}</b>${sotto ? `<small>${esc(sotto)}</small>` : ""}</span><button class="btn link" type="button" ${attr} aria-label="Togli ${esc(testo)}">Togli</button></li>`;
  const danni = n => { const a = arma(n); return !a ? "" : a.dice[1] === 1 ? a.note : `${a.dice[0]}d${a.dice[1]} ${a.t.toLowerCase()}${a.note ? ` · ${a.note}` : ""}`; };
  return `<p class="domanda">Cosa porta con sé?</p>
    <p class="aiuto">La dotazione di partenza della classe: togli o aggiungi quello che serve. Dopo si cambia tutto dalla pagina Inventario.</p>
    <p class="lbl-sez">Armi</p>
    ${e.armi.length ? `<ul class="cg-lista">${e.armi.map((n, i) => riga(n, danni(n), `data-cg-via-arma="${i}"`)).join("")}</ul>` : `<p class="hint">Nessun'arma: combatterà a mani nude.</p>`}
    <label class="campo-m"><span class="lbl">Aggiungi un'arma</span><select data-cg-arma><option value="">Scegli…</option>${opzioniArmi()}</select></label>
    <p class="lbl-sez">Armature e oggetti</p>
    ${e.oggetti.length ? `<ul class="cg-lista">${e.oggetti.map((n, i) => riga(n, e.indossa.includes(n) ? "Addosso" : DOTAZIONI[n] ? DOTAZIONI[n].join(", ") : "", `data-cg-via-ogg="${i}"`)).join("")}</ul>` : ""}
    <div class="cg-aggiungi"><label class="campo-m"><span class="lbl">Aggiungi un oggetto</span><input id="cgOgg" type="text" maxlength="60" autocomplete="off"></label><button class="btn" type="button" data-cg-ogg>Aggiungi</button></div>
    ${b.oggetti && b.oggetti.length ? `<p class="hint">Dal background riceve anche: ${esc(b.oggetti.join(", "))}.</p>` : ""}
    ${fondo("Avanti")}`;
}

/* i numeri come li mostrerà la scheda: la scheda nuova si unisce alla sua classe e si fa il conto vero */
function anteprima(P) {
  try {
    const C = componi(P, CLASSI, opzioni), S = normalizza(C.def, {}), X = calcola(C, S), st = C.passo({ ...S, level: 0 }, P.classe);
    return { ca: X.ca, attacchi: X.atk.map(a => `${a.n} ${sg(a.hit)}`), daFare: !!(st.stile || (st.scelte && st.scelte.length)) };
  } catch (_) { return { ca: P.def.ca, attacchi: P.def.weapons.map(w => w.n), daFare: false }; }
}
function passoRiepilogo(z) {
  const s = scelte(z), guai = problemi(s, CLASSI);
  if (guai.length) return `<p class="domanda">Manca ancora qualcosa</p>
    <ul class="cg-problemi">${guai.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
    <p class="hint">${suComputer() ? "Torna al passo giusto dall'elenco a sinistra" : "Torna indietro con la freccia in alto"} e sistema questi punti.</p>`;
  const P = creaPersonaggio({ ...s, id: "anteprima" }, CLASSI), d = P.def, a = anteprima(P), g = gruppoAttuale();
  const chi = g.giocatori.some(x => x.id === z.di);
  const voce = (t, v) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`, cella = (t, v, sotto = "") => `<span><small>${t}</small><b>${esc(v)}</b>${sotto ? `<i>${esc(sotto)}</i>` : ""}</span>`;
  /* lo stendardo com'è sul Tavolo: il cuore e lo scudo sono quelli che avrà sulla scheda */
  return `<div class="app isola" style="${tinte(P.stemma)}">${sten({ cl: "teso", tinta: P.stemma, nome: P.name, dentro: `${stemma(P.stemma, { piena: true })}<div class="apre"><b class="nome">${esc(P.name)}</b><small>${esc(CLASSI[z.classe].nome)} 1</small></div>
      <span class="due" role="img" aria-label="${d.maxhp} punti ferita">${cuore(1, d.maxhp)}<small>PF</small></span><span class="due" role="img" aria-label="Classe Armatura ${a.ca}">${scudo(a.ca)}<small>CA</small></span>` })}</div>
    <div class="cg-car">${AB.map(k => cella(ABN[k], d.scores[k], sg(mod(d.scores[k])))).join("")}</div>
    <dl class="cg-voci">${suComputer() ? "" : voce("Razza", P.tags[0]) + voce("Background", P.tags[1]) /* sul computer si leggono già nell'elenco dei passi */}${voce("Velocità", d.speed)}${voce("Abilità", P.skills.join(", "))}${voce("Attacchi", a.attacchi.join(", ") || "Nessun'arma")}${
      D.di ? "" : voce(`${z.femminile ? "La" : "Lo"} gioca`, chi ? persona(g, z.di) || nomeDi(z.di) : `Nessuno: ${z.femminile ? "la" : "lo"} apri tu dal Tavolo`)}</dl>
    <div class="cg-riga cg-livello"><span class="cg-nome"><b>Parte dal livello</b><small>${z.gruppo ? `il gruppo è al ${z.gruppo}` : "di solito si comincia dal 1"}</small></span>
      <span class="stepper"><button class="btn step" type="button" data-cg-liv="-1" aria-label="Un livello in meno"${z.livello <= 1 ? " disabled" : ""}>−</button><b aria-live="polite">${z.livello}</b><button class="btn step" type="button" data-cg-liv="1" aria-label="Un livello in più"${z.livello >= 20 ? " disabled" : ""}>+</button></span></div>
    <p class="hint">${z.livello > 1 ? `I numeri qui sopra sono del 1° livello: dalla sua scheda sale subito fino al ${z.livello}, e a ogni livello si sceglie cosa prendere. ` : a.daFare ? "Le scelte di classe del 1° livello si fanno alla prima apertura della sua scheda. " : ""}${invito("Tutto si corregge quando vuoi dalla sua scheda: tocca quello che vuoi cambiare.")}</p>
    ${fondo("Crea il personaggio", "data-cg-crea")}`;
}

const DISEGNI = { chi: passoChi, razza: passoRazza, classe: passoClasse, punteggi: passoPunteggi, background: passoBackground, abilita: passoAbilita, talento: passoTalento, equip: passoEquip, riepilogo: passoRiepilogo };
/* il comando su cui si era: dopo un ridisegno dello stesso passo torna lì (chi usa la tastiera non perde il posto) */
function selettore(el) {
  if (el.id) return `#${CSS.escape(el.id)}`;
  const a = [...el.attributes].find(x => x.name.startsWith("data-cg"));
  return a ? `${el.tagName.toLowerCase()}[${a.name}="${CSS.escape(a.value)}"]` : null;
}
/* a sinistra, sul computer: i passi, e sotto a quelli già fatti che cosa si è scelto */
function deciso(z, passo) {
  if (seguace(z) && passo !== "chi") return Seg.deciso(z, passo);
  const p = z.punteggi, r = razza(z);
  switch (passo) {
    case "chi": return z.nome.trim();
    case "razza": return z.razza ? r.nome || "Un'altra razza" : "";
    case "classe": return (CLASSI[z.classe] || {}).nome || "";
    case "punteggi": return p && AB.every(k => Number.isInteger(p[k])) ? AB.map(k => p[k] + bonusRazza(z, r, k)).join(" · ") : "";
    case "background": return z.background ? (backgroundDi(scelte(z).background) || {}).nome || "Un altro background" : "";
    case "abilita": return z.abilita.join(", ");
    case "talento": return z.talento ? (talento(z.talento.feat) || { nome: z.talento.nome }).nome || "" : "";
    case "equip": return z.equip ? unici([...z.equip.armi, ...z.equip.oggetti]).join(", ") : "";
    default: return "";
  }
}
const indice = z => `<nav class="cg-passi" aria-label="I passi">${passi(z).map((p, i) => { const d = i <= z.fin ? deciso(z, p) : "";
  return `<button type="button" data-cg-vai="${i}"${i === z.passo ? ` aria-current="step"` : ""}${i > z.fin ? " disabled" : ""}><b>${TITOLI[p]}</b>${d ? `<small>${esc(d)}</small>` : ""}</button>`; }).join("")}</nav>`;
/* i pezzi che servono anche ai passi di un seguace (js/creazioneSeguace.js) */
const pezzi = () => ({ esc, fondo, carta, tasti, di: D.di });
function disegna(nuovoPasso = false) {
  if (!Z) return;
  const su = document.activeElement, dove = !nuovoPasso && su && su.closest && su.closest("#passi .passi-corpo") ? selettore(su) : null;
  const p = passo(Z), dentro = seguace(Z) && p !== "chi" ? Seg.DISEGNI[p](Z, pezzi()) : DISEGNI[p](Z);
  if (suComputer()) {
    const era = document.querySelector("#passi .cg-pagina"), y = !nuovoPasso && era ? era.scrollTop : 0;
    Z.f.mostra(`${indice(Z)}<div class="cg-pagina">${dentro}</div>`, { nuovoPasso });
    document.querySelector("#passi .cg-pagina").scrollTop = y;      // a scorrere è la pagina di destra, che è appena stata riscritta
  } else Z.f.mostra(dentro, { passo: Z.passo + 1, di: passi(Z).length, indietro: Z.passo > 0, nuovoPasso });
  const x = dove && document.querySelector(`#passi .passi-corpo ${dove}`);
  if (x) x.focus({ preventScroll: true });
}
/* scelta una carta che chiede altro (il drago, una razza o un background scritti a mano), quel pezzo si porta in vista da solo */
function mostraDentro() {
  const x = document.querySelector("#passi .cg-dentro");
  if (x) x.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/* ---------- i tocchi ---------- */
function avanti() {
  const t = manca(Z);
  if (t) { Z.msg = t; return disegna(); }
  Z.passo++; Z.fin = Math.max(Z.fin, Z.passo); Z.msg = ""; prepara(Z); disegna(true);
}
/* a un passo già visto si va direttamente; andando avanti ci si ferma al primo a cui, dopo una modifica, manca qualcosa */
function vai(i) {
  let p = Z.passo, t = "";
  if (i < p) p = i; else while (p < i && !(t = manca({ ...Z, passo: p }))) p++;
  Z.passo = p; Z.msg = t; prepara(Z); disegna(true);
}
function indietro() { if (Z && Z.passo > 0 && !Z.salvo) { Z.passo--; Z.msg = ""; disegna(true); } }
/* una scelta tra più voci: si accende e si spegne; oltre il numero concesso spiega come fare */
function alterna(z, lista, v, max) {
  if (lista.includes(v)) return lista.filter(x => x !== v);
  if (max === 1) return [v];
  if (lista.length >= max) { z.msg = invito(`Ne hai già scelte ${NUMERI[max] || max}: toccane una per toglierla.`); return lista; }
  return [...lista, v];
}
function nuovoOggetto(z) {
  const t = $("cgOgg") ? $("cgOgg").value.trim().slice(0, 60) : "";
  if (t) z.equip.oggetti.push(t); else z.msg = "Scrivi il nome dell'oggetto da aggiungere.";
}
function clic(e) {
  if (!Z || Z.salvo) return;
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const z = Z, d = b.dataset, ha = k => k in d;
  if (ha("cgAvanti")) return avanti();
  if (ha("cgVai")) return vai(+d.cgVai);
  if (ha("cgIndietro")) return indietro();
  if (ha("cgCrea")) return crea();
  z.msg = "";
  if (ha("figura") || ha("colore")) z.stemma = toccoStemma(z.stemma, b, z.nome);
  else if (ha("cgTipo")) { if (z.tipo !== d.cgTipo) { z.tipo = d.cgTipo; z.fin = 0; z.f.chiama(seguace(z) ? "Nuovo seguace" : "Nuovo personaggio"); } }
  else if (seguace(z) && Seg.tocco(z, d)) ;
  else if (ha("cgDi")) z.di = d.cgDi;
  else if (ha("cgLei")) z.femminile = d.cgLei === "1";
  else if (ha("cgLiv")) { z.livello = Math.max(1, Math.min(20, z.livello + +d.cgLiv)); z.livelloToccato = true; }
  else if (ha("cgRazza")) { z.razza = d.cgRazza; ripulisci(z); disegna(); return mostraDentro(); }
  else if (ha("cgVariante")) { z.variante = d.cgVariante; ripulisci(z); }
  else if (z.talento && asiTocco(z.talento, b)) { disegna(); return talentoInVista(document.getElementById("passi")); }
  else if (ha("cgClasse")) {
    if (z.classe !== d.cgClasse) { z.classe = d.cgClasse; z.equip = null; if (!z.toccati) z.punteggi = null; ripulisci(z); }
  }
  else if (ha("cgMetodo")) { z.metodo = d.cgMetodo; z.punteggi = conMetodo(z.metodo, z.punteggi, principali(z)); }
  else if (ha("cgMeno")) { z.punteggi = conPunteggio("punti", z.punteggi, d.cgMeno, z.punteggi[d.cgMeno] - 1); z.toccati = true; }
  else if (ha("cgPiu")) { z.punteggi = conPunteggio("punti", z.punteggi, d.cgPiu, z.punteggi[d.cgPiu] + 1); z.toccati = true; }
  else if (ha("cgDue")) { z.liberiDue = alterna(z, z.liberiDue, d.cgDue, razza(z).liberiDue); z.liberi = z.liberi.filter(k => !z.liberiDue.includes(k)); }
  else if (ha("cgLibero")) z.liberi = alterna(z, z.liberi, d.cgLibero, razza(z).liberi);
  else if (ha("cgBg")) { z.background = d.cgBg; ripulisci(z); disegna(); return mostraDentro(); }
  else if (ha("cgBgab")) { z.altro.abilita = alterna(z, z.altro.abilita, d.cgBgab, 2); ripulisci(z); }
  else if (ha("cgAb")) z.abilita = alterna(z, z.abilita, d.cgAb, CLASSI[z.classe].creazione.abilita.quante);
  else if (ha("cgAbr")) z.abilitaRazza = alterna(z, z.abilitaRazza, d.cgAbr, razza(z).abilitaLibere);
  else if (ha("cgViaArma")) z.equip.armi.splice(+d.cgViaArma, 1);
  else if (ha("cgViaOgg")) { const [via] = z.equip.oggetti.splice(+d.cgViaOgg, 1); if (!z.equip.oggetti.includes(via)) z.equip.indossa = z.equip.indossa.filter(n => n !== via); }
  else if (ha("cgOgg")) nuovoOggetto(z);
  else return;
  disegna();
}

const nelPasso = e => !!Z && !!e.target.closest && !!e.target.closest("#passi .passi-corpo");
/* ciò che si scrive entra nello stato senza ridisegnare il passo: il cursore resta dov'è */
document.addEventListener("input", e => {
  if (!nelPasso(e)) return;
  const t = e.target, d = t.dataset, z = Z;
  if (seguace(z) && Seg.scritto(z, t, pezzi())) { if (z.msg) { z.msg = ""; z.f.pezzo("#cgMsg", ""); } return; }
  if (z.talento && asiScritto(z.talento, t)) return;
  if (d.cg === "nome") {
    z.nome = t.value;
    z.f.pezzo("#cgStemma", stemma(z.stemma, { piena: true }));
  } else if (d.cg === "altra.nome") z.altra.nome = t.value;
  else if (d.cg === "altra.vel") z.altra.vel = t.value;
  else if (d.cg === "altro.nome") z.altro.nome = t.value;
  else if (d.cgBonus) z.altra.bonus[d.cgBonus] = t.value;
  else if (d.cgMano) {
    const n = parseInt(t.value, 10);
    z.punteggi = { ...z.punteggi, [d.cgMano]: Number.isInteger(n) ? n : null }; z.toccati = true;
    z.f.pezzo(`[data-cg-tot="${d.cgMano}"]`, totale(z, razza(z), d.cgMano));
  } else return;
  if (z.msg) { z.msg = ""; z.f.pezzo("#cgMsg", ""); }
});
document.addEventListener("toggle", e => { if (Z && e.target.matches && e.target.matches("#passi .cg-altri")) { if (e.target.matches(".cs-altre")) Z.seg.altre = e.target.open; else Z.altri = e.target.open; } }, true);
document.addEventListener("change", e => {
  if (!nelPasso(e)) return;
  const t = e.target, d = t.dataset, z = Z;
  if (d.cgSerie) { z.punteggi = conPunteggio("serie", z.punteggi, d.cgSerie, +t.value); z.toccati = true; }
  else if ("cgArma" in d && t.value) z.equip.armi.push(t.value);
  else return;
  z.msg = ""; disegna();
});
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || !nelPasso(e)) return;
  if (e.target.id === "cgNome") { e.preventDefault(); avanti(); }
  else if (e.target.id === "cgOgg") { e.preventDefault(); Z.msg = ""; nuovoOggetto(Z); disegna(); }
});

/* ---------- la nascita ---------- */
/* Il nome-chiave deve essere libero anche nell'archivio: un personaggio eliminato lascia lì la sua vecchia scheda,
   e uno nuovo con lo stesso nome se la ritroverebbe addosso. */
async function crea() {
  const z = Z, s = scelte(z);
  if (z.salvo || (seguace(z) ? !Seg.completo(z) || !z.nome.trim() : problemi(s, CLASSI).length)) return disegna();
  z.salvo = true; z.msg = ""; z.f.pezzo("#cgMsg", "");
  const bottone = document.querySelector("#passi [data-cg-crea]");
  if (bottone) { bottone.disabled = true; bottone.textContent = "Lo creo…"; }
  let fatto = false, id = "", guaio = "";
  try {
    const presi = Object.keys(gruppoAttuale().personaggi);
    for (let i = 0; i < 12 && !id; i++) {
      const prova = nuovoId(z.nome, presi);
      if (await D.archivio.leggi(`personaggi/${prova}`) == null) id = prova; else presi.push(prova);
    }
    if (id) {
      const P = seguace(z) ? Seg.nasce(z, id) : creaPersonaggio({ ...s, id }, CLASSI);
      fatto = await salvaGruppo(conPersonaggio(gruppoAttuale(), id, P, z.di), `${P.name} è nel gruppo`);
      if (!fatto) guaio = "Non creato: controlla la connessione e riprova.";
    } else guaio = "Non creato: prova con un altro nome.";
  } catch (_) { guaio = "Non creato: controlla la connessione e riprova."; }
  if (Z !== z) return;
  if (fatto) { D.dopo(id); return z.f.chiudi(); }
  z.salvo = false; z.msg = guaio; disegna();
}
