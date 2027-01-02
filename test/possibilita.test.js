/* Test della pagina «Tocca a te»: che cosa può fare un personaggio nel suo turno, diviso per momento (prima di attaccare,
   quando colpisci, azione bonus, reazioni…), e che cosa cambia sulla scheda quando lo si usa. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { ELENCO } from "../js/classi/incantesimi.js";
import { INCANTESIMI_RANGER } from "../js/classi/ranger.js";
import { INCANTESIMI_PALADINO } from "../js/classi/paladino.js";
import { TALENTI } from "../js/regole/talenti.js";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { normalizza } from "../js/regole/base.js";
import { comeSiLancia } from "../js/regole/magia.js";
import { statoTurno, conImpetuosa } from "../js/regole/turno.js";
import { datiTurno } from "../js/regole/datiTurno.js";
import { velocitaOra } from "../js/regole/condizioni.js";
import { momento, possibilita, usa, conAttacco, senzaAttacco, toccaAttacco, attacchiDelTurno, attacchiSegnati, senzaCosto, differenze, annulla, tettoPunti, prezzo, spendeAnche } from "../js/regole/possibilita.js";

const TASHA = { tasha: true, munizioniInfinite: true };
const X20 = { L: 20, P: 6, M: { for: 4, des: 3, cos: 2, int: 1, sag: 2, car: 3 }, scores: { for: 18, des: 16, cos: 14, int: 12, sag: 14, car: 16 }, bonus: { colpire: 0 } };
const scheda = (id, extra = {}) => normalizza(PERSONAGGI[id].def, extra);
const di = (id, extra = {}, opz = {}) => { const S = scheda(id, extra); return { S, d: datiTurno(PERSONAGGI[id], S, TASHA), p: possibilita(datiTurno(PERSONAGGI[id], S, TASHA), { chiave: "s:1:0", ...opz }) }; };
const nomi = l => l.map(v => v.nome);
const voce = (p, nome) => ["prima", "colpisci", "incantesimi", "altri", "bonus", "azioni", "reazioni", "sempre"].flatMap(k => p[k]).find(v => v.nome === nome);

/* ---------- in che momento serve ogni cosa ---------- */
test("Ogni privilegio di classe finisce nel momento giusto del turno", () => {
  const S = { styles: [], scelte: [{ id: "nemico-favorito", valore: "si" }, { id: "preda", valore: "colosso" }], attuned: [], inv: [], conds: [], asi: [], sottoclassi: {} };
  const tutti = new Map();
  for (const C of Object.values(CLASSI)) for (const l of [11, 20]) {
    [C, ...Object.values(C.sottoclassi || {})].forEach(c => (c.privilegi ? c.privilegi(l, X20, S, TASHA) : []).forEach(([n, t]) => tutti.set(n.replace(/ \(.*\)$/, ""), momento(n, t))));
  }
  const attesi = {
    prima: ["Ira", "Attacco irruento", "Voto di inimicizia"],
    colpisci: ["Colpo divino", "Attacco furtivo", "Colpo stordente", "Palmo tremante", "Tecnica della Mano Aperta", "Uccisore di colossi", "Avversario prescelto", "Scagliare all'inferno", "Colpo di fortuna"],
    bonus: ["Frenesia", "Ispirazione bardica", "Forma selvatica da combattimento", "Forma siderale", "Diffusione di spore", "Totem spirituale", "Recuperare energie", "Azione scaltra", "Mani veloci", "Arti marziali", "Raffica di colpi", "Difesa paziente", "Imbrigliare il potere divino", "Svanire", "Fonte di magia", "Ali di drago"],
    azione: ["Presenza intimidatoria", "Controfascino", "Scacciare non morti", "Intervento divino", "Forma selvatica", "Spirito della Fiamma", "Entità simbiotica", "Mente lucida", "Corpo vuoto", "Integrità del corpo", "Abiura nemico", "Tocco purificatore", "Presenza draconica", "Compagno del ranger"],
    reazione: ["Ritorsione", "Parole taglienti", "Alone di spore", "Infestazione fungina", "Profezia cosmica", "Fiamme cauterizzanti", "Schivata prodigiosa", "Deviare proiettili", "Caduta lenta", "Vendicatore implacabile", "Anima della vendetta"],
  };
  assert.equal(momento(...PERSONAGGI.ireena.gruppiPrivilegi(6, X20, PERSONAGGI.ireena.def).flatMap(g => g.voci).find(v => v[0] === "Parata").slice(0, 2)), "reazione", "è sua, non della classe");
  for (const [m, lista] of Object.entries(attesi)) for (const n of lista) assert.equal(tutti.get(n), m, n);
  for (const n of ["Attacco extra", "Azione impetuosa", "Critico superiore", "Evocatore possente", "Santuario della natura", "Aura di protezione", "Inafferrabile", "Gergo ladresco", "Tranquillità"]) assert.equal(tutti.get(n), null, n);
});

