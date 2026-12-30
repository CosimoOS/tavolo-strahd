/* Le sottoclassi dei manuali del gruppo (Manuale del Giocatore e Calderone di Tasha), oltre a quella delle regole libere:
   quelle che lanciano incantesimi per un terzo, gli usi contati, gli incantesimi sempre pronti, le scelte.
   I circoli del druido hanno il loro file (druido.test.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { ELENCO, trucchettiDi, incantesimiDi } from "../js/classi/incantesimi.js";
import { SCUOLE } from "../js/classi/terzi.js";
import { compatta } from "../js/classi/comune.js";
import { mancanti, opzioniRiga, applica } from "../js/regole/percorso.js";
import { aElenco, quanteDi, opzioniDi, attive } from "../js/regole/scelte.js";
import { datiTurno } from "../js/regole/datiTurno.js";
import { possibilita, momento, usa } from "../js/regole/possibilita.js";

const SCORES = { for: 16, des: 14, cos: 14, int: 16, sag: 14, car: 16 };
const P = classe => ({ id: "prova", name: "Prova", classe, stemma: "P", tags: [], kv: [], skills: ["Arcano", "Atletica", "Furtività", "Inganno", "Percezione", "Storia"],
  def: { level: 1, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: SCORES, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], indossati: [] } });
/* un personaggio di quella classe, a quel livello, con quella sottoclasse; extra: ciò che cambia sulla scheda */
const pg = (classe, L, sotto, extra = {}) => {
  const C = componi(P(classe), CLASSI, () => ({ tasha: true })), S = normalizza(P(classe).def, { level: L, ...(sotto ? { sottoclassi: { [classe]: sotto } } : {}), ...extra });
  const X = calcola(C, S), tutte = () => C.risorse(L, X, S);
  return { C, S, X, tutte, magia: C.magie(L, X, S)[0], risorsa: k => tutte().find(r => r.k === k), slot: tutte().filter(r => /^slot\d$/.test(r.k)).map(r => r.max),
    privilegi: C.feats(L, X, S).map(f => f[0]), testo: n => (C.feats(L, X, S).find(f => f[0] === n) || [])[1], pronti: (C.magie(L, X, S)[0] || { fissi: [] }).fissi.map(i => i.n) };
};
/* una scelta fatta a quel livello di classe */
const fatta = (classe, livello, id, valore) => ({ livello, classe, id, valore, al: livello });
/* le voci della pagina «Tocca a te», per nome */
const turno = (v, opz = {}) => { const p = possibilita(datiTurno(v.C, v.S, { munizioniInfinite: true }), { chiave: "s:1:0", ...opz });
  return { p, dove: n => ["prima", "colpisci", "bonus", "azioni", "reazioni", "sempre"].find(k => p[k].some(x => x.nome === n)) || null,
    voce: n => ["prima", "colpisci", "bonus", "azioni", "reazioni", "sempre"].flatMap(k => p[k]).find(x => x.nome === n) }; };
const TERZI = [["guerriero", "cavaliere-mistico"], ["ladro", "mistificatore"]];
/* una tabella di voci del turno: [sottoclasse, livello, nome, sezione, usi, riposo, costo]; senza usi la voce non deve averne di contati */
const nelTurno = (classe, righe) => righe.forEach(([sotto, L, nome, dove, usi, riposo, costo = 1]) => {
  const v = pg(classe, L, sotto), t = turno(v), chi = `${sotto} ${L}: ${nome}`; assert.ok(v.privilegi.includes(nome), `${chi}: non è tra i privilegi`);
  assert.equal(t.dove(nome), dove, chi); if (!dove) return;
  const u = t.voce(nome).uso; if (!usi) return assert.equal(u, null, chi);
  assert.ok(u, `${chi}: senza usi contati`); assert.equal(u.max, usi, chi); assert.equal(u.costo, costo, `${chi}: costo`); assert.equal([...v.tutte(), ...v.C.riserve(L, v.X)].find(r => r.k === u.k).riposo, riposo, chi);
});

/* ---------- un terzo di incantatore ---------- */
test("Cavaliere Mistico e Mistificatore Arcano: slot, incantesimi e trucchetti delle tabelle del manuale", () => {
  const SLOT = { 1: [], 2: [], 3: [2], 4: [3], 6: [3], 7: [4, 2], 9: [4, 2], 10: [4, 3], 12: [4, 3], 13: [4, 3, 2], 15: [4, 3, 2], 16: [4, 3, 3], 18: [4, 3, 3], 19: [4, 3, 3, 1], 20: [4, 3, 3, 1] };
  const NOTI = { 3: 3, 4: 4, 6: 4, 7: 5, 8: 6, 10: 7, 11: 8, 13: 9, 14: 10, 16: 11, 18: 11, 19: 12, 20: 13 };
  for (const [classe, sotto] of TERZI) {
    for (const [L, v] of Object.entries(SLOT)) assert.deepEqual(pg(classe, +L, sotto).slot, v, `${sotto} ${L}`);
    for (const [L, n] of Object.entries(NOTI)) assert.equal(pg(classe, +L, sotto).magia.limite, n, `${sotto} ${L}`);
    assert.equal(pg(classe, 2, sotto).magia, undefined, "prima del 3° livello niente incantesimi");
    assert.equal(pg(classe, 2, sotto).C.magiaDa(2), false); assert.equal(pg(classe, 3, sotto).C.magiaDa(3), true);
    assert.deepEqual([3, 7, 13, 19].map(L => pg(classe, L, sotto).magia.max), [1, 2, 3, 4]);
    const m = pg(classe, 3, sotto).magia;
    assert.deepEqual([m.cd, m.colpire, m.preparati, m.chiave], [13, 5, false, `conosciuti_${classe}`], "con l'Intelligenza");
  }
  assert.deepEqual([3, 10].map(L => pg("guerriero", L, "cavaliere-mistico").magia.trucchetti.limite), [2, 3]);
  /* il Mistificatore ha sempre Mano magica, e altri due trucchetti (tre dal 10° livello) */
  assert.deepEqual([3, 10].map(L => pg("ladro", L, "mistificatore").magia.trucchetti.limite), [2, 3]);
  assert.deepEqual(pg("ladro", 3, "mistificatore").pronti, ["Mano magica"]);
  assert.ok(!pg("ladro", 3, "mistificatore").magia.trucchetti.lista.some(i => i.n === "Mano magica"), "è già suo: non si sceglie");
});

test("Gli altri guerrieri e ladri restano senza incantesimi", () => {
  assert.equal(pg("guerriero", 9, "campione").magia, undefined); assert.equal(pg("ladro", 9, "furfante").magia, undefined);
  assert.deepEqual(pg("guerriero", 9, "campione").slot, []);
});

test("Nel multiclasse un terzo dei livelli da Cavaliere Mistico o Mistificatore si somma agli altri incantatori", () => {
  const due = (classe, sotto, livelli) => pg(classe, Object.values(livelli).reduce((a, b) => a + b, 0), sotto, { livelli }).slot;
  assert.deepEqual(due("guerriero", "cavaliere-mistico", { guerriero: 3, mago: 1 }), [3]);
  assert.deepEqual(due("guerriero", "cavaliere-mistico", { guerriero: 6, mago: 5 }), [4, 3, 3, 1], "5 + 6/3 = 7");
  assert.deepEqual(due("guerriero", "campione", { guerriero: 6, mago: 5 }), [4, 3, 2], "il Campione non conta");
  assert.deepEqual(due("guerriero", "cavaliere-mistico", { guerriero: 2, mago: 5 }), [4, 3, 2], "prima del 3° livello non conta");
  assert.deepEqual(due("ladro", "mistificatore", { ladro: 3, ranger: 5 }), [4, 2], "3/3 + 5/2 = 3");
  assert.deepEqual(due("ladro", "mistificatore", { ladro: 7, warlock: 3 }).slice(0, 1), [4], "gli slot del patto restano a parte");
});