test("Le suppliche e i doni del warlock: al loro posto solo quelli che si usano in un turno", () => {
  const S = { styles: [], attuned: [], inv: [], conds: [], asi: [], sottoclassi: {}, scelte: [{ classe: "warlock", id: "dono-patto", valore: "catena" }, { classe: "warlock", id: "suppliche", valore: "tuttuno-ombre" }, { classe: "warlock", id: "suppliche", valore: "respingente" }, { classe: "warlock", id: "suppliche", valore: "vista-diavolo" }] };
  const m = new Map(CLASSI.warlock.privilegi(6, X20, S, TASHA).map(([n, t]) => [n, momento(n, t)]));
  assert.equal(m.get("Supplica: Tutt'uno con le ombre"), "azione", "diventare invisibile costa l'azione: la reazione è ciò che lo interrompe");
  assert.equal(m.get("Supplica: Deflagrazione respingente"), "colpisci"); assert.equal(m.get("Supplica: Vista del diavolo"), null);
  assert.equal(m.get("Dono del patto: Patto della Catena"), null, "la reazione è del famiglio, non sua");
});

test("Le azioni di tutti non si chiamano come un incantesimo: nell'elenco non ci sono due voci con lo stesso nome", () => {
  const comuni = di("petrus").p.azioni.filter(v => v.tipo === "comune").map(v => v.nome);
  assert.deepEqual(comuni, ["Scatto", "Disimpegno", "Schivata", "Aiutare", "Nascondersi", "Prepararsi"]);
  assert.deepEqual(comuni.filter(n => ELENCO.some(i => i.n === n)), []);
});

test("I talenti: quelli che si usano in un turno stanno al loro posto, gli altri non compaiono", () => {
  const m = id => { const t = TALENTI.find(x => x.id === id); return momento(`Talento: ${t.nome}`, t.testo); };
  assert.equal(m("maestro-armi-asta"), "bonus"); assert.equal(m("sentinella"), "reazione"); assert.equal(m("attaccante-selvaggio"), "colpisci");
  assert.equal(m("squartatore"), "colpisci"); assert.equal(m("duellante-difensivo"), "reazione");
  assert.equal(m("maestro-armi-possenti"), "prima", "si decide prima di tirare"); assert.equal(m("tiratore-scelto"), "prima");
  assert.equal(m("fortunato"), "sempre"); assert.equal(m("robusto"), null); assert.equal(m("linguista"), null);
});

test("Gli incantesimi che preparano i colpi vanno prima degli attacchi; gli altri bonus no", () => {
  const m = n => { const i = [...INCANTESIMI_PALADINO, ...INCANTESIMI_RANGER, ...ELENCO].find(x => x.n === n); return momento(i.n, i.t, i); };
  for (const n of ["Marchio del cacciatore", "Sortilegio", "Favore divino", "Arma magica", "Punizione tonante", "Punizione accecante", "Colpo intrappolante", "Grandine di spine", "Freccia folgorante", "Colpo dello zefiro", "Randello incantato", "Sudario spirituale", "Lama infuocata"]) assert.equal(m(n), "prima", n);
  for (const n of ["Scudo della fede", "Parola guaritrice", "Passo velato", "Arma spirituale", "Santuario", "Duello obbligato"]) assert.equal(m(n), "bonus", n);
  assert.equal(m("Scudo"), "reazione"); assert.equal(m("Benedizione"), "azione"); assert.equal(m("Lentezza"), "azione", "parla di azione bonus ma è un'azione");
  assert.equal(m("Allarme"), null, "ci vuole un minuto: in un turno non si lancia");
});

test("Gli incantesimi a freccia del ranger si lanciano con l'azione bonus, come nel manuale", () => {
  for (const n of ["Colpo intrappolante", "Grandine di spine", "Freccia folgorante"]) assert.equal(comeSiLancia(INCANTESIMI_RANGER.find(i => i.n === n)), "Azione bonus", n);
});

test("Gli elenchi scritti a mano dalle classi dicono le stesse cose dell'elenco comune: livello, tempo di lancio, concentrazione, rituale", () => {
  for (const c of Object.values(CLASSI)) {
    const suoi = [...(c.incantesimiClasse ? c.incantesimiClasse({ tasha: true }, null, 20) : []), ...(c.trucchettiClasse ? c.trucchettiClasse({ tasha: true }) : []),
      ...(c.incantesimiSottoclasse ? Object.keys(c.sottoclassi).flatMap(s => c.incantesimiSottoclasse(s, 20) || []) : [])];
    for (const i of suoi) {
      const e = ELENCO.find(x => x.n === i.n); if (!e) { assert.ok(i.xanathar, `${c.id}: ${i.n} non è nell'elenco comune`); continue; }
      assert.deepEqual([i.liv, comeSiLancia(i), !!i.conc, !!i.rituale], [e.liv, comeSiLancia(e), !!e.conc, !!e.rituale], `${c.id}: ${i.n}`);
    }
  }
});

/* ---------- Rex: il Marchio prima di attaccare ---------- */
test("Rex: prima di attaccare c'è il Marchio del cacciatore, in cima, con i suoi slot", () => {
  const { p } = di("rex");
  assert.equal(p.prima[0].nome, "Marchio del cacciatore");
  assert.ok(nomi(p.prima).includes("Voto di inimicizia")); assert.ok(nomi(p.prima).includes("Arma magica"));
  const m = p.prima[0];
  assert.equal(m.costo, "bonus"); assert.equal(m.conc, true); assert.equal(m.vuole, "bersaglio"); assert.equal(m.disponibile, true);
  assert.deepEqual(m.slot.map(s => [s.liv, s.liberi]), [[1, 4], [2, 2]]);
  assert.equal(voce(p, "Voto di inimicizia").uso.k, "canale");
  assert.deepEqual(nomi(p.armi), ["Spada lunga"]); assert.equal(p.attacchi.tot, 2); assert.equal(p.attacchi.fatti, 0);
  assert.ok(nomi(p.colpisci).includes("Punizione divina"));
  assert.ok(nomi(p.bonus).includes("Scudo della fede")); assert.ok(!nomi(p.bonus).includes("Marchio del cacciatore"), "ogni cosa sta in un posto solo");
  assert.ok(nomi(p.reazioni).includes("Attacco di opportunità"));
  assert.ok(nomi(p.azioni).includes("Imposizione delle mani")); assert.ok(nomi(p.azioni).includes("Abiura nemico"));
});

test("Usare il Marchio: uno slot, l'azione bonus e la concentrazione, sul bersaglio scelto", () => {
  const { S, p } = di("rex");
  const c = usa(S, p.prima[0], { chiave: "s:1:0", liv: 1, dove: { bersaglio: "g1-2", nome: "Lupo 2" } });
  assert.equal(c.slot1, 1); assert.equal(c.conc, "Marchio del cacciatore");
  assert.deepEqual(c.effetto, { id: "marchio", bersaglio: "g1-2", nome: "Lupo 2" });
  assert.equal(c.az.bonus, true); assert.equal(c.az.incBonus, true);
  const dopo = di("rex", c).p;
  assert.equal(dopo.attivo.nome, "Marchio del cacciatore"); assert.equal(dopo.attivo.su, "Lupo 2");
  assert.equal(dopo.armi[0].piu, "+1d6 Marchio del cacciatore");
  assert.ok(!nomi(dopo.prima).includes("Marchio del cacciatore"), "è già attivo: non si propone più");
  assert.equal(voce(dopo, "Voto di inimicizia").disponibile, false); assert.match(voce(dopo, "Voto di inimicizia").perche, /azione bonus/i); assert.equal(voce(dopo, "Voto di inimicizia").poi, true, "dal prossimo turno sì");
  assert.equal(voce(dopo, "Arma magica").interrompe, "Marchio del cacciatore", "due concentrazioni insieme non si tengono");
});

test("Il marchiato è caduto: il Marchio si sposta con l'azione bonus, senza spendere slot", () => {
  const S = { conc: "Marchio del cacciatore", effetto: { id: "marchio", bersaglio: "g1-2", nome: "Lupo 2" }, slot1: 1 };
  const { S: St, p } = di("rex", S, { vivi: ["g1-1", "g1-3"] });
  const m = p.prima[0];
  assert.equal(m.nome, "Marchio del cacciatore"); assert.equal(m.sposta, true); assert.equal(m.slot, null);
  const c = usa(St, m, { chiave: "s:1:0", dove: { bersaglio: "g1-1", nome: "Lupo 1" } });
  assert.equal(c.slot1, undefined); assert.equal(c.effetto.nome, "Lupo 1"); assert.equal(c.az.bonus, true);
  assert.ok(!nomi(di("rex", S, { vivi: ["g1-2"] }).p.prima).includes("Marchio del cacciatore"), "finché è in piedi resta su di lui");
});