test("Le scuole di magia: gli incantesimi delle altre sono segnati, e la scheda dice quanti se ne possono avere", () => {
  for (const [scuola, nomi] of Object.entries(SCUOLE)) for (const n of nomi) {
    const i = ELENCO.find(x => x.n === n);
    assert.ok(i && i.classi.includes("mago") && i.liv >= 1 && i.liv <= 4, `${scuola}: ${n}`);
  }
  const cav = pg("guerriero", 8, "cavaliere-mistico").magia, nota = (m, n) => m.lista.find(i => i.n === n).nota;
  assert.equal(nota(cav, "Scudo"), undefined); assert.equal(nota(cav, "Palla di fuoco"), undefined);
  assert.equal(nota(cav, "Charme su persone"), "altra scuola"); assert.equal(nota(pg("ladro", 3, "mistificatore").magia, "Charme su persone"), undefined);
  assert.equal(nota(pg("ladro", 3, "mistificatore").magia, "Scudo"), "altra scuola");
  assert.match(pg("guerriero", 3, "cavaliere-mistico").magia.testo, /uno di un'altra scuola/);
  assert.match(cav.testo, /due di un'altra scuola/); assert.match(pg("ladro", 20, "mistificatore").magia.testo, /quattro di un'altra scuola/);
  /* e lo dice anche la finestra in cui si scelgono, che avvisa se si esagera senza vietarlo */
  const regola = (L, presi) => pg("ladro", L, "mistificatore", { conosciuti_ladro: presi }).magia.regola;
  assert.equal(regola(3, []), "Vanno presi da ammaliamento e illusione; di «altra scuola» al massimo uno.");
  assert.equal(regola(3, ["Sonno", "Scudo"]), "Vanno presi da ammaliamento e illusione; di «altra scuola» al massimo uno.");
  assert.equal(regola(3, ["Allarme", "Scudo"]), "Di «altra scuola» ne hai presi 2: il massimo è uno.");
  assert.equal(regola(8, ["Allarme", "Scudo"]), "Vanno presi da ammaliamento e illusione; di «altra scuola» al massimo due.");
  assert.equal(pg("mago", 5, "abiurazione").magia.regola, "");
});

/* ---------- ciò che una sottoclasse può dare ---------- */
test("Una sottoclasse scritta come dati può aggiungere voci che dipendono dalle scelte, con le regole del tavolo", () => {
  const s = compatta({ nome: "Prova", per: { 3: [["Primo", "Testo del primo."]] }, voci: (L, X, S, opz) => (S.scelte || []).map(v => [`Scelta: ${v}`, opz.tasha ? "con Tasha" : "senza"]) });
  assert.deepEqual(s.privilegi(3, {}, { scelte: ["a"] }, { tasha: true }), [["Primo", "Testo del primo."], ["Scelta: a", "con Tasha"]]);
  assert.deepEqual(s.privilegi(2, {}, {}, {}), []);
});

test("Collegio del Valore e Canto della Lama: due attacchi dal 6° livello, gli altri bardi e maghi no", () => {
  assert.deepEqual([5, 6, 20].map(L => pg("bardo", L, "valore").C.attacks(L)), [1, 2, 2]);
  assert.deepEqual([5, 6].map(L => pg("mago", L, "canto-lama").C.attacks(L)), [1, 2]);
  assert.equal(pg("bardo", 6, "sapienza").C.attacks(6), 1);
});

test("Domini della Conoscenza e della Luce: dall'8° livello la Saggezza ai danni dei trucchetti da chierico", () => {
  const b = (sotto, L, n) => { const v = pg("chierico", L, sotto); return v.C.bonusIncantesimo(n, v.X, v.S); };
  for (const d of ["conoscenza", "luce"]) { assert.equal(b(d, 7, "Fiamma sacra"), 0); assert.equal(b(d, 8, "Fiamma sacra"), 2); assert.equal(b(d, 8, "Colpo infuocato"), 0, "non è un trucchetto"); }
  assert.equal(b("vita", 8, "Fiamma sacra"), 0);
  assert.equal(b("luce", 8, "Dardo di fuoco"), 0, "è dei maghi");
});

test("Una sottoclasse dà resistenze che non se ne vanno: la scheda le mostra con le altre", () => {
  assert.ok(!pg("guerriero", 9, "guerriero-psionico").X.res.includes("Psichico")); assert.ok(pg("guerriero", 10, "guerriero-psionico").X.res.includes("Psichico"));
  /* se è già scritta sulla scheda non si ripete, e un effetto può toglierla */
  assert.equal(pg("guerriero", 10, "guerriero-psionico", { res: ["Psichico"] }).X.res.filter(r => r === "Psichico").length, 1);
  assert.ok(!pg("guerriero", 10, "guerriero-psionico", { effetti: [{ id: "e1", nome: "x", cosa: "nores", testo: "Psichico", dura: "sempre" }] }).X.res.includes("Psichico"));
});

test("Le armi che dà una sottoclasse stanno tra gli attacchi da sole, con i numeri del personaggio, e non si scrivono sulla scheda", () => {
  const v = (L, extra) => pg("ladro", L, "lama-spirituale", extra), lama = x => x.X.atk.filter(a => a.n === "Lama psichica");
  assert.equal(lama(v(2)).length, 0); const [a] = lama(v(3));
  assert.deepEqual([a.hit, a.dice, a.mod, a.t, a.propria], [5, [1, 6], 3, "Psichici", true], "accurata: la migliore tra Forza e Destrezza"); assert.equal(v(3).S.weapons.length, 0);
  /* chi se l'era già scritta a mano tiene la sua */
  const mia = lama(v(3, { weapons: [{ id: "w1", n: "Lama psichica", t: "Psichici", ab: "des", dice: [1, 6], magic: 1 }] })); assert.deepEqual(mia.map(x => x.id), ["w1"]);
  assert.ok(datiTurno(v(3).C, v(3).S).attacchi.some(x => x.n === "Lama psichica"), "c'è anche nella pagina del turno");
});

/* ---------- guerriero ---------- */
const MANOVRE = ["attacco-disarmante", "parata", "attacco-finta"];
test("Maestro di Battaglia: manovre e dadi di superiorità crescono ai livelli del manuale", () => {
  const dadi = L => { const r = pg("guerriero", L, "maestro-battaglia").risorsa("superiorita"); return [r.max, r.nome, r.riposo]; };
  assert.deepEqual([3, 6, 7, 14, 15, 20].map(L => dadi(L)[0]), [4, 4, 5, 5, 6, 6]);
  assert.deepEqual([3, 9, 10, 17, 18].map(L => dadi(L)[1].match(/d\d+/)[0]), ["d8", "d8", "d10", "d10", "d12"]); assert.equal(dadi(3)[2], "breve");
  const quante = l => { const c = CLASSI.guerriero.sottoclassi["maestro-battaglia"].scelte(l, { scelte: [] }, { tasha: true }).find(x => x.id === "manovre"); return c ? c.quante : 0; };
  assert.deepEqual([3, 4, 7, 10, 15, 18].map(quante), [3, 0, 2, 2, 2, 0]);
  /* le sette di Tasha solo se il tavolo le usa */
  const n = tasha => CLASSI.guerriero.sottoclassi["maestro-battaglia"].scelte(3, { scelte: [] }, { tasha }).find(x => x.id === "manovre").opzioni.length;
  assert.deepEqual([n(false), n(true)], [16, 23]);
  /* CD: 8 + competenza + la migliore tra Forza e Destrezza */
  assert.match(pg("guerriero", 3, "maestro-battaglia", { scelte: [fatta("guerriero", 3, "manovre", MANOVRE)] }).testo("Manovra: Attacco disarmante"), /CD 13/);
});

test("Le manovre nel turno: ognuna al suo momento, e ognuna spende un dado di superiorità", () => {
  const v = pg("guerriero", 5, "maestro-battaglia", { scelte: [fatta("guerriero", 3, "manovre", [...MANOVRE, "attacco-preciso", "incoraggiamento", "attacco-affondo", "replica"])] }), t = turno(v);
  assert.deepEqual(["Attacco disarmante", "Parata", "Attacco con finta", "Attacco preciso", "Incoraggiamento", "Attacco con affondo", "Replica"].map(t.dove), ["colpisci", "reazioni", "prima", "sempre", "bonus", "prima", "reazioni"]);
  for (const n of ["Attacco disarmante", "Parata", "Attacco preciso"]) assert.deepEqual([t.voce(n).uso.k, t.voce(n).uso.costo, t.voce(n).uso.restano], ["superiorita", 1, 4], n);
  assert.equal(t.voce("Attacco disarmante").costo, null); assert.equal(t.voce("Attacco con finta").costo, "bonus");
  const finiti = turno(pg("guerriero", 5, "maestro-battaglia", { superiorita: 4, scelte: [fatta("guerriero", 3, "manovre", MANOVRE)] }));
  assert.equal(finiti.voce("Parata").disponibile, false); assert.equal(finiti.voce("Parata").perche, "Usi finiti");
  assert.ok(!/superiorit/i.test(t.voce("Parata").testo), "il prezzo sta accanto al nome, non si ripete nel testo");
});

test("Guerriero Psionico: tanti dadi quanto il doppio della competenza, sempre più grandi", () => {
  const r = L => pg("guerriero", L, "guerriero-psionico").risorsa("psiGuerriero");
  assert.deepEqual([3, 5, 9, 11, 13, 17].map(L => [r(L).max, r(L).nome.match(/d\d+/)[0]]), [[4, "d6"], [6, "d8"], [8, "d8"], [8, "d10"], [10, "d10"], [12, "d12"]]);
  const t = turno(pg("guerriero", 7, "guerriero-psionico"));
  assert.deepEqual(["Campo protettivo", "Colpo psionico", "Movimento telecinetico", "Balzo psionico"].map(t.dove), ["reazioni", "colpisci", "azioni", "bonus"]);
  assert.equal(t.voce("Colpo psionico").uso.k, "psiGuerriero"); assert.equal(t.voce("Colpo psionico").unaVolta, true); assert.equal(t.voce("Movimento telecinetico").uso.k, "telecinesi");
  assert.match(pg("guerriero", 7, "guerriero-psionico").testo("Spinta telecinetica"), /CD 14/);
});

test("Finito l'uso gratis di un potere, si paga con un dado: e se i dadi mancano non si può più", () => {
  const psi = extra => turno(pg("guerriero", 7, "guerriero-psionico", extra)).voce("Movimento telecinetico");
  assert.deepEqual([psi({}).uso.k, psi({}).uso.costo], ["telecinesi", 1]);
  const dopo = psi({ telecinesi: 1 }); assert.deepEqual([dopo.uso.k, dopo.uso.costo, dopo.uso.restano, dopo.disponibile], ["psiGuerriero", 1, 6, true]);
  assert.equal(psi({ telecinesi: 1, psiGuerriero: 6 }).perche, "Usi finiti");
  /* la Lama Spirituale paga tre dadi per Squarciare la mente */
  const lama = extra => turno(pg("ladro", 17, "lama-spirituale", extra)).voce("Squarciare la mente");
  assert.deepEqual([lama({ squarciare: 1 }).uso.k, lama({ squarciare: 1 }).uso.costo], ["psiLadro", 3]); assert.equal(lama({ squarciare: 1, psiLadro: 10 }).disponibile, false, "due dadi non bastano");
});

test("Un testo che comincia con «Prima di…» va fatto prima di tirare", () => {
  assert.equal(momento("X", "Prima di un attacco in mischia: la portata cresce."), "prima");
  assert.equal(momento("X", "Dopo un riposo lungo, prima di dormire: scegli."), null);
});

test("Cavaliere Runico: le rune scelte diventano risorse, due usi dal 15° livello", () => {
  const S = L => ({ scelte: [fatta("guerriero", 3, "rune", ["fuoco", "nuvole"]), ...(L >= 7 ? [fatta("guerriero", 7, "rune", ["colline"])] : [])] });
  const v = L => pg("guerriero", L, "cavaliere-runico", S(L));
  assert.deepEqual([3, 14, 15].map(L => v(L).risorsa("runaFuoco").max), [1, 1, 2]); assert.equal(v(3).risorsa("runaFuoco").riposo, "breve");
  assert.equal(v(3).risorsa("runaColline"), undefined); assert.equal(v(7).risorsa("runaColline").max, 1);
  assert.deepEqual([3, 5].map(L => v(L).risorsa("gigante").max), [2, 3]); assert.equal(v(6).risorsa("scudoRunico"), undefined); assert.equal(v(7).risorsa("scudoRunico").max, 3);
  assert.deepEqual([3, 10, 18].map(L => v(L).C.extraDanni(L, v(L).X, v(L).S).find(e => e.id === "gigante").parti[0].f), [6, 8, 10]);
  const c = l => CLASSI.guerriero.sottoclassi["cavaliere-runico"].scelte(l, { scelte: [] }, {}).find(x => x.id === "rune");
  assert.deepEqual([3, 7, 10, 15].map(l => c(l).quante), [2, 1, 1, 1]); assert.equal(c(3).opzioni.length, 4); assert.equal(c(7).opzioni.length, 6);
  const t = turno(v(7)); assert.deepEqual(["Runa del fuoco", "Runa delle nuvole", "Runa delle colline", "Potenza del gigante", "Scudo runico"].map(t.dove), ["colpisci", "reazioni", "bonus", "prima", "reazioni"]);
  assert.match(v(3).testo("Runa del fuoco"), /CD 12/, "con la Costituzione");
});

test("Cavaliere Mistico: dal 7° livello, dopo un trucchetto un colpo con l'azione bonus; dal 18° dopo ogni incantesimo", () => {
  assert.ok(!pg("guerriero", 6, "cavaliere-mistico").privilegi.includes("Magia da guerra"));
  assert.match(pg("guerriero", 7, "cavaliere-mistico").testo("Magia da guerra"), /trucchetto/); assert.match(pg("guerriero", 18, "cavaliere-mistico").testo("Magia da guerra"), /un incantesimo/);
  assert.equal(turno(pg("guerriero", 10, "cavaliere-mistico")).dove("Colpo mistico"), "colpisci");
});

/* ---------- ladro ---------- */
test("Assassino e Mistificatore: ciò che si usa in un turno sta al suo posto", () => {
  const a = turno(pg("ladro", 17, "assassino")), m = pg("ladro", 17, "mistificatore"), t = turno(m);
  assert.equal(a.dove("Assassinare"), "prima"); assert.equal(a.dove("Colpo mortale"), "colpisci"); assert.match(pg("ladro", 17, "assassino").testo("Colpo mortale"), /CD 16/);
  assert.equal(t.dove("Ingannatore versatile"), "prima"); assert.equal(t.dove("Ladro di incantesimi"), "reazioni"); assert.equal(m.risorsa("ladroIncantesimi").max, 1);
});

test("Fantasma e Lama Spirituale: usi e dadi dei loro poteri", () => {
  const f = L => pg("ladro", L, "fantasma");
  assert.deepEqual([3, 5, 9].map(L => f(L).risorsa("lamenti").max), [2, 3, 4]);
  assert.match(f(3).testo("Lamenti dalla tomba"), /1d6/); assert.match(f(9).testo("Lamenti dalla tomba"), /3d6/, "metà di 5d6, per eccesso");
  assert.equal(f(12).risorsa("cammino"), undefined); assert.equal(f(13).risorsa("cammino").max, 1);
  assert.equal(turno(f(9)).dove("Lamenti dalla tomba"), "colpisci"); assert.equal(turno(f(9)).dove("Pegni dei defunti"), "reazioni");
  const s = L => pg("ladro", L, "lama-spirituale");
  assert.deepEqual([3, 5, 11, 17].map(L => s(L).risorsa("psiLadro").nome.match(/d\d+/)[0]), ["d6", "d8", "d10", "d12"]); assert.equal(s(3).risorsa("psiLadro").max, 4);
  assert.equal(turno(s(9)).dove("Teletrasporto psichico"), "bonus"); assert.equal(turno(s(9)).voce("Teletrasporto psichico").uso.k, "psiLadro");
  assert.equal(turno(s(13)).dove("Velo psichico"), "azioni"); assert.equal(s(17).risorsa("squarciare").max, 1);
});

test("Mira ferma del ladro: solo con le regole di Tasha, e prima di attaccare", () => {
  const con = tasha => CLASSI.ladro.privilegi(3, pg("ladro", 3, "furfante").X, pg("ladro", 3, "furfante").S, { tasha }).map(f => f[0]);
  assert.ok(con(true).includes("Mira ferma")); assert.ok(!con(false).includes("Mira ferma"));
  assert.equal(turno(pg("ladro", 3, "furfante")).dove("Mira ferma"), "prima");
});

/* ---------- chierico ---------- */
const DOMINI = {
  conoscenza: ["Comando", "Identificare", "Presagio", "Suggestione", "Anti-individuazione", "Parlare con i morti", "Occhio arcano", "Confusione", "Conoscenza delle leggende", "Scrutare"],
  guerra: ["Favore divino", "Scudo della fede", "Arma magica", "Arma spirituale", "Manto del crociato", "Guardiani spirituali", "Libertà di movimento", "Pelle di pietra", "Colpo infuocato", "Blocca mostri"],
  inganno: ["Charme su persone", "Camuffare se stesso", "Immagine speculare", "Passare senza tracce", "Intermittenza", "Dissolvi magie", "Porta dimensionale", "Metamorfosi", "Dominare persone", "Modificare memoria"],
  luce: ["Mani brucianti", "Luminescenza", "Sfera infuocata", "Raggio rovente", "Luce diurna", "Palla di fuoco", "Guardiano della fede", "Muro di fuoco", "Colpo infuocato", "Scrutare"],
  natura: ["Amicizia con gli animali", "Parlare con gli animali", "Pelle di corteccia", "Crescita spinosa", "Crescita vegetale", "Muro di vento", "Dominare bestie", "Vite afferrante", "Piaga degli insetti", "Passo arboreo"],
  tempesta: ["Nube di nebbia", "Onda tonante", "Folata di vento", "Frantumare", "Invocare il fulmine", "Tempesta di nevischio", "Controllare acqua", "Tempesta di ghiaccio", "Onda distruttiva", "Piaga degli insetti"],
  crepuscolo: ["Luminescenza", "Sonno", "Raggio di luna", "Vedere invisibilità", "Aura di vitalità", "Capanna", "Aura di vita", "Invisibilità superiore", "Cerchio di potere", "Fuorviare"],
  ordine: ["Comando", "Eroismo", "Blocca persone", "Zona di verità", "Parola guaritrice di massa", "Lentezza", "Compulsione", "Localizzare creatura", "Comunione", "Dominare persone"],
  pace: ["Eroismo", "Santuario", "Aiuto", "Legame protettivo", "Faro di speranza", "Inviare", "Aura di purezza", "Sfera elastica", "Ristorare superiore", "Legame telepatico"],
};
test("Domini del chierico: gli incantesimi del dominio sono pronti ai livelli 1, 3, 5, 7 e 9, e non si scelgono", () => {
  for (const [d, nomi] of Object.entries(DOMINI)) {
    const inPiu = d === "luce" ? ["Luce"] : [], pronti = L => pg("chierico", L, d).pronti.filter(n => !inPiu.includes(n)).sort();
    [[1, 2], [2, 2], [3, 4], [5, 6], [7, 8], [9, 10], [20, 10]].forEach(([L, n]) => assert.deepEqual(pronti(L), nomi.slice(0, n).sort(), `${d} ${L}`));
    assert.ok(!pg("chierico", 9, d).magia.lista.some(i => nomi.includes(i.n)), `${d}: già pronti`); assert.match(pg("chierico", 3, d).testo("Incantesimi di dominio"), new RegExp(nomi[3]));
  }
  assert.ok(pg("chierico", 1, "luce").pronti.includes("Luce"), "il trucchetto in più");
});

test("Domini del chierico: armature pesanti a chi spettano, e il Colpo divino con il suo tipo di danno", () => {
  const pesanti = Object.keys(DOMINI).filter(d => pg("chierico", 1, d).C.armature.includes("pesante")); assert.deepEqual(pesanti, ["guerra", "natura", "tempesta", "crepuscolo", "ordine"]);
  const colpo = (d, L, scelte = []) => { const v = pg("chierico", L, d, { scelte }); return v.C.extraDanni(L, v.X, v.S).find(e => e.id === "colpo-divino"); };
  const TIPI = { guerra: "arma", inganno: "veleno", tempesta: "tuono", crepuscolo: "radianti", ordine: "psichici", vita: "radianti" };
  for (const [d, t] of Object.entries(TIPI)) { assert.equal(colpo(d, 7), undefined); assert.deepEqual([8, 14].map(L => colpo(d, L).parti[0]), [{ n: 1, f: 8, t }, { n: 2, f: 8, t }], d); }
  for (const d of ["conoscenza", "luce", "pace"]) assert.equal(colpo(d, 20), undefined, `${d} ha Incantesimi potenti`);
  /* Colpi benedetti di Tasha prende il posto di tutti e due */
  const si = [fatta("chierico", 8, "colpi-benedetti", "si")], ben = d => pg("chierico", 8, d, { scelte: si });
  assert.equal(colpo("vita", 8, si), undefined); assert.equal(colpo("guerra", 8, si), undefined); assert.ok(ben("guerra").privilegi.includes("Colpi benedetti")); assert.ok(!ben("guerra").privilegi.includes("Colpo divino")); assert.ok(!ben("luce").privilegi.includes("Incantesimi potenti"));
  assert.equal(ben("luce").C.bonusIncantesimo("Fiamma sacra", ben("luce").X, ben("luce").S), 0);
  assert.ok(ben("luce").C.extraDanni(8, ben("luce").X, ben("luce").S).some(e => e.id === "colpi-benedetti"));
});

test("Dominio della Conoscenza: due abilità con la competenza doppia, anche se una c'era già", () => {
  const v = pg("chierico", 1, "conoscenza", { scelte: [fatta("chierico", 1, "abilita-doppia", ["Arcano", "Religione"])] }), a = n => v.X.skills.find(s => s.n === n);
  assert.deepEqual(["Arcano", "Religione", "Storia"].map(n => a(n).v), [3 + 4, 3 + 4, 3 + 2], "Intelligenza +3, competenza +2");
  const def = CLASSI.chierico.sottoclassi.conoscenza.scelte(1, { scelte: [] }, {}).find(d => d.id === "abilita-doppia");
  assert.deepEqual(opzioniDi(def, { abilita: [], competenti: ["Arcano"], maestrie: [] }).map(o => o.id), ["Arcano", "Natura", "Religione", "Storia"], "si offrono tutte e quattro");
});

test("Domini nel turno: chi risponde, chi colpisce, chi spende Incanalare divinità", () => {
  const t = (d, L = 6) => turno(pg("chierico", L, d)), canale = x => assert.equal(x.uso.k, "canale", x.nome);
  assert.equal(t("tempesta").dove("Ira della tempesta"), "reazioni"); assert.equal(t("tempesta").voce("Ira della tempesta").uso.max, 2); assert.match(pg("chierico", 6, "tempesta").testo("Ira della tempesta"), /CD 13/);
  assert.equal(t("tempesta").dove("Incanalare divinità: Ira distruttiva"), "sempre"); canale(t("tempesta").voce("Incanalare divinità: Ira distruttiva"));
  assert.equal(t("guerra").dove("Incanalare divinità: Colpo guidato"), "sempre"); assert.equal(t("guerra").dove("Incanalare divinità: Benedizione del dio della guerra"), "reazioni");
  canale(t("guerra").voce("Incanalare divinità: Colpo guidato")); canale(t("guerra").voce("Incanalare divinità: Benedizione del dio della guerra"));
  assert.equal(t("guerra").dove("Sacerdote di guerra"), "bonus"); assert.equal(t("guerra").voce("Sacerdote di guerra").uso.max, 2);
  assert.equal(t("inganno").dove("Incanalare divinità: Invocare duplicità"), "azioni"); assert.equal(t("inganno").voce("Incanalare divinità: Invocare duplicità").conc, true);
  assert.equal(t("luce").dove("Bagliore protettivo"), "reazioni"); assert.equal(t("natura").dove("Smorzare gli elementi"), "reazioni");
  assert.equal(t("crepuscolo").dove("Passi nella notte"), "bonus"); assert.equal(t("crepuscolo").voce("Passi nella notte").uso.max, 3);
  assert.equal(t("ordine").dove("Voce dell'autorità"), "sempre", "la reazione è del compagno"); assert.equal(t("ordine").dove("Incarnazione della legge"), "bonus");
  assert.equal(t("pace").dove("Legame incoraggiante"), "azioni"); assert.equal(t("pace").dove("Legame protettivo"), "reazioni"); assert.ok(t("pace").p.altri.some(x => x.nome === "Legame protettivo"), "c'è anche l'incantesimo con lo stesso nome");
  assert.doesNotMatch(t("guerra").voce("Sacerdote di guerra").testo, /riposo/, "quanti ne restano si vede accanto al nome");
  assert.equal(usa(pg("chierico", 6, "inganno").S, t("inganno").voce("Incanalare divinità: Invocare duplicità"), { chiave: "s:1:0" }).conc, "Invocare duplicità");
});

test("Due voci del turno con lo stesso nome restano due voci diverse", () => {
  const { p } = turno(pg("chierico", 6, "pace")), id = Object.values(p).filter(Array.isArray).flat().map(v => v.id).filter(Boolean);
  assert.deepEqual(id.filter((x, i) => id.indexOf(x) !== i), []);
});

test("Imbrigliare il potere divino: uno slot in cambio di un uso di Incanalare divinità, poche volte per riposo lungo", () => {
  const v = (L, extra) => pg("chierico", L, "guerra", extra), n = "Imbrigliare il potere divino", k = "imbrigliareChierico";
  assert.deepEqual([2, 5, 6, 17, 18].map(L => v(L).risorsa(k).max), [1, 1, 2, 2, 3]); assert.equal(v(1).risorsa(k), undefined);
  const x = turno(v(6, { slot1: 2, slot2: 1 })).voce(n); assert.deepEqual([x.uso.k, x.uso.insieme.k, x.rende.map(s => s.liv), x.disponibile], [k, "canale", [1, 2], true]);
  const c = usa(v(6, { slot1: 2 }).S, x, { chiave: "s:1:0", liv: 1 }); assert.deepEqual([c[k], c.canale, c.slot1, c.az.bonus], [1, 1, 1, true]);
  assert.equal(turno(v(6, { slot1: 2, canale: 2 })).voce(n).perche, "Incanalare divinità finito"); assert.equal(turno(v(6, { slot1: 2, [k]: 2 })).voce(n).perche, "Usi finiti");
});

/* ---------- barbaro ---------- */
test("Combattente Totemico: tre volte si sceglie un animale, e nel turno si vede solo ciò che è un'azione", () => {
  const T = CLASSI.barbaro.sottoclassi.totem, id = l => T.scelte(l, { scelte: [] }, {}).map(c => c.id);
  assert.deepEqual([3, 6, 10, 14].map(id), [["totem"], ["aspetto-bestia"], [], ["sintonia-totem"]]); assert.deepEqual(T.scelte(3, { scelte: [] }, {})[0].opzioni.map(o => o.nome), ["Aquila", "Lupo", "Orso"]);
  const v = (L, a, b) => pg("barbaro", L, "totem", { scelte: [fatta("barbaro", 3, "totem", a), ...(b ? [fatta("barbaro", 14, "sintonia-totem", b)] : [])] });
  assert.match(v(3, "orso").testo("Spirito totemico"), /^Orso/); assert.match(v(3, "orso").testo("Spirito totemico"), /tranne quelli psichici/);
  assert.equal(turno(v(3, "aquila")).dove("Spirito totemico"), "bonus"); assert.equal(turno(v(3, "orso")).dove("Spirito totemico"), null);
  assert.equal(turno(v(14, "orso", "lupo")).dove("Sintonia totemica"), "bonus"); assert.equal(turno(v(14, "orso", "orso")).dove("Sintonia totemica"), null);
  assert.match(pg("barbaro", 3, "totem").testo("Spirito totemico"), /ancora da scegliere/);
});

test("Cammino della Bestia: morso, artigli e coda sono tra gli attacchi con la Forza", () => {
  const v = L => pg("barbaro", L, "bestia"), armi = v(3).X.atk.filter(a => a.propria);
  assert.deepEqual(armi.map(a => [a.n, a.hit, a.dice, a.mod, a.t]), [["Morso", 5, [1, 8], 3, "Perforanti"], ["Artigli", 5, [1, 6], 3, "Taglienti"], ["Coda", 5, [1, 8], 3, "Perforanti"]]);
  assert.ok(armi.every(a => /in ira/.test(a.note))); assert.ok(!/magic/.test(armi[0].note)); assert.match(v(6).X.atk.find(a => a.n === "Morso").note, /magic/);
  assert.equal(turno(v(3)).dove("Coda sferzante"), "reazioni"); assert.equal(turno(v(10)).dove("Furia contagiosa"), "colpisci"); assert.equal(turno(v(10)).voce("Furia contagiosa").uso.max, 4); assert.match(v(10).testo("Furia contagiosa"), /CD 14/);
  assert.equal(turno(v(14)).dove("Chiamata alla caccia"), "prima"); assert.equal(turno(v(14)).voce("Chiamata alla caccia").costo, null, "è compresa nell'entrare in ira"); assert.equal(v(14).risorsa("chiamataCaccia").max, 5);
});

test("Barbaro della Magia Selvaggia: usi contati, la tabella con la sua CD, e la reazione dal 10° livello", () => {
  const v = L => pg("barbaro", L, "magia-selvaggia"), t = L => turno(v(L));
  assert.equal(t(3).dove("Consapevolezza magica"), "azioni"); assert.equal(t(3).voce("Consapevolezza magica").uso.max, 2); assert.equal(t(6).dove("Magia corroborante"), "azioni"); assert.equal(t(9).voce("Magia corroborante").uso.max, 4);
  assert.match(v(3).testo("Impeto selvaggio"), /CD 12/); assert.equal(t(10).dove("Reazione instabile"), "reazioni"); assert.ok(!v(9).privilegi.includes("Reazione instabile"));
});

test("Barbaro con Tasha: un'abilità in più al 3° e al 10° livello, e il Balzo istintivo al 7°", () => {
  const c = (l, tasha) => (CLASSI.barbaro.scelte ? CLASSI.barbaro.scelte(l, { scelte: [] }, { tasha }) : []).map(x => x.id);
  assert.deepEqual([3, 7, 10].map(l => c(l, true)), [["abilita-primordiale"], [], ["abilita-primordiale"]]); assert.deepEqual(c(3, false), []);
  assert.ok(pg("barbaro", 7, "totem").privilegi.includes("Balzo istintivo"));
  assert.ok(pg("barbaro", 3, "totem", { scelte: [fatta("barbaro", 3, "abilita-primordiale", ["Natura"])] }).C.skills.includes("Natura"));
});

/* ---------- bardo ---------- */
test("Collegio del Valore: armature medie, e dal 14° livello un colpo dopo ogni incantesimo", () => {
  assert.ok(pg("bardo", 3, "valore").C.armature.includes("media")); assert.ok(!pg("bardo", 3, "sapienza").C.armature.includes("media"));
  assert.equal(turno(pg("bardo", 14, "valore")).dove("Magia da battaglia"), "bonus"); assert.equal(turno(pg("bardo", 14, "valore")).dove("Ispirazione da combattimento"), null, "la reazione è di chi ha il dado");
});

test("Collegio dell'Eloquenza: Parole inquietanti spende l'Ispirazione bardica, il resto ha usi suoi", () => {
  const v = L => pg("bardo", L, "eloquenza"), t = L => turno(v(L));
  assert.equal(t(3).dove("Parole inquietanti"), "bonus"); assert.equal(t(3).voce("Parole inquietanti").uso.k, "ispirazione"); assert.match(v(5).testo("Parole inquietanti"), /1d8/);
  assert.equal(t(6).dove("Linguaggio universale"), "azioni"); assert.equal(t(6).voce("Linguaggio universale").uso.max, 1);
  assert.equal(t(14).dove("Ispirazione contagiosa"), "reazioni"); assert.equal(t(14).voce("Ispirazione contagiosa").uso.max, 3);
});

test("Collegio della Creazione: oggetti sempre più grandi, e uno che combatte con i numeri del bardo", () => {
  const v = L => pg("bardo", L, "creazione");
  assert.match(v(3).testo("Compimento della creazione"), /60 mo/); assert.match(v(3).testo("Compimento della creazione"), /Medio/); assert.match(v(6).testo("Compimento della creazione"), /Grande/); assert.match(v(14).testo("Compimento della creazione"), /Enorme/);
  assert.match(v(6).testo("Creazione animata"), /40 PF/); assert.match(v(6).testo("Creazione animata"), /\+6 per colpire/); assert.match(v(6).testo("Creazione animata"), /1d10\+3/);
  assert.equal(turno(v(6)).dove("Creazione animata"), "azioni"); assert.equal(turno(v(6)).voce("Creazione animata").uso.max, 1); assert.match(v(3).testo("Granello di potenziale"), /CD 13/);
});

/* ---------- mago ---------- */
test("Le scuole del mago nel turno: ogni privilegio al suo momento, con i suoi usi", () => {
  nelTurno("mago", [
    ["abiurazione", 6, "Interdizione proiettata", "reazioni"],
    ["ammaliamento", 2, "Sguardo ipnotico", "azioni"], ["ammaliamento", 6, "Fascino istintivo", "reazioni"], ["ammaliamento", 14, "Alterare i ricordi", null],
    ["divinazione", 2, "Portento", "sempre", 2, "lungo"], ["divinazione", 13, "Portento", "sempre", 2, "lungo"], ["divinazione", 14, "Portento", "sempre", 3, "lungo"], ["divinazione", 10, "Terzo occhio", "azioni", 1, "breve"],
    ["evocazione", 2, "Evocazione minore", "azioni"], ["evocazione", 6, "Trasposizione benigna", "azioni", 1, "lungo"],
    ["illusione", 6, "Illusioni malleabili", "azioni"], ["illusione", 10, "Sé illusorio", "reazioni", 1, "breve"], ["illusione", 14, "Realtà illusoria", "bonus"],
    ["necromanzia", 2, "Mietitura sinistra", "colpisci"], ["necromanzia", 14, "Comandare non morti", "azioni"],
    ["trasmutazione", 2, "Alchimia minore", null], ["trasmutazione", 10, "Mutaforma", "azioni", 1, "breve"], ["trasmutazione", 14, "Maestro trasmutatore", "azioni", 1, "lungo"],
    ["canto-lama", 2, "Melodia della lama", "bonus", 2, "lungo"], ["canto-lama", 10, "Canzone di difesa", "reazioni"], ["canto-lama", 14, "Melodia della lama", "prima", 5, "lungo"],
    ["scribi", 2, "Calamo incantato", null], ["scribi", 6, "Mente manifesta", "bonus", 1, "lungo"], ["scribi", 14, "Comunione con il testo", "reazioni", 1, "lungo"],
  ]);
  assert.equal(turno(pg("mago", 2, "divinazione")).voce("Portento").unaVolta, true); assert.equal(turno(pg("mago", 14, "canto-lama")).voce("Melodia della lama").costo, "bonus");
  assert.deepEqual(turno(pg("mago", 10, "canto-lama")).voce("Canzone di difesa").slot.map(s => s.liv), [1, 2, 3, 4, 5], "si sceglie lo slot");
});

test("Scuola di Abiurazione: l'interdizione ha il doppio del livello più l'Intelligenza in PF", () => {
  const r = L => { const v = pg("mago", L, "abiurazione"); return v.C.riserve(L, v.X).find(x => x.k === "interdizione"); };
  assert.deepEqual([2, 10, 20].map(L => r(L).max), [7, 23, 43]); assert.equal(r(2).riposo, "lungo");
  const a = pg("mago", 2, "abiurazione"); assert.ok(a.C.tornaCon("lungo", 2, a.X, a.S).includes("interdizione"));
  assert.equal(datiTurno(pg("mago", 10, "abiurazione").C, pg("mago", 10, "abiurazione", { interdizione: 5 }).S).risorse.find(x => x.k === "interdizione").restano, 18);
});

test("Scuole del mago: i numeri della scheda nei testi, le resistenze, i trucchetti già pronti", () => {
  const v = (sotto, L) => pg("mago", L, sotto), dice = (sotto, L, nome, re) => assert.match(v(sotto, L).testo(nome), re, `${sotto} ${L}: ${nome}`);
  dice("ammaliamento", 2, "Sguardo ipnotico", /Saggezza CD 13/); dice("ammaliamento", 6, "Fascino istintivo", /Saggezza CD 14/); dice("ammaliamento", 14, "Alterare i ricordi", /4 ore/); dice("necromanzia", 14, "Comandare non morti", /Carisma CD 16/);
  dice("necromanzia", 6, "Servitori non morti", /\+6 PF/); dice("necromanzia", 6, "Servitori non morti", /\+3 ai danni/); dice("canto-lama", 2, "Melodia della lama", /\+3 alla CA/); dice("canto-lama", 14, "Melodia della lama", /\+3 ai danni/);
  for (const [sotto, nome] of [["abiurazione", "Abiurazione"], ["ammaliamento", "Ammaliamento"], ["divinazione", "Divinazione"], ["evocazione", "Evocazione"], ["illusione", "Illusione"], ["necromanzia", "Necromanzia"], ["trasmutazione", "Trasmutazione"]]) dice(sotto, 2, `Esperto di ${nome}`, /25 mo/);
  assert.ok(!v("necromanzia", 9).X.res.includes("Necrotico")); assert.ok(v("necromanzia", 10).X.res.includes("Necrotico"));
  assert.ok(v("illusione", 2).pronti.includes("Illusione minore")); assert.equal(v("scribi", 6).risorsa("menteIncantesimi").max, 3);
});

test("Canto della Lama: armature leggere e competenza in Intrattenere, senza sceglierla", () => {
  const v = pg("mago", 2, "canto-lama"); assert.ok(v.C.armature.includes("leggera")); assert.ok(v.X.skills.find(s => s.n === "Intrattenere").p); assert.ok(!pg("mago", 2, "divinazione").X.skills.find(s => s.n === "Intrattenere").p);
});

test("Formule dei trucchetti del mago: solo con le regole di Tasha", () => {
  const con = (tasha, l) => CLASSI.mago.novita(l, { tasha }).map(f => f[0]); assert.ok(con(true, 3).includes("Formule dei trucchetti")); assert.ok(!con(false, 3).includes("Formule dei trucchetti")); assert.ok(!con(true, 2).includes("Formule dei trucchetti"));
  assert.ok(pg("mago", 3, "divinazione").privilegi.includes("Formule dei trucchetti"));
});

/* ---------- monaco ---------- */
test("Le vie del monaco nel turno: ogni privilegio al suo momento, e quanto ki costa", () => {
  nelTurno("monaco", [
    ["ombra", 3, "Arti dell'ombra", "azioni", 3, "breve", 2], ["ombra", 6, "Passo dell'ombra", "prima"], ["ombra", 11, "Manto d'ombra", "azioni"], ["ombra", 17, "Opportunista", "reazioni"],
    ["quattro-elementi", 3, "Sintonia elementale", null],
    ["misericordia", 3, "Mano guaritrice", "azioni", 3, "breve"], ["misericordia", 3, "Mano del dolore", "colpisci", 3, "breve"], ["misericordia", 17, "Mano della misericordia suprema", "azioni", 1, "lungo"],
    ["se-astrale", 3, "Braccia del sé astrale", "prima", 3, "breve"], ["se-astrale", 6, "Volto del sé astrale", "bonus", 6, "breve"], ["se-astrale", 11, "Deviare energia", "reazioni"], ["se-astrale", 11, "Braccia potenziate", "colpisci"], ["se-astrale", 17, "Sé astrale risvegliato", "prima", 17, "breve", 5],
    /* le opzioni di Tasha per tutti i monaci */
    ["ombra", 2, "Arma personalizzata", null], ["ombra", 3, "Attacco infuso di ki", "bonus"], ["ombra", 4, "Guarigione accelerata", "azioni", 4, "breve", 2], ["ombra", 5, "Mira focalizzata", "sempre", 5, "breve"],
  ]);
  const con = tasha => [2, 3, 4, 5].flatMap(l => CLASSI.monaco.novita(l, { tasha }).map(f => f[0])).filter(n => ["Arma personalizzata", "Attacco infuso di ki", "Guarigione accelerata", "Mira focalizzata"].includes(n)).length;
  assert.deepEqual([con(true), con(false)], [4, 0]);
});

test("Un privilegio può spendere insieme il suo uso e del ki: se il ki non basta non si può usare", () => {
  const v = extra => pg("monaco", 17, "misericordia", extra), n = "Mano della misericordia suprema", x = turno(v({ ki: 2 })).voce(n);
  assert.deepEqual([x.uso.k, x.uso.insieme.k, x.uso.insieme.costo, x.uso.insieme.restano, x.disponibile], ["misericordiaSuprema", "ki", 5, 15, true]);
  const c = usa(v({ ki: 2 }).S, x, { chiave: "s:1:0" }); assert.deepEqual([c.misericordiaSuprema, c.ki], [1, 7]);
  assert.equal(turno(v({ ki: 13 })).voce(n).perche, "Ki finito"); assert.equal(turno(v({ misericordiaSuprema: 1 })).voce(n).perche, "Usi finiti");
});

test("Via dei Quattro Elementi: una disciplina al 3°, 6°, 11° e 17° livello, tra quelle permesse", () => {
  const s = CLASSI.monaco.sottoclassi["quattro-elementi"], c = (l, scelte = []) => s.scelte(l, { scelte }, {}).find(x => x.id === "disciplina");
  assert.deepEqual([3, 6, 11, 17].map(l => c(l).opzioni.length), [7, 9, 13, 16]); assert.equal(c(4), undefined);
  assert.ok(!c(6, [fatta("monaco", 3, "disciplina", "frusta")]).opzioni.some(o => o.id === "frusta"), "quella che conosce non si ripete");
  const v = pg("monaco", 11, "quattro-elementi", { scelte: [fatta("monaco", 3, "disciplina", "frusta"), fatta("monaco", 6, "disciplina", "zanne"), fatta("monaco", 11, "disciplina", "fenice")] }), t = turno(v);
  assert.deepEqual(["Frusta d'acqua", "Zanne del serpente di fuoco", "Fiamme della fenice"].map(n => [t.dove(n), t.voce(n).uso.k, t.voce(n).uso.costo]), [["bonus", "ki", 2], ["prima", "ki", 1], ["azioni", "ki", 4]]);
  assert.match(v.testo("Disciplina: Frusta d'acqua"), /Destrezza CD 14/); assert.match(v.testo("Discepolo degli elementi"), /4 ki/); assert.ok(!/ki/.test(pg("monaco", 4, "quattro-elementi").testo("Discepolo degli elementi")), "gli incantesimi più forti dal 5° livello");
  assert.equal(turno(pg("monaco", 6, "quattro-elementi", { scelte: [fatta("monaco", 6, "disciplina", "vento-nord")] })).voce("Morsa del vento del nord").conc, true);
});

test("Via della Misericordia: Intuizione e Medicina senza sceglierle, e le due mani crescono con il monaco", () => {
  const v = L => pg("monaco", L, "misericordia"), ab = n => v(3).X.skills.find(s => s.n === n).p; assert.ok(ab("Intuizione") && ab("Medicina"));
  assert.match(v(3).testo("Mano guaritrice"), /1d4\+2 PF/); assert.match(v(6).testo("Mano guaritrice"), /1d6\+2 PF.*paralizzat/); assert.match(v(11).testo("Mano guaritrice"), /ogni colpo/);
  assert.match(v(6).testo("Mano del dolore"), /avvelenat/); assert.deepEqual(v(5).C.extraDanni(5, v(5).X, v(5).S).find(e => e.id === "mano-dolore").parti, [{ n: 1, f: 6, mod: 2, t: "necrotici" }]);
});

test("Via del Sé Astrale: le braccia sono un'arma con la Saggezza, e crescono con le arti marziali", () => {
  const a = L => pg("monaco", L, "se-astrale").X.atk.find(x => x.n === "Braccia del sé astrale");
  assert.deepEqual([a(3).hit, a(3).dice, a(3).mod, a(3).propria], [4, [1, 4], 2, true]); assert.deepEqual([a(5).dice, a(17).dice], [[1, 6], [1, 10]]);
  assert.match(pg("monaco", 3, "se-astrale").testo("Braccia del sé astrale"), /CD 12/); assert.match(pg("monaco", 5, "se-astrale").testo("Braccia del sé astrale"), /2d6/);
});

/* ---------- paladino ---------- */
const GIURAMENTI = {
  devozione: ["Protezione dal bene e dal male", "Santuario", "Ristorare inferiore", "Zona di verità", "Faro di speranza", "Dissolvi magie", "Libertà di movimento", "Guardiano della fede", "Comunione", "Colpo infuocato"],
  antichi: ["Colpo intrappolante", "Parlare con gli animali", "Raggio di luna", "Passo velato", "Crescita vegetale", "Protezione dall'energia", "Tempesta di ghiaccio", "Pelle di pietra", "Comunione con la natura", "Passo arboreo"],
  sentinelle: ["Allarme", "Individuazione del magico", "Raggio di luna", "Vedere invisibilità", "Anti-individuazione", "Controincantesimo", "Aura di purezza", "Esilio", "Blocca mostri", "Scrutare"],
  gloria: ["Dardo tracciante", "Eroismo", "Arma magica", "Potenziare caratteristica", "Protezione dall'energia", "Velocità", "Compulsione", "Libertà di movimento", "Colpo infuocato", "Comunione"],
};
test("Giuramenti del paladino: due incantesimi sempre pronti al 3°, 5°, 9°, 13° e 17° livello", () => {
  for (const [g, nomi] of Object.entries(GIURAMENTI)) {
    [[2, 0], [3, 2], [5, 4], [9, 6], [13, 8], [17, 10]].forEach(([L, n]) => assert.deepEqual(pg("paladino", L, g).pronti.slice().sort(), nomi.slice(0, n).sort(), `${g} ${L}`));
    assert.match(pg("paladino", 5, g).testo("Incantesimi del giuramento"), new RegExp(nomi[2])); assert.ok(!pg("paladino", 17, g).magia.lista.some(i => nomi.includes(i.n)), `${g}: già pronti`);
  }
});

test("Giuramenti nel turno: Incanalare divinità, le reazioni, le trasformazioni del 20° livello", () => {
  const canale = (g, n, dove = "azioni") => [g, 3, `Incanalare divinità: ${n}`, dove, 1, "breve"];
  nelTurno("paladino", [
    canale("devozione", "Arma sacra"), canale("devozione", "Scacciare i sacrileghi"), ["devozione", 20, "Nimbo sacro", "azioni", 1, "lungo"],
    canale("antichi", "Ira della natura"), canale("antichi", "Scacciare gli infedeli"), ["antichi", 15, "Sentinella imperitura", null], ["antichi", 20, "Campione antico", "azioni", 1, "lungo"],
    canale("sentinelle", "Volontà della sentinella"), canale("sentinelle", "Abiurare creature extraplanari"), ["sentinelle", 15, "Punizione solerte", "reazioni"], ["sentinelle", 20, "Baluardo dei mortali", "prima", 1, "lungo"],
    canale("gloria", "Atleta impareggiabile", "bonus"), canale("gloria", "Punizione ispiratrice", "bonus"), ["gloria", 15, "Difesa gloriosa", "reazioni", 3, "lungo"], ["gloria", 20, "Leggenda vivente", "prima", 1, "lungo"],
    ["devozione", 14, "Tocco purificatore", "azioni", 3, "lungo"], ["vendetta", 20, "Angelo vendicatore", "azioni", 1, "lungo"],
  ]);
  assert.equal(pg("paladino", 15, "antichi").risorsa("sentinellaImperitura").max, 1); assert.match(pg("paladino", 3, "antichi").testo("Incanalare divinità: Ira della natura"), /CD 13/);
  assert.match(pg("paladino", 3, "gloria").testo("Incanalare divinità: Punizione ispiratrice"), /2d8\+3/);
});

test("Giuramento delle Sentinelle: dal 7° livello la competenza si somma all'iniziativa", () => {
  assert.deepEqual([6, 7, 9].map(L => pg("paladino", L, "sentinelle").X.ini), [2, 5, 6]); assert.equal(pg("paladino", 9, "gloria").X.ini, 2);
});

/* ---------- ranger ---------- */
test("Gli archetipi del ranger nel turno: ogni privilegio al suo momento, con gli usi contati", () => {
  nelTurno("ranger", [
    ["viandante-fatato", 3, "Colpi terribili", "colpisci"], ["viandante-fatato", 7, "Scambio seducente", "reazioni"], ["viandante-fatato", 11, "Rinforzi fatati", "azioni", 1, "lungo"], ["viandante-fatato", 15, "Viandante velato", "bonus", 2, "lungo"],
    ["custode-sciami", 3, "Sciame riunito", "colpisci"], ["custode-sciami", 7, "Marea avvolgente", "bonus", 3, "lungo"], ["custode-sciami", 15, "Dispersione brulicante", "reazioni", 5, "lungo"],
    ["signore-bestie", 3, "Compagno del ranger", "azioni"], ["signore-bestie", 7, "Addestramento eccezionale", "bonus"], ["signore-bestie", 11, "Furia bestiale", null],
    ["cacciatore", 14, "Svanire", "bonus"], ["cacciatore", 20, "Sterminatore di nemici", "colpisci"], ["cacciatore", 18, "Sensi ferini", null],
  ]);
});

test("Viandante fatato e Custode degli sciami: gli incantesimi che conoscono in più, al 3°, 5°, 9°, 13° e 17° livello", () => {
  const I = { "viandante-fatato": [["Charme su persone"], ["Passo velato"], ["Dissolvi magie"], ["Porta dimensionale"], ["Fuorviare"]], "custode-sciami": [["Luminescenza", "Mano magica"], ["Ragnatela"], ["Forma gassosa"], ["Occhio arcano"], ["Piaga degli insetti"]] };
  for (const [sotto, per] of Object.entries(I)) [2, 3, 5, 9, 13, 17].forEach((L, i) => assert.deepEqual(pg("ranger", L, sotto).pronti.filter(n => n !== "Evoca folletto (Tasha)").sort(), per.slice(0, i).flat().sort(), `${sotto} ${L}`));
  assert.ok(!pg("ranger", 10, "viandante-fatato").pronti.includes("Evoca folletto (Tasha)")); assert.ok(pg("ranger", 11, "viandante-fatato").pronti.includes("Evoca folletto (Tasha)"), "i Rinforzi fatati");
  assert.equal(pg("ranger", 5, "viandante-fatato").magia.limite, pg("ranger", 5, "cacciatore").magia.limite, "non contano tra i conosciuti");
});

test("Viandante fatato: la Saggezza su tutte le prove di Carisma, un'abilità a scelta, e i Colpi terribili che crescono", () => {
  const v = (L, extra) => pg("ranger", L, "viandante-fatato", extra), ab = (x, n) => x.X.skills.find(s => s.n === n).v;
  assert.deepEqual([ab(v(2), "Persuasione"), ab(v(3), "Persuasione"), ab(v(3), "Inganno"), ab(v(3), "Percezione")], [3, 5, 7, 4]);
  assert.equal(ab(v(3, { scores: { ...SCORES, sag: 8 } }), "Persuasione"), 4, "almeno +1");
  const c = CLASSI.ranger.sottoclassi["viandante-fatato"].scelte(3, { scelte: [] }, {}).find(x => /^abilita/.test(x.id)); assert.deepEqual(c.tra, ["Inganno", "Intrattenere", "Persuasione"]);
  assert.equal(ab(v(3, { scelte: [fatta("ranger", 3, c.id, ["Persuasione"])] }), "Persuasione"), 7);
  const d = L => v(L).C.extraDanni(L, v(L).X, v(L).S).find(e => e.id === "colpi-terribili").parti[0]; assert.deepEqual([d(3), d(11)], [{ n: 1, f: 4, t: "psichici" }, { n: 1, f: 6, t: "psichici" }]);
  assert.match(v(7).testo("Scambio seducente"), /CD 13/);
});

test("Custode degli sciami: dall'11° livello lo sciame è più forte", () => {
  const v = L => pg("ranger", L, "custode-sciami"); assert.match(v(3).testo("Sciame riunito"), /1d6.*CD 12/); assert.ok(!/pron/.test(v(3).testo("Sciame riunito"))); assert.match(v(11).testo("Sciame riunito"), /1d8.*prono.*mezza copertura/);
  assert.deepEqual([3, 11].map(L => v(L).C.extraDanni(L, v(L).X, v(L).S).find(e => e.id === "sciame").parti[0].f), [6, 8]);
});

test("Signore delle bestie: il compagno del manuale o, con Tasha, uno primordiale con i suoi numeri", () => {
  const s = CLASSI.ranger.sottoclassi["signore-bestie"], c = tasha => s.scelte(3, { scelte: [] }, { tasha }).find(x => x.id === "compagno"); assert.equal(c(false), undefined); assert.deepEqual(c(true).opzioni.map(o => o.id), ["bestia", "terra", "mare", "cielo"]);
  const v = (L, quale) => pg("ranger", L, "signore-bestie", { scelte: [fatta("ranger", 3, "compagno", quale)] }), pf = (L, quale) => { const x = v(L, quale); return x.C.riserve(L, x.X).find(r => r.k === "pfCompagno").max; };
  assert.deepEqual([pf(3, "bestia"), pf(3, "terra"), pf(3, "mare"), pf(3, "cielo"), pf(7, "cielo")], [12, 20, 20, 16, 32]);
  assert.ok(v(3, "bestia").privilegi.includes("Compagno del ranger") && !v(3, "terra").privilegi.includes("Compagno del ranger"));
  assert.match(v(3, "terra").testo("Compagno primordiale"), /\+4 a colpire, 1d8\+4 danni taglienti/); assert.match(v(3, "terra").testo("Bestia della terra"), /CA 15.*12 m.*CD 12/);
  assert.match(v(5, "mare").testo("Compagno primordiale"), /1d6\+5/); assert.match(v(7, "cielo").testo("Compagno primordiale"), /\+5 a colpire, 1d4\+6/); assert.match(v(7, "cielo").testo("Bestia del cielo"), /CA 16.*18 m/);
  assert.equal(turno(v(3, "terra")).dove("Compagno primordiale"), "bonus"); assert.equal(turno(v(3, "terra")).dove("Bestia della terra"), null); assert.equal(turno(v(7, "terra")).dove("Addestramento eccezionale"), null, "gli ordini con l'azione bonus li dà già");
});

test("Le alternative di Tasha per il ranger: esploratore esperto, consapevolezza primitiva, velo della natura", () => {
  const v = (L, ...scelte) => pg("ranger", L, "cacciatore", { scelte: scelte.map(([l, id, x]) => fatta("ranger", l, id, x)) }), esperto = [1, "esploratore-abile", "si"], maestria = [1, "maestria-esploratore", ["Percezione"]];
  assert.ok(v(10).privilegi.includes("Esploratore nato") && v(10).privilegi.includes("Nascondersi in piena vista") && v(10).privilegi.includes("Consapevolezza primordiale"));
  /* la maestria si sceglie solo se si è presa l'alternativa, e raddoppia la competenza */
  const chiede = x => mancanti(x.C.percorso(x.S)).some(r => r.def.id === "maestria-esploratore"); assert.equal(chiede(v(1)), false); assert.equal(chiede(v(1, esperto)), true);
  assert.equal(v(1, esperto, maestria).X.skills.find(s => s.n === "Percezione").v, 6);
  assert.deepEqual([v(5, esperto), v(6, esperto), v(10, esperto)].map(x => x.privilegi.filter(n => ["Esploratore esperto", "Girovago", "Instancabile"].includes(n)).length), [1, 2, 3]);
  const t = turno(v(10, esperto, [10, "velo-natura", "si"])), usi = n => [t.dove(n), t.voce(n).uso.max]; assert.deepEqual(usi("Instancabile"), ["azioni", 4]); assert.deepEqual(usi("Velo della natura"), ["bonus", 4]);
  assert.match(v(10, esperto).testo("Instancabile"), /1d8\+2 PF temporanei/); assert.ok(!v(10, [10, "velo-natura", "si"]).privilegi.includes("Nascondersi in piena vista"));
  const p = L => v(L, [3, "primordiale", "si"]); assert.deepEqual([3, 5, 9, 13, 17].map(L => p(L).pronti.length), [1, 2, 3, 4, 5]); assert.deepEqual(p(17).pronti, ["Parlare con gli animali", "Sensi animali", "Parlare con i vegetali", "Localizzare creatura", "Comunione con la natura"]);
  assert.deepEqual([3, 17].map(L => p(L).risorsa("primitiva").max), [1, 5]); assert.equal(v(5).risorsa("primitiva"), undefined); assert.deepEqual(v(5).pronti, []);
  const f = v(6, [1, "nemico-favorito", "si"]); assert.deepEqual(f.C.extraDanni(6, f.X, f.S).find(e => e.id === "favorito").parti, [{ n: 1, f: 6, t: "arma" }]); assert.ok(!v(6).C.extraDanni(6, v(6).X, v(6).S).some(e => e.id === "favorito"));
});

/* ---------- stregone ---------- */
test("Le origini dello stregone nel turno: ogni privilegio al suo momento, con gli usi contati", () => {
  nelTurno("stregone", [
    ["magia-selvaggia", 1, "Impulso di magia selvaggia", null], ["magia-selvaggia", 1, "Maree del caos", "sempre", 1, "lungo"], ["magia-selvaggia", 6, "Piegare la fortuna", "reazioni", 6, "lungo", 2],
    ["magia-selvaggia", 14, "Caos controllato", null], ["magia-selvaggia", 18, "Bombardamento magico", "colpisci"],
    ["anima-meccanica", 1, "Ripristino dell'equilibrio", "reazioni", 2, "lungo"], ["anima-meccanica", 6, "Bastione della legge", "azioni", 6, "lungo"],
    ["anima-meccanica", 14, "Trance dell'ordine", "prima", 1, "lungo"], ["anima-meccanica", 18, "Cavalleria meccanica", "azioni", 1, "lungo"],
    ["mente-aberrante", 1, "Conversazione telepatica", "bonus"], ["mente-aberrante", 6, "Stregoneria psionica", "sempre", 6, "lungo"], ["mente-aberrante", 6, "Difese psichiche", null],
    ["mente-aberrante", 14, "Rivelazione della carne", "bonus", 14, "lungo"], ["mente-aberrante", 18, "Implosione distorcente", "azioni", 1, "lungo"],
  ]);
  assert.match(pg("stregone", 18, "mente-aberrante").testo("Implosione distorcente"), /CD 17.*3d10/); assert.deepEqual([5, 6].map(L => pg("stregone", L, "mente-aberrante").C.resistenze(L)), [[], ["Psichico"]]);
});

test("Finito l'uso gratis, i poteri più forti delle origini si pagano in punti stregoneria", () => {
  const poi = (sotto, L, k, nome, altro = {}) => turno(pg("stregone", L, sotto, { [k]: 1, ...altro })).voce(nome);
  [["anima-meccanica", 14, "tranceOrdine", "Trance dell'ordine", 5], ["anima-meccanica", 18, "cavalleriaMeccanica", "Cavalleria meccanica", 7], ["mente-aberrante", 18, "implosione", "Implosione distorcente", 5]]
    .forEach(([sotto, L, k, nome, costo]) => { const x = poi(sotto, L, k, nome); assert.deepEqual([x.uso.k, x.uso.costo, x.disponibile], ["stregoneria", costo, true], nome);
      assert.equal(poi(sotto, L, k, nome, { stregoneria: L - costo + 1 }).disponibile, false, `${nome}: i punti non bastano`); });
});

test("Quanto spendere si sceglie, entro il massimo: Bastione della legge, Rivelazione della carne, Incantesimo raddoppiato", () => {
  const v = pg("stregone", 6, "anima-meccanica"), b = turno(v).voce("Bastione della legge");
  assert.deepEqual([b.uso.k, b.uso.costo, b.uso.punti, b.uso.tetto], ["stregoneria", 1, true, 5]); assert.ok(!/punti stregoneria/.test(b.testo), "il prezzo sta accanto al nome");
  assert.equal(usa(v.S, b, { chiave: "s:1:0", quanto: 3 }).stregoneria, 3); assert.equal(turno(pg("stregone", 14, "mente-aberrante")).voce("Rivelazione della carne").uso.tetto, 4);
  const r = turno(pg("stregone", 5, "draconica", { scelte: [fatta("stregone", 3, "metamagia", ["raddoppiato", "rapido"])] }));
  assert.deepEqual([r.voce("Incantesimo raddoppiato").uso.punti, r.voce("Incantesimo raddoppiato").uso.tetto], [true, 9]); assert.deepEqual([r.voce("Incantesimo rapido").uso.costo, r.voce("Incantesimo rapido").uso.punti], [2, undefined]);
});

test("Anima meccanica e Mente aberrante: gli incantesimi che arrivano con l'origine, e uno che si cambia con un altro", () => {
  const I = { "anima-meccanica": [["Allarme", "Protezione dal bene e dal male"], ["Aiuto", "Ristorare inferiore"], ["Dissolvi magie", "Protezione dall'energia"], ["Evoca costrutto", "Libertà di movimento"], ["Muro di forza", "Ristorare superiore"]],
    "mente-aberrante": [["Scheggia della mente", "Braccia di Hadar", "Sussurri dissonanti"], ["Calmare emozioni", "Individuazione dei pensieri"], ["Fame di Hadar", "Inviare"], ["Evoca aberrazione", "Tentacoli neri"], ["Legame telepatico", "Telecinesi"]] };
  for (const [sotto, per] of Object.entries(I)) [1, 3, 5, 7, 9].forEach((L, i) => assert.deepEqual(pg("stregone", L, sotto).pronti.slice().sort(), per.slice(0, i + 1).flat().sort(), `${sotto} ${L}`));
  assert.equal(pg("stregone", 5, "mente-aberrante").magia.limite, pg("stregone", 5, "draconica").magia.limite, "non contano tra i conosciuti");
  /* si parte già con quelli del manuale: salendo non si chiede niente, ma in «Le tue scelte» uno si può cambiare */
  const v = pg("stregone", 5, "mente-aberrante"), riga = v.C.percorso(v.S).find(r => r.def.dopo && r.livello === 3);
  assert.deepEqual(riga.valore, ["Calmare emozioni", "Individuazione dei pensieri"]); assert.ok(!mancanti(v.C.percorso(v.S)).some(r => r.def.dopo));
  assert.ok(!pg("stregone", 2, "mente-aberrante").C.passo(pg("stregone", 2, "mente-aberrante").S, "stregone").scelte.some(c => c.dopo));
  const o = opzioniRiga(v.C, v.S, riga).map(x => x.id); assert.ok(o.includes("Suggestione") && o.includes("Localizzare oggetto") && !o.includes("Invisibilità") && !o.includes("Frantumare"));
  const S = applica(v.C, v.S, riga, ["Calmare emozioni", "Suggestione"]), dopo = pg("stregone", 5, "mente-aberrante", { scelte: S.scelte });
  assert.ok(dopo.pronti.includes("Suggestione") && !dopo.pronti.includes("Individuazione dei pensieri")); assert.match(dopo.testo("Incantesimi psionici"), /Suggestione/); assert.ok(!dopo.magia.lista.some(i => i.n === "Suggestione"));
});

test("Le opzioni di Tasha per lo stregone: due Metamagie in più, Stregoneria versatile, Guida magica", () => {
  const opz = tasha => CLASSI.stregone.scelte(3, { scelte: [] }, { tasha }).find(c => c.id === "metamagia").opzioni.map(o => o.id), nov = (l, tasha) => CLASSI.stregone.novita(l, { tasha }).map(n => n[0]).join(" ");
  assert.deepEqual(opz(true).filter(x => !opz(false).includes(x)), ["mirato", "trasmutato"]);
  assert.match(nov(4, true), /Stregoneria versatile/); assert.match(nov(5, true), /Guida magica/); assert.ok(!/versatile|Guida/.test(nov(4, false) + nov(5, false)));
  const v = L => pg("stregone", L, "draconica", { scelte: [fatta("stregone", 3, "metamagia", ["mirato", "trasmutato"])] }), t = turno(v(5));
  assert.deepEqual(["Incantesimo mirato", "Incantesimo trasmutato", "Guida magica"].map(n => [t.dove(n), t.voce(n).uso.costo]), [["sempre", 2], ["sempre", 1], ["sempre", 1]]); assert.ok(!v(4).privilegi.includes("Guida magica"));
});

/* ---------- warlock ---------- */
/* un warlock con le sue scelte: [livello, id, valore] */
const warlock = (L, sotto, ...scelte) => pg("warlock", L, sotto, { scelte: scelte.map(([l, id, x]) => fatta("warlock", l, id, x)) });
test("I patroni del warlock nel turno: ogni privilegio al suo momento, con gli usi contati", () => {
  nelTurno("warlock", [
    ["signore-fatato", 1, "Presenza fatata", "azioni", 1, "breve"], ["signore-fatato", 6, "Fuga nella nebbia", "reazioni", 1, "breve"],
    ["signore-fatato", 10, "Difese seducenti", "reazioni"], ["signore-fatato", 14, "Delirio oscuro", "azioni", 1, "breve"],
    ["grande-antico", 1, "Mente risvegliata", null], ["grande-antico", 6, "Interdizione entropica", "reazioni", 1, "breve"], ["grande-antico", 10, "Scudo dei pensieri", null], ["grande-antico", 14, "Creare servitore", "azioni"],
    ["genio", 1, "Recipiente del genio", null], ["genio", 1, "Rifugio portatile", "azioni", 1, "lungo"], ["genio", 1, "Ira del genio", "colpisci"], ["genio", 6, "Dono elementale", "bonus", 3, "lungo"],
    ["genio", 10, "Santuario del recipiente", null], ["genio", 14, "Desiderio limitato", "azioni", 1, "lungo"],
    ["insondabile", 1, "Tentacolo delle profondità", "bonus", 2, "lungo"], ["insondabile", 1, "Muovere il tentacolo", "bonus"], ["insondabile", 1, "Dono del mare", null], ["insondabile", 6, "Anima oceanica", null],
    ["insondabile", 6, "Spirale guardiana", "reazioni"], ["insondabile", 10, "Presa dei tentacoli", "azioni", 1, "lungo"], ["insondabile", 14, "Immersione insondabile", "azioni", 1, "breve"],
  ]);
  const v = pg("warlock", 14, "signore-fatato"); assert.match(v.testo("Presenza fatata"), /CD 16/); assert.equal(turno(v).voce("Delirio oscuro").conc, true); assert.equal(turno(pg("warlock", 5, "genio")).voce("Ira del genio").unaVolta, true);
});

test("I patroni del warlock allargano l'elenco: due incantesimi per ogni livello di slot, da imparare come gli altri", () => {
  const G = [["Individuazione del bene e del male"], ["Forza fantasmagorica"], ["Creare cibo e acqua"], ["Allucinazione mortale"], ["Creazione"]], genio = altri => G.map((x, i) => [...x, altri[i]]);
  const I = [
    ["immondo", null, [["Mani brucianti", "Comando"], ["Cecità/Sordità", "Raggio rovente"], ["Palla di fuoco", "Nube maleodorante"], ["Scudo di fuoco", "Muro di fuoco"], ["Colpo infuocato", "Santificare"]]],
    ["signore-fatato", null, [["Luminescenza", "Sonno"], ["Calmare emozioni", "Forza fantasmagorica"], ["Intermittenza", "Crescita vegetale"], ["Dominare bestie", "Invisibilità superiore"], ["Dominare persone", "Sembrare"]]],
    ["grande-antico", null, [["Sussurri dissonanti", "Risata incontenibile"], ["Individuazione dei pensieri", "Forza fantasmagorica"], ["Chiaroveggenza", "Inviare"], ["Dominare bestie", "Tentacoli neri"], ["Dominare persone", "Telecinesi"]]],
    ["insondabile", null, [["Creare o distruggere acqua", "Onda tonante"], ["Folata di vento", "Silenzio"], ["Fulmine", "Tempesta di nevischio"], ["Controllare acqua", "Evoca elementale (Tasha)"], ["Cono di freddo", "Mano arcana"]]],
    ["genio", "dao", genio(["Santuario", "Crescita spinosa", "Fondersi nella pietra", "Scolpire pietra", "Muro di pietra"])], ["genio", "djinni", genio(["Onda tonante", "Folata di vento", "Muro di vento", "Invisibilità superiore", "Sembrare"])],
    ["genio", "efreeti", genio(["Mani brucianti", "Raggio rovente", "Palla di fuoco", "Scudo di fuoco", "Colpo infuocato"])], ["genio", "marid", genio(["Nube di nebbia", "Sfocatura", "Tempesta di nevischio", "Controllare acqua", "Cono di freddo"])],
    ["genio", null, G],
  ];
  const suoi = incantesimiDi("warlock", { tasha: true }).map(i => i.n);
  for (const [sotto, tipo, per] of I) [1, 3, 5, 7, 9].forEach((L, i) => {
    const v = warlock(L, sotto, ...(tipo ? [[1, "tipo-genio", tipo]] : [])), inPiu = v.magia.lista.map(x => x.n).filter(n => !suoi.includes(n)), chi = `${sotto} ${tipo || ""} ${L}`;
    assert.deepEqual(inPiu.slice().sort(), per.slice(0, i + 1).flat().filter(n => !suoi.includes(n)).sort(), chi); assert.ok(!per.flat().some(n => v.pronti.includes(n)), `${chi}: si scelgono, non si conoscono già`);
    const voce = v.C.gruppiPrivilegi(L, v.X, v.S)[0].voci.find(([n]) => /^Incantesimi del/.test(n)); per.slice(0, i + 1).flat().forEach(n => assert.ok(voce[1].includes(n), `${chi}: la scheda dice ${n}`));
  });
});

test("Il patrono Genio: di che genio si tratta decide i danni, la resistenza e il recipiente; e un desiderio al 17° livello", () => {
  const def = CLASSI.warlock.sottoclassi.genio.scelte(1, { scelte: [] }, {}).find(c => c.id === "tipo-genio"); assert.deepEqual(def.opzioni.map(o => o.id), ["dao", "djinni", "efreeti", "marid"]);
  const v = (L, tipo) => warlock(L, "genio", ...(tipo ? [[1, "tipo-genio", tipo]] : []));
  assert.deepEqual(["dao", "djinni", "efreeti", "marid"].map(t => v(6, t).C.resistenze(6)), [["Contundente"], ["Tuono"], ["Fuoco"], ["Freddo"]]); assert.deepEqual([v(5, "dao").C.resistenze(5), v(6).C.resistenze(6)], [[], []]);
  assert.match(v(5, "marid").testo("Ira del genio"), /3 danni da freddo/); assert.match(v(5).testo("Ira del genio"), /3 danni/); assert.match(v(5, "dao").testo("Recipiente del genio"), /CA 14, 8 PF/); assert.match(v(5, "dao").testo("Rifugio portatile"), /6 ore/);
  /* mentre si sale si legge quale incantesimo porta ogni genio, non «dipende» */
  const nuovo = l => CLASSI.warlock.sottoclassi.genio.novita(l).find(n => n[0] === "Incantesimi del Genio")[1];
  assert.match(nuovo(1), /a seconda del genio: Santuario \(dao\), Onda tonante \(djinni\), Mani brucianti \(efreeti\) o Nube di nebbia \(marid\)/);
  assert.match(nuovo(3), /a seconda del genio: Crescita spinosa \(dao\), Folata di vento \(djinni\), Raggio rovente \(efreeti\) o Sfocatura \(marid\)/);
  const nove = sotto => { const x = sotto === "genio" ? v(17, "dao") : warlock(17, sotto); return CLASSI.warlock.scelte(17, x.S, { tasha: true }).find(c => c.id === "arcanum-9").opzioni.map(o => o.id); };
  assert.ok(nove("genio").includes("Desiderio") && !nove("immondo").includes("Desiderio") && nove("immondo").includes("Previsione"));
});

test("Grande Antico e Insondabile: resistenze, il tentacolo che cresce al 10° livello, e Tentacoli neri senza impararlo", () => {
  assert.deepEqual([9, 10].map(L => pg("warlock", L, "grande-antico").C.resistenze(L)), [[], ["Psichico"]]); assert.deepEqual([5, 6].map(L => pg("warlock", L, "insondabile").C.resistenze(L)), [[], ["Freddo"]]);
  const v = L => pg("warlock", L, "insondabile"), t = L => v(L).testo("Tentacolo delle profondità");
  assert.match(t(1), /\+5 per colpire, 1d8 danni da freddo/); assert.match(t(10), /\+7 per colpire, 2d8 danni da freddo/); assert.match(v(6).testo("Spirale guardiana"), /1d8/); assert.match(v(10).testo("Spirale guardiana"), /2d8/);
  assert.deepEqual([v(9).pronti, v(10).pronti], [[], ["Tentacoli neri"]]); assert.match(v(10).testo("Presa dei tentacoli"), /10 PF temporanei/); assert.equal(v(10).magia.limite, pg("warlock", 10, "immondo").magia.limite);
});

test("Suppliche e doni del patto che cambiano la scheda: due abilità, i trucchetti del Tomo, il famiglio", () => {
  const v = (L, ...s) => warlock(L, "immondo", ...s), ab = x => x.X.skills.find(s => s.n === "Persuasione");
  assert.deepEqual([ab(v(2)).v, ab(v(2, [2, "suppliche", ["influenza", "vista-diavolo"]])).v], [3, 5]); assert.equal(ab(v(2, [2, "suppliche", ["influenza", "vista-diavolo"]])).p, true);
  const chiede = x => mancanti(x.C.percorso(x.S)).some(r => r.def.id === "trucchetti-tomo"); assert.deepEqual(["tomo", "lama", "catena"].map(d => chiede(v(3, [3, "dono-patto", d]))), [true, false, false]);
  const def = CLASSI.warlock.scelte(3, { scelte: [] }, { tasha: false }).find(c => c.id === "trucchetti-tomo"), o = def.opzioni.map(x => x.id); assert.equal(def.quante, 3);
  assert.ok(["Fiamma sacra", "Randello incantato", "Mano magica"].every(n => o.includes(n)) && !o.includes("Lama verdefiamma")); assert.ok(CLASSI.warlock.scelte(3, { scelte: [] }, { tasha: true }).find(c => c.id === "trucchetti-tomo").opzioni.some(x => x.id === "Lama verdefiamma"));
  const tomo = v(3, [3, "dono-patto", "tomo"], [3, "trucchetti-tomo", ["Fiamma sacra", "Guida", "Randello incantato"]]);
  assert.deepEqual(tomo.pronti, ["Fiamma sacra", "Guida", "Randello incantato"]); assert.match(tomo.testo("Dono del patto: Patto del Tomo"), /Fiamma sacra, Guida e Randello incantato/); assert.equal(tomo.magia.trucchetti.limite, 2, "non contano tra i conosciuti");
  assert.deepEqual(v(3, [3, "dono-patto", "catena"]).pronti, ["Trova famiglio"]); assert.deepEqual(v(3, [3, "dono-patto", "lama"]).pronti, []);
});

test("Lama assetata: due attacchi con la stessa azione, e solo per chi l'ha presa", () => {
  const n = v => datiTurno(v.C, v.S).perAzione, lama = [3, "dono-patto", "lama"];
  assert.deepEqual([n(warlock(5, "immondo", lama)), n(warlock(5, "immondo", lama, [5, "suppliche", ["lama-assetata"]]))], [1, 2]);
});

test("Arcanum mistico: si sceglie da un elenco, e nel turno si vede che cosa fa, con il suo uso", () => {
  const c = CLASSI.warlock.scelte(11, { scelte: [] }, { tasha: true }).find(x => x.id === "arcanum-6"); assert.ok(c.opzioni.length > 5 && c.opzioni.every(o => ELENCO.find(i => i.n === o.id).liv === 6));
  const v = warlock(13, "immondo", [11, "arcanum-6", "Cerchio di morte"], [13, "arcanum-7", "Dito della morte"]), t = turno(v), x = t.voce("Arcanum mistico di 6° livello");
  assert.deepEqual([t.dove("Arcanum mistico di 6° livello"), x.uso.k, x.uso.max, t.voce("Arcanum mistico di 7° livello").uso.k], ["azioni", "arcanum6", 1, "arcanum7"]); assert.match(x.testo, /Cerchio di morte/); assert.equal(x.slot, null, "non spende slot");
  assert.ok(warlock(11, "immondo").privilegi.includes("Arcanum mistico di 6° livello"), "da scegliere: la scheda lo ricorda"); assert.equal(turno(warlock(11, "immondo")).dove("Arcanum mistico di 6° livello"), null);
  /* un nome scritto a mano con una versione vecchia dell'app resta com'è */
  assert.match(warlock(11, "immondo", [11, "arcanum-6", "Un incantesimo del master"]).testo("Arcanum mistico di 6° livello"), /Un incantesimo del master/);
});

test("Le suppliche che danno un incantesimo una volta per riposo lungo: contate, e con lo slot da scegliere", () => {
  const v = warlock(9, "immondo", [2, "suppliche", ["ladro-fati", "passo-ascendente"]], [5, "suppliche", ["impantanare-mente"]]), t = turno(v), x = t.voce("Ladro dei cinque fati");
  assert.deepEqual([t.dove("Ladro dei cinque fati"), x.uso.max, x.slot.map(s => s.liv), x.conc], ["azioni", 1, [5], true]);
  const dopo = usa(v.S, x, { chiave: "s:1:0", liv: 5 }); assert.deepEqual([dopo.slot5, dopo[x.uso.k]], [1, 1]); assert.equal(v.risorsa(x.uso.k).riposo, "lungo");
  assert.equal(t.dove("Impantanare la mente"), "azioni"); assert.deepEqual([t.dove("Passo ascendente"), t.voce("Passo ascendente").uso], ["azioni", null], "a volontà");
});

test("Le opzioni di Tasha per il warlock: il Patto del Talismano, otto suppliche, Versatilità occulta", () => {
  const def = (l, tasha, id, scelte = []) => CLASSI.warlock.scelte(l, { scelte }, { tasha }).find(c => c.id === id).opzioni.map(o => o.id);
  assert.deepEqual([def(3, false, "dono-patto"), def(3, true, "dono-patto")], [["catena", "lama", "tomo"], ["catena", "lama", "tomo", "talismano"]]);
  const nuove = (l, dono) => { const s = dono ? [fatta("warlock", 3, "dono-patto", dono)] : []; return def(l, true, "suppliche", s).filter(x => !def(l, false, "suppliche", s).includes(x)).sort(); };
  assert.deepEqual(nuove(2), ["mente-occulta"]); assert.deepEqual(nuove(5, "lama"), ["mente-occulta", "schiavitu-immortale"]); assert.deepEqual(nuove(5, "catena"), ["investitura-catene", "mente-occulta", "schiavitu-immortale"]);
  assert.deepEqual([nuove(5, "tomo"), nuove(9, "tomo")], [["mente-occulta", "schiavitu-immortale", "scrittura-lontana"], ["dono-protettore", "mente-occulta", "schiavitu-immortale", "scrittura-lontana"]]);
  assert.deepEqual([5, 7, 12].map(l => nuove(l, "talismano").filter(x => /talismano/.test(x))), [["castigo-talismano"], ["castigo-talismano", "protezione-talismano"], ["castigo-talismano", "legame-talismano", "protezione-talismano"]]);
  const nov = (l, tasha) => CLASSI.warlock.novita(l, { tasha }).map(n => n[0]).join(" "); assert.match(nov(4, true), /Versatilità occulta/); assert.ok(!/Versatilità/.test(nov(4, false) + nov(5, true)));
  const con = (dono, ...suppliche) => warlock(12, "immondo", [3, "dono-patto", dono], [5, "suppliche", suppliche]);
  [["talismano", null, "Patto del Talismano", "sempre", 4], ["talismano", "protezione-talismano", "Protezione del talismano", "sempre", 4], ["talismano", "legame-talismano", "Legame del talismano", "azioni", 4], ["talismano", "castigo-talismano", "Castigo del talismano", "reazioni"],
    ["tomo", "dono-protettore", "Dono del protettore", "sempre", 1], ["tomo", "scrittura-lontana", "Scrittura lontana", "azioni"], ["catena", "investitura-catene", "Investitura del signore delle catene", "bonus"], ["lama", "mente-occulta", "Mente occulta", null], ["lama", "schiavitu-immortale", "Schiavitù immortale", null]]
    .forEach(([dono, id, nome, dove, usi]) => { const v = con(dono, ...(id ? [id] : [])), t = turno(v); assert.ok(v.privilegi.some(n => n.endsWith(nome)), nome); assert.equal(t.dove(nome), dove, nome);
      if (usi) { assert.equal(t.voce(nome).uso.max, usi, nome); assert.equal(v.risorsa(t.voce(nome).uso.k).riposo, "lungo", nome); } else if (dove) assert.equal(t.voce(nome).uso, null, nome); });
  assert.equal(con("lama", "schiavitu-immortale").risorsa("schiavituImmortale").max, 1); assert.match(con("talismano", "castigo-talismano").testo("Supplica: Castigo del talismano"), /4 danni psichici/);
});

/* ---------- tutte le sottoclassi di tutte le classi, livello per livello ---------- */
/* i campi della scheda: una risorsa non può chiamarsi così, o ci scriverebbe sopra */
const CAMPI = `level maxhp hp temp ca speed scores styles asi history scelte weapons coins res attuned inv conds indossati insp conc effetto effetti az reazione riduzione riduzioneFino exh deathS deathF
  morteTurno ai re ind notes chi livelli sottoclassi privilegi incantesimiMiei munizioni mancante mancanti daParte curato preparati conosciuti pozioni aspetto id nome`.split(/\s+/);
const FONTI = ["Manuale del Giocatore", "Calderone di Tasha", "Guida di Xanathar", "Guida del Dungeon Master"];
const TUTTE = Object.entries(CLASSI).filter(([, cl]) => !cl.seguace).flatMap(([classe, cl]) => Object.entries(cl.sottoclassi || {}).map(([sotto, s]) => ({ classe, cl, sotto, s, dal: cl.sottoclasseAl || 1 })));
const ROTTO = /undefined|NaN|\bnull\b|\[object|  |\b1 volte|\b[Uu]na volte|\+[-−+]|\. \.|\.\.|:\s*:|: \.|\b0 (creature|dadi|volte)/;
const sano = (t, dove, min = 2) => { assert.equal(typeof t, "string", dove); assert.ok(t.trim().length >= min && !ROTTO.test(t), `${dove}: «${t}»`); };
/* le scelte fatte tutte, una dopo l'altra, prendendo le prime opzioni come chi sale di livello */
const conScelte = (classe, sotto, L) => {
  const v = pg(classe, L, sotto); let S = v.S;
  for (let giri = 0; giri < 80; giri++) {
    const r = mancanti(v.C.percorso(S))[0]; if (!r) return S;
    const o = opzioniRiga(v.C, S, r), dove = `${classe}/${sotto} ${r.livello}: ${r.def.titolo}`;
    if (r.def.tipo !== "testo") assert.ok(o.length >= (r.def.quante || 1), `${dove}: mancano le opzioni`);
    S = applica(v.C, S, r, aElenco(r.def) ? o.slice(0, quanteDi(r.def, o)).map(x => x.id) : (o[0] || {}).id, "Prova scritta a mano");
  }
  assert.fail(`${classe}/${sotto}: le scelte non finiscono mai`);
};

test("Ogni sottoclasse dice chi è, da che manuale viene e che cosa porta a ogni livello", () => {
  for (const { classe, sotto, s, dal } of TUTTE) {
    const chi = `${classe}/${sotto}`; sano(s.nome, chi); sano(s.testo, chi); if (s.fonte) assert.ok(FONTI.some(f => s.fonte.startsWith(f)), chi);
    const nov = l => (s.novita ? s.novita(l, { tasha: true }) : []);
    assert.ok(nov(dal).length, `${chi}: al primo livello non porta niente`);
    for (let l = 1; l <= 20; l++) nov(l).forEach(([n, t]) => { sano(n, `${chi} ${l}`); sano(t, `${chi} ${l} ${n}`); assert.ok(l >= dal, `${chi}: ${n} prima di averla`); });
  }
});

test("Con tutte le scelte fatte ogni sottoclasse funziona dal primo livello al ventesimo: testi, risorse, incantesimi", () => {
  const diChi = {};
  for (const { classe, sotto, s, dal } of TUTTE) {
    const piena = conScelte(classe, sotto, 20);
    for (let L = dal; L <= 20; L++) {
      const chi = `${classe}/${sotto} ${L}`, v = pg(classe, L, sotto, { scelte: piena.scelte.filter(x => x.al <= L), styles: piena.styles }), nomi = new Set();
      s.privilegi(L, v.X, v.S, { tasha: true }).forEach(([n, t]) => { sano(n, chi); sano(t, `${chi} ${n}`); assert.ok(!nomi.has(n), `${chi}: ${n} due volte`); nomi.add(n); });
      const chiavi = new Set();
      [...v.tutte(), ...v.C.riserve(L, v.X)].forEach(r => {
        assert.ok(r.k && !chiavi.has(r.k) && !CAMPI.includes(r.k), `${chi}: chiave ${r.k}`); chiavi.add(r.k); sano(r.nome, chi); sano(r.testo, `${chi} ${r.nome}`);
        assert.ok(Number.isInteger(r.max) && r.max >= 1 && ["breve", "lungo"].includes(r.riposo), `${chi}: ${r.nome} ${r.max} ${r.riposo}`);
        if (!/^slot\d$|^canale$/.test(r.k)) { assert.equal(diChi[r.k] || classe, classe, `${r.k} è di due classi`); diChi[r.k] = classe; }
      });
      v.tutte().filter(r => r.poi).forEach(r => assert.ok(chiavi.has(r.poi.k) && r.poi.costo >= 1, `${chi}: ${r.nome} si paga con ${r.poi.k}`));
      [...(s.incantesimiPronti ? s.incantesimiPronti(L, v.S) : []), ...(s.elencoInPiu ? s.elencoInPiu(L, v.S) : [])].forEach(n => assert.ok(ELENCO.some(i => i.n === n), `${chi}: incantesimo «${n}»`));
      (s.extraDanni ? s.extraDanni(L, v.X, v.S) : []).forEach(e => { sano(e.nome, chi); sano(e.nota, chi); e.parti.forEach(p => assert.ok(p.n >= 1 && p.f >= 4 && p.t, `${chi} ${e.nome}`)); });
      datiTurno(v.C, v.S);
    }
  }
});

test("Le scelte delle sottoclassi sono fatte bene: opzioni diverse, spiegate, e abbastanza per sceglierne quante ne servono", () => {
  for (const { classe, sotto, s } of TUTTE.filter(x => x.s.scelte)) for (const tasha of [true, false]) for (let l = 1; l <= 20; l++) {
    const defs = s.scelte(l, { scelte: [], styles: [], chi: {} }, { tasha }), chi = `${classe}/${sotto} ${l}`;
    assert.equal(new Set(defs.map(d => d.id)).size, defs.length, chi);
    defs.forEach(d => { sano(d.titolo, chi); if (!d.opzioni) return;
      assert.equal(new Set(d.opzioni.map(o => o.id)).size, d.opzioni.length, `${chi} ${d.id}`); assert.ok(d.opzioni.length >= (d.quante || 1), `${chi} ${d.id}`);
      d.opzioni.forEach(o => { sano(o.nome, chi); sano(o.testo, `${chi} ${o.nome}`); }); });
  }
});