test("Il Marchio di uno scontro finito: si propone di spostarlo, e i colpi non lo contano finché non lo si fa", () => {
  const S = { conc: "Marchio del cacciatore", effetto: { id: "marchio", bersaglio: "n2", nome: "Lupo 2", prima: true } }, { p } = di("rex", S, { vivi: ["n1", "n2"] }), m = p.prima[0];
  assert.equal(m.sposta, true); assert.match(m.testo, /^Lupo 2 era nello scontro di prima/); assert.equal(p.armi[0].piu, ""); assert.equal(p.attivo.caduto, true);
});

test("Quello che non si può usare lo dice: slot finiti, usi finiti, azione già spesa", () => {
  const { p } = di("rex", { slot1: 4, slot2: 2, canale: 1 });
  assert.equal(p.prima.find(v => v.nome === "Marchio del cacciatore").perche, "Slot finiti");
  assert.equal(voce(p, "Voto di inimicizia").perche, "Usi finiti"); assert.equal(!!voce(p, "Voto di inimicizia").poi, false, "non torna con il prossimo turno");
  const speso = di("rex", { az: { chiave: "s:1:0", azioni: 1, restano: 0, extra: 0, bonus: false } }).p;
  assert.equal(speso.attacchi.tot, 0); assert.equal(voce(speso, "Imposizione delle mani").disponibile, false);
});

test("Un incantesimo con l'azione bonus: poi con l'azione solo trucchetti (e viceversa)", () => {
  const bonus = di("rex", { az: { chiave: "s:1:0", azioni: 0, restano: 0, extra: 0, bonus: true, incBonus: true } }).p;
  assert.equal(voce(bonus, "Benedizione").disponibile, false); assert.match(voce(bonus, "Benedizione").perche, /trucchetti/);
  const azione = di("rex", { az: { chiave: "s:1:0", azioni: 1, restano: 0, extra: 0, bonus: false, incAzione: true } }).p;
  assert.equal(azione.prima.find(v => v.nome === "Marchio del cacciatore").disponibile, false);
  assert.equal(voce(azione, "Voto di inimicizia").disponibile, true, "non è un incantesimo");
});

test("Imbrigliare il potere divino: si sceglie quale slot riavere tra quelli spesi, una volta per riposo lungo fino al 6° livello", () => {
  const nome = "Imbrigliare il potere divino";
  assert.equal(voce(di("rex").p, nome).perche, "Nessuno slot da recuperare");
  assert.equal(voce(di("rex", { slot1: 2, imbrigliarePaladino: 1 }).p, nome).perche, "Usi finiti");
  assert.equal(voce(di("rex", { slot1: 2, canale: 1 }).p, nome).perche, "Incanalare divinità finito");
  const { S, p } = di("rex", { slot1: 2, slot2: 1 }), v = voce(p, nome);
  assert.deepEqual(v.rende.map(s => s.liv), [1, 2]); assert.equal(v.slot, null, "non ne spende");
  const c = usa(S, v, { chiave: "s:1:0", liv: 2 });
  assert.equal(c.slot2, 0); assert.equal(c.canale, 1); assert.equal(c.imbrigliarePaladino, 1); assert.equal(c.az.bonus, true); assert.equal(c.slot1, undefined);
});

test("Un privilegio che costa uno slot lo chiede", () => {
  const { S, p } = di("petrus"), v = voce(p, "Consapevolezza primordiale");
  assert.deepEqual(v.slot.map(s => s.liv), [1, 2]);
  assert.equal(usa(S, v, { chiave: "s:1:0", liv: 1 }).slot1, 1);
});

test("Punizione divina: si spende lo slot e basta, con i danni di ogni livello", () => {
  const { S, p } = di("rex"), v = voce(p, "Punizione divina");
  assert.deepEqual(v.slot.map(s => s.danni), ["2d8", "3d8"]);
  const c = usa(S, v, { chiave: "s:1:0", liv: 2 });
  assert.deepEqual(c, { slot2: 1 });
});

/* ---------- gli attacchi del turno ---------- */
test("Gli attacchi si contano uno alla volta e un tocco sbagliato si annulla", () => {
  const k = "s:1:0"; let az = null;
  az = conAttacco(az, k, 2); assert.deepEqual(attacchiDelTurno(az, k, 2), { fatti: 1, tot: 2 });
  az = conAttacco(az, k, 2); assert.deepEqual(attacchiDelTurno(az, k, 2), { fatti: 2, tot: 2 });
  assert.equal(statoTurno(az, k, 2).puoAttaccare, false);
  az = conImpetuosa(az, k); assert.deepEqual(attacchiDelTurno(az, k, 2), { fatti: 2, tot: 4 });
  az = conAttacco(az, k, 2); az = senzaAttacco(az, k, 2);
  assert.deepEqual(attacchiDelTurno(az, k, 2), { fatti: 2, tot: 4 });
  az = senzaAttacco(senzaAttacco(az, k, 2), k, 2);
  assert.deepEqual(attacchiDelTurno(az, k, 2), { fatti: 0, tot: 4 });
  assert.equal(statoTurno(az, k, 2).azioniLibere, 2);
  assert.deepEqual(attacchiDelTurno(az, "s:2:0", 2), { fatti: 0, tot: 2 }, "nel turno dopo si riparte");
});

/* ---------- Rombosogliola, Petrus ---------- */
test("Rombosogliola: Recuperare energie una volta sola, gli incantesimi dell'armatura con i loro usi", () => {
  const { S, p } = di("rombosogliola");
  assert.equal(p.bonus.filter(v => /Recuperare energie/.test(v.nome)).length, 1);
  const r = p.bonus.find(v => /Recuperare energie/.test(v.nome));
  assert.equal(r.uso.k, "re"); assert.equal(r.cura, true, "apre la finestra del dado");
  const dardo = p.incantesimi.find(v => v.nome === "Dardo caotico");
  assert.deepEqual([dardo.uso.k, dardo.uso.restano, dardo.uso.max], ["dardo", 3, 3]);
  assert.equal(dardo.num.danni, "2d8+1d6"); assert.equal(dardo.num.colpire, 5);
  assert.deepEqual(usa(S, dardo, { chiave: "s:1:0" }).dardo, 1);
  assert.equal(p.incantesimi.find(v => v.nome === "Fulmine").num.cd, 13);
  assert.equal(di("rombosogliola", { insp: 2 }).p.sempre[0].nome, "Ispirazione");
  assert.equal(di("rombosogliola", { attuned: [] }).p.incantesimi.length, 0, "senza l'armatura non ci sono");
});

test("Azione impetuosa: si propone quando l'azione è finita e resta un uso", () => {
  const fine = { chiave: "s:1:0", azioni: 1, restano: 0, extra: 0, bonus: false };
  assert.equal(di("rombosogliola").p.impetuosa, null);
  assert.equal(di("rombosogliola", { az: fine }).p.impetuosa.restano, 1);
  assert.equal(di("rombosogliola", { az: fine, ai: 1 }).p.impetuosa, null);
});

test("Petrus: l'Uccisore di colossi si segna una volta per turno", () => {
  const { S, p } = di("petrus", { scelte: [{ livello: 3, classe: "ranger", id: "preda", valore: "colosso" }] });
  const v = voce(p, "Uccisore di colossi");
  assert.equal(v.costo, null); assert.equal(v.unaVolta, true); assert.equal(v.disponibile, true);
  const c = usa(S, v, { chiave: "s:1:0" });
  const dopo = di("petrus", { scelte: S.scelte, ...c }).p;
  assert.equal(voce(dopo, "Uccisore di colossi").disponibile, false);
  assert.equal(possibilita(datiTurno(PERSONAGGI.petrus, { ...S, ...c }, TASHA), { chiave: "s:2:0" }).colpisci.find(x => x.nome === "Uccisore di colossi").disponibile, true, "il turno dopo torna");
});

/* ---------- condizioni, movimento, reazione ---------- */
test("Le condizioni che cambiano il turno si vedono; da stordito non si fa niente", () => {
  const v = di("rex", { conds: ["Avvelenato", "Assordato"] }).p;
  assert.deepEqual(v.avvisi.map(a => a.nome), ["Avvelenato"]); assert.equal(v.fermo, null);
  assert.equal(di("rex", { conds: ["Stordito"] }).p.fermo, "Stordito");
  assert.equal(di("rex", { exh: 3 }).p.avvisi[0].nome, "Indebolimento 3");
});

test("Il movimento: quello della scheda, zero se sei trattenuto, metà per rialzarti", () => {
  assert.deepEqual(di("rex").p.movimento, { metri: "9 m", nota: "" });
  assert.deepEqual(di("rex", { conds: ["Trattenuto"] }).p.movimento, { metri: "0 m", nota: "sei trattenuto" });
  assert.deepEqual(di("rex", { conds: ["Prono"] }).p.movimento, { metri: "9 m", nota: "rialzarti ne costa la metà" });
});

test("Uno stile che usa la reazione compare una volta sola, nella pagina e nella finestra della reazione", () => {
  const { d, p } = di("rombosogliola", { styles: ["Difesa", "Protezione", "Intercettare"] });
  assert.deepEqual(d.reazioni.map(r => r.n), ["Protezione", "Intercettare"]);
  ["Protezione", "Intercettare"].forEach(n => assert.equal(nomi(p.reazioni).filter(x => x === n).length, 1, n));
});

test("La reazione usata si segna con il momento, e finché non torna le reazioni sono spente", () => {
  const { S, p } = di("rex"), v = voce(p, "Attacco di opportunità");
  assert.deepEqual(usa(S, v, { chiave: "s:1:0", ora: { scontro: "s", round: 1, turno: 2 } }), { reazione: { scontro: "s", round: 1, turno: 2 } });
  assert.equal(di("rex", {}, { reazione: false }).p.reazioni.every(r => !r.disponibile), true);
});

/* ---------- l'Annulla ---------- */
test("Annulla: rimette com'erano solo i campi cambiati, e solo se nel frattempo nessuno li ha toccati", () => {
  const prima = { slot1: 1, conc: "", effetto: null, hp: 30 };
  const dopo = { slot1: 2, conc: "Marchio del cacciatore", effetto: { id: "marchio" }, hp: 30, az: { chiave: "s:1:0", bonus: true } };
  const d = differenze(prima, dopo);
  assert.deepEqual(Object.keys(d.prima).sort(), ["az", "conc", "effetto", "slot1"]);
  assert.equal(d.prima.az, null, "un campo che non c'era torna vuoto: l'archivio non accetta campi senza valore");
  assert.deepEqual(annulla(dopo, d), { slot1: 1, conc: "", effetto: null, az: null });
  assert.deepEqual(annulla({ ...dopo, conc: "" }, d), { slot1: 1, effetto: null, az: null }, "la concentrazione l'ha già tolta dalla scheda");
  assert.equal(differenze(prima, { ...prima }), null, "se non è cambiato niente non c'è niente da annullare");
});

test("Nessuna voce compare due volte, in nessuna scheda", () => {
  for (const id of Object.keys(PERSONAGGI)) {
    const { p } = di(id, { insp: 1 });
    const ids = ["prima", "colpisci", "incantesimi", "altri", "bonus", "azioni", "reazioni", "sempre"].flatMap(k => p[k].map(v => v.id));
    assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), [], id);
  }
});

/* ---------- i punti da spendere e il prezzo ---------- */
test("Quanti punti si possono spendere in una volta: quelli che restano, entro il massimo del privilegio", () => {
  assert.equal(tettoPunti({ restano: 14, tetto: 5 }), 5); assert.equal(tettoPunti({ restano: 3, tetto: 5 }), 3);
  assert.equal(tettoPunti({ restano: 35 }), 35, "l'Imposizione delle mani non ha un massimo per volta");
  const v = { uso: { k: "stregoneria", punti: true, tetto: 5, restano: 14, max: 14, costo: 1 } };
  assert.equal(usa({ stregoneria: 0 }, v, { quanto: 9 }).stregoneria, 5, "anche se la pagina ne chiedesse di più");
  assert.equal(usa({ stregoneria: 1 }, v, { quanto: 2 }).stregoneria, 3);
  assert.equal(usa({ mani: 30 }, { uso: { k: "mani", punti: true, restano: 5, max: 35, costo: 1 } }, { quanto: 8 }).mani, 35);
});

test("Il prezzo di una voce si legge accanto al nome e sul pulsante", () => {
  assert.equal(prezzo({ k: "ki", costo: 2 }), "2 ki"); assert.equal(prezzo({ k: "stregoneria", costo: 1 }), "1 punto stregoneria"); assert.equal(prezzo({ k: "stregoneria", costo: 3 }), "3 punti stregoneria");
  assert.equal(prezzo({ k: "stregoneria", costo: 1, punti: true, tetto: 5 }), "da 1 a 5 punti stregoneria"); assert.equal(prezzo({ k: "ki", costo: 1, punti: true, tetto: 3 }), "da 1 a 3 ki");
  assert.equal(prezzo({ k: "psi", costo: 1, una: "dado di energia psionica" }), "1 dado"); assert.equal(prezzo({ k: "psi", costo: 3, una: "dado di energia psionica" }), "3 dadi");
  assert.equal(prezzo({ k: "canale", costo: 1 }), "", "un uso qualunque non ha un prezzo da scrivere"); assert.equal(prezzo({ k: "mani", costo: 1, punti: true }), "", "dell'Imposizione delle mani si sceglie quanto, e si vede quanto resta"); assert.equal(prezzo(null), "");
});

test("Chi spende due cose insieme lo dice prima", () => {
  assert.equal(spendeAnche({ k: "imbrigliare", costo: 1, insieme: { k: "canale", nome: "Incanalare divinità", costo: 1 } }), "spende anche un uso di Incanalare divinità");
  assert.equal(spendeAnche({ k: "suprema", costo: 1, insieme: { k: "ki", nome: "Ki", costo: 5 } }), "spende anche 5 ki");
  assert.equal(spendeAnche({ k: "x", costo: 1, insieme: { k: "stregoneria", nome: "Punti stregoneria", costo: 1 } }), "spende anche 1 punto stregoneria");
  assert.equal(spendeAnche({ k: "ki", costo: 1 }), ""); assert.equal(spendeAnche(null), "");
  assert.equal(spendeAnche(voce(di("rex").p, "Imbrigliare il potere divino")?.uso), "spende anche un uso di Incanalare divinità", "Rex");
});

test("Il testo non ripete il costo, che si legge già nel titolo della sezione", () => {
  assert.equal(senzaCosto("Azione bonus: +1d6 danni a ogni colpo."), "+1d6 danni a ogni colpo.");
  assert.equal(senzaCosto("Reazione, quando subisci danni: un attacco."), "Quando subisci danni: un attacco.");
  assert.equal(senzaCosto("1 ki, azione bonus: Schivata."), "1 ki, azione bonus: Schivata.");
  assert.equal(senzaCosto("Azione · celestiali, immondi e non morti entro 18 m"), "Celestiali, immondi e non morti entro 18 m");
  const { p } = di("rex");
  assert.match(voce(p, "Voto di inimicizia").testo, /^Vantaggio ai tiri per colpire/, "né il costo né la risorsa: si leggono accanto");
  assert.match(voce(p, "Abiura nemico").testo, /^Una creatura entro 18 m/);
});

test("Il testo non dice ogni quanto torna un uso: nel turno conta solo quanti ne restano", () => {
  assert.equal(senzaCosto("Azione: ti teletrasporti · riposo breve"), "Ti teletrasporti");
  assert.equal(senzaCosto("Azione: curi 1d8. Riposo lungo."), "Curi 1d8.");
  for (const id of Object.keys(PERSONAGGI)) {
    const { p } = di(id, { insp: 1 });
    for (const k of ["prima", "colpisci", "incantesimi", "altri", "bonus", "azioni", "reazioni", "sempre"])
      for (const v of p[k]) assert.doesNotMatch(v.testo, /riposo (breve|lungo)\.?$/i, `${id}: ${v.nome}`);
  }
});

/* ---------- le armi: i danni, il tipo, e chi non ne fa ---------- */
test("Un'arma senza dadi nel turno: il numero fisso, solo i dadi in più, oppure «nessun danno»", () => {
  const con = w => { const a = di("rombosogliola", { weapons: [{ id: "w1", n: "Rete di spago", t: "Contundenti", note: "", ab: "", dice: [0, 6], magic: 0, ...w }] }).p.armi.find(x => x.nome === "Rete di spago"); return [a.danni, a.tipoDanni]; };
  assert.deepEqual(con({}), ["", "nessun danno"]);
  assert.deepEqual(con({ ab: "for" }), ["5", "contundenti"]);
  assert.deepEqual(con({ altri: [{ n: 1, f: 6, t: "Fuoco" }] }), ["1d6", "fuoco"]);
  assert.deepEqual(con({ dice: [1, 8], ab: "for", altri: [{ n: 1, f: 6, t: "Fuoco" }] }), ["1d8+5+1d6", "contundenti e fuoco"], "due tipi si dicono tutti e due");
  assert.deepEqual(con({ dice: [1, 8], ab: "for", altri: [{ n: 1, f: 6, t: "Contundenti" }] }), ["1d8+5+1d6", "contundenti"]);
});

/* ---------- gli incantesimi che non vengono da una classe: un oggetto, un dono ---------- */
test("Un incantesimo di un oggetto si lancia con i suoi usi, senza slot e con i suoi numeri", () => {
  const miei = [{ n: "Dardo di fuoco", liv: 0, t: "", extra: true, colpire: 7 }, { n: "Palla di fuoco", liv: 3, t: "Esplode.", extra: true, k: "inc1", max: 1, riposo: "lungo", cd: 15 },
    { n: "Passo velato", liv: 2, t: "Azione bonus: ti teletrasporti di 9 m.", extra: true, k: "inc2", max: 2, riposo: "lungo" }];
  const { d, p } = di("rombosogliola", { incantesimiMiei: miei, inc2: 1 }), palla = d.opzioni.find(o => o.n === "Palla di fuoco");
  assert.deepEqual([palla.cd, palla.uso, palla.max, palla.usiRimasti, palla.disponibile], [15, "inc1", 1, 1, true]);
  assert.equal(d.opzioni.find(o => o.n === "Dardo di fuoco").hit, 7);
  const passo = voce(p, "Passo velato"); assert.deepEqual([passo.slot, passo.uso.k, passo.uso.restano, passo.costo], [null, "inc2", 1, "bonus"]);
  assert.equal(usa(scheda("rombosogliola", { incantesimiMiei: miei, inc2: 1 }), passo, { chiave: "s:1:0" }).inc2, 2, "spende il suo uso");
  assert.equal(voce(di("rombosogliola", { incantesimiMiei: miei, inc2: 2 }).p, "Passo velato").disponibile, false, "finiti");
  assert.deepEqual(["incantesimi", "altri"].flatMap(k => p[k]).filter(v => v.nome === "Palla di fuoco").length, 1, "una volta sola");
});

test("le losanghe degli attacchi: si segna quella toccata, non la prima libera", () => {
  const k = "s:1:0", quali = az => attacchiSegnati(az, k, 3);
  let az = toccaAttacco(null, k, 3, 0);
  assert.deepEqual(attacchiDelTurno(az, k, 3), { fatti: 1, tot: 3 }); assert.deepEqual(quali(az), [0]);
  az = toccaAttacco(az, k, 3, 2); assert.deepEqual(quali(az), [0, 2]);
  az = toccaAttacco(az, k, 3, 0); assert.deepEqual(quali(az), [2], "ritoccarla la libera, l'altra resta");
  assert.deepEqual(attacchiDelTurno(az, k, 3), { fatti: 1, tot: 3 });
  assert.deepEqual(quali(conAttacco(az, k, 3)), [1, 2], "un attacco fatto col suo pulsante ne riempie un'altra");
  assert.deepEqual(attacchiSegnati(az, "s:2:0", 3), [], "nel turno dopo si riparte");
});

/* ---------- le losanghe del turno: vuota vuol dire che c'è ancora, piena che è andata ---------- */
test("l'azione ha una losanga, e si riempie quando è spesa; con gli attacchi ancora da fare è ancora tua", () => {
  const l = az => di("rex", { az: { chiave: "s:1:0", restano: 0, extra: 0, bonus: false, ...az } }).p.stato.segni;
  assert.deepEqual(l({ azioni: 0 }), [0]);
  assert.deepEqual(l({ azioni: 1 }), [1]);
  assert.deepEqual(l({ azioni: 1, restano: 1 }), [0]);
});
test("con l'Azione impetuosa le losanghe dell'azione sono due", () => {
  const l = az => di("rex", { az: { chiave: "s:1:0", restano: 0, extra: 1, bonus: false, ...az } }).p.stato.segni;
  assert.deepEqual(l({ azioni: 0 }), [0, 0]);
  assert.deepEqual(l({ azioni: 1 }), [1, 0]);
  assert.deepEqual(l({ azioni: 2 }), [1, 1]);
});

test("la scheda e il turno dicono la stessa velocità, e tolta la causa torna quella di prima", () => {
  for (const [cambia, metri] of [[{}, "9 m"], [{ exh: 2 }, "4,5 m"], [{ exh: 4 }, "4,5 m"], [{ exh: 5 }, "0 m"], [{ conds: ["Afferrato"] }, "0 m"], [{ conds: ["Afferrato"], exh: 2 }, "0 m"], [{ conds: [], exh: 0 }, "9 m"]]) {
    const { S, d, p } = di("rombosogliola", cambia);
    assert.equal(d.vel, "9 m");                                                 // la base resta com'è scritta: non si può dimezzare due volte
    assert.equal(velocitaOra({ vel: d.vel, conds: S.conds, exh: S.exh }).metri, metri);
    assert.equal(p.movimento.metri, metri);
  }
});
