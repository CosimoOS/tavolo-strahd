/* La pagina Azioni: che cosa può fare un personaggio, diviso per ciò che costa, una riga per ogni cosa (js/regole/azioni.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { FIGURE } from "../js/disegno/figure.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { datiTurno } from "../js/regole/datiTurno.js";
import { possibilita } from "../js/regole/possibilita.js";
import { aspettando, azioni, breve, nota } from "../js/regole/azioni.js";
import { IN_BREVE, inUnaRiga } from "../js/classi/inUnaRiga.js";

const TASHA = { tasha: true, munizioniInfinite: true };
const { rombosogliola, petrus, rex } = PERSONAGGI;
const di = (P, extra = {}) => { const S = normalizza(P.def, extra), X = calcola(P, S); return azioni(P, S, X, possibilita(datiTurno(P, S, TASHA), { chiave: "scheda", reazione: true, vivi: [] })); };
/* gli stessi, a metà di un turno: che cosa si è già speso sta in S.az */
const inTurno = (P, extra = {}, x = {}) => { const S = normalizza(P.def, extra), p = possibilita(datiTurno(P, S, TASHA), { chiave: "k", reazione: true, vivi: [], ...x }); return { p, a: azioni(P, S, calcola(P, S), p, { lotta: true }) }; };
const sez = (a, k) => a.sezioni.find(s => s.k === k), riga = (a, nome) => a.sezioni.flatMap(s => [...s.voci, ...s.gruppi.flatMap(g => g.voci)]).find(v => v.nome === nome), nomi = l => l.map(v => v.nome);

/* ---------- una cosa detta in breve ---------- */
test("di un testo lungo si tiene la prima frase, senza le parentesi e senza il punto, come se continuasse il nome", () => {
  assert.equal(breve("Ti teletrasporti fino a 9 m in un punto che vedi. Non serve altro."), "ti teletrasporti fino a 9 m in un punto che vedi");
  assert.equal(breve("Un compagno (non tu) entro 1,5 m ha vantaggio."), "un compagno entro 1,5 m ha vantaggio");
  assert.equal(breve("CA +2 finché tieni lo scudo."), "CA +2 finché tieni lo scudo"); assert.equal(breve("PF temporanei: 5."), "PF temporanei: 5"); assert.equal(breve("TS Saggezza o fugge"), "TS Saggezza o fugge");
  assert.equal(breve(""), ""); assert.equal(breve(null), "");
});

test("gli usi si contano accanto, quindi nella riga non si ripetono: si legge subito che cosa succede", () => {
  assert.equal(breve("3 volte per riposo lungo. Per 1 minuto hai vantaggio alle prove di Forza."), "per 1 minuto hai vantaggio alle prove di Forza");
  assert.equal(breve("Una volta per riposo breve o lungo: se un tuo attacco manca, colpisce."), "se un tuo attacco manca, colpisce");
  assert.equal(breve("Ripeti un tiro salvezza fallito, 1 volta per riposo lungo."), "ripeti un tiro salvezza fallito"); assert.equal(breve("1d10 + livello PF, una volta per riposo."), "1d10 + livello PF");
});
test("nemmeno quanto costa: lo dicono la sezione e il prezzo in testa", () => {
  assert.equal(breve("1 ki, azione bonus subito dopo l'azione di attacco: due colpi senz'armi", "1 ki"), "subito dopo l'azione di attacco: due colpi senz'armi");
  assert.equal(breve("Quando colpisci in mischia, anche senz'armi, 1 ki: tiro salvezza su Costituzione", "1 ki"), "quando colpisci in mischia, anche senz'armi: tiro salvezza su Costituzione");
  assert.equal(breve("2 punti stregoneria, azione: lanci Oscurità senza slot", "2 punti stregoneria"), "lanci Oscurità senza slot"); assert.equal(breve("Reazione quando cadi: riduci i danni."), "quando cadi: riduci i danni");
  assert.equal(breve("Azione del difensore: 2d8+3 PF"), "azione del difensore: 2d8+3 PF", "qui l'azione è di un altro"); assert.equal(breve("E la pietra si distrugge."), "la pietra si distrugge");
});

/* ---------- una riga corta ---------- */
test("un potere che ha bisogno di un paragrafo ha anche una riga nostra, con i numeri presi dal testo di adesso", () => {
  const a = di(rex);
  assert.equal(riga(a, "Abiura nemico").breve, "18 m, TS Saggezza CD 14 o spaventata e ferma");
  assert.equal(riga(a, "Percezione del divino").breve, "celestiali, immondi e non morti entro 18 m");
  assert.equal(riga(a, "Voto di inimicizia").breve, "bonus, vantaggio contro una creatura entro 3 m");
  assert.equal(riga(a, "Imbrigliare il potere divino").breve, "ti ridà uno slot, fino al 2° livello");
  assert.match(riga(a, "Imposizione delle mani").breve, /cura i PF che spendi/);
  assert.equal(inUnaRiga("Attacco furtivo", "Una volta per turno, +7d6 danni a una creatura"), "+7d6 danni, con vantaggio o un compagno accanto a lui");
  assert.equal(inUnaRiga("Deviare proiettili", "riduci i danni di 1d10 + 7. Se arrivano a 0"), "togli 1d10 + 7 ai danni di un proiettile");
  assert.equal(inUnaRiga("Una cosa scritta a mano", "Fa qualcosa."), "");
});
test("se il testo non ha più il numero che la riga cerca, si torna alla sua prima frase", () => assert.equal(inUnaRiga("Abiura nemico", "Lo spaventi e basta."), ""));

/* ---------- le sezioni ---------- */
test("le sezioni stanno sempre nello stesso ordine, e quelle senza niente non ci sono", () => {
  assert.deepEqual(di(rombosogliola).sezioni.map(s => [s.k, s.titolo]), [["attacchi", "Attacchi"], ["bonus", "Azione bonus"], ["azione", "Azione"], ["reazione", "Reazione"], ["quando", "Quando vuoi"]]);
  assert.deepEqual(di(rex).sezioni.map(s => s.k), ["prima", "attacchi", "colpisci", "bonus", "azione", "reazione"]);
});
test("una cosa con i suoi usi: che cosa fa in una riga, la sua figura, quanti ne restano e la pagina che apre", () => {
  const r = riga(di(rombosogliola), "Recuperare energie");
  assert.deepEqual([r.breve, r.figura, r.apri, r.spenta], ["ti ridà 1d10 + 6 PF", "battito", "ris:re", ""]); assert.deepEqual(r.uso, { k: "re", max: 1, restano: 1, numeri: false });
  const finita = riga(di(rombosogliola, { re: 1 }), "Recuperare energie"); assert.equal(finita.spenta, "usi finiti"); assert.equal(finita.uso.restano, 0);
});
test("l'Azione impetuosa sta tra le cose di quando vuoi; l'Ispirazione no, quella è sulla Scheda", () => {
  const a = di(rombosogliola, { insp: 1 }), q = sez(a, "quando");
  assert.deepEqual(nomi(q.voci), ["Azione impetuosa"]); assert.deepEqual([q.voci[0].apri, q.voci[0].uso.k, q.voci[0].figura], ["ris:ai", "ai", "fulmine"]);
  assert.equal(riga(di(rombosogliola, { ai: 1 }), "Azione impetuosa").spenta, "usi finiti");
});
test("gli incantesimi di un oggetto si leggono uno per uno, con quanto colpiscono e quanti usi hanno", () => {
  const a = di(rombosogliola), v = sez(a, "azione").voci;
  assert.deepEqual(nomi(v), ["Stretta folgorante", "Dardo caotico", "Fulmine"]);
  assert.equal(v[1].breve, "36 m, +5 per colpire, 2d8+1d6 da fulmine"); assert.deepEqual([v[1].uso.max, v[1].uso.restano], [3, 3]); assert.match(v[1].apri, /^oin:\d+\.1$/);
  assert.match(v[2].breve, /TS Destrezza con CD 13, 8d6 da fulmine$/); assert.equal(v[0].uso, null);
});
test("se un oggetto ne dà tanti stanno in un gruppo con il suo nome, da aprire", () => {
  const a = di(rombosogliola, { inv: ["Bastone del potere"], attuned: ["Bastone del potere"] }), g = sez(a, "azione").gruppi[0];
  assert.equal(g.titolo, "Bastone del potere"); assert.equal(g.voci.length, 9); assert.equal(sez(a, "azione").voci.some(v => v.nome === "Muro di forza"), false);
  const palla = g.voci.find(v => v.nome === "Palla di fuoco"); assert.match(palla.breve, /^5 cariche, /); assert.deepEqual(palla.uso, { k: "og_bastone-del-potere", max: 20, restano: 20, numeri: true });
});
test("chi lancia incantesimi li trova in una riga sola, che porta alla loro pagina; quelli bonus stanno al loro posto", () => {
  const a = di(rex), az = sez(a, "azione"), g = az.gruppi.find(x => x.id === "magie");
  assert.deepEqual([g.titolo, g.vai], ["Incantesimi", "magia"]); assert.deepEqual(g.nomi, ["Benedizione", "Cura ferite", "Protezione dal bene e dal male", "Anatema", "Blocca persone"], "dal livello più basso");
  assert.deepEqual(nomi(g.voci), g.nomi, "durante uno scontro si aprono lì"); assert.deepEqual([g.voci[0].liv, g.voci[4].liv, g.voci[4].conc], [1, 2, true]);
  assert.deepEqual(nomi(sez(a, "prima").voci), ["Marchio del cacciatore", "Voto di inimicizia", "Arma magica"]);
  assert.deepEqual(nomi(sez(a, "bonus").voci).sort(), ["Imbrigliare il potere divino", "Passo velato", "Scudo della fede"]);
});
test("un incantesimo dice da quanto lontano e che cosa fa con i numeri; se numeri non ne ha, che cosa succede", () => {
  const a = di(rex), m = riga(a, "Marchio del cacciatore"), p = riga(a, "Passo velato");
  assert.deepEqual([m.breve, m.liv, m.conc, m.uso, m.figura], ["bonus, 27 m, +1d6 danni", 1, true, null, "bersaglio"]);
  assert.match(p.breve, /9 m/); assert.doesNotMatch(p.breve, /^9 m$/); assert.equal(p.liv, 2);
  assert.equal(riga(di(rex, { slot1: 4, slot2: 2 }), "Marchio del cacciatore").spenta, "slot finiti");
});
test("prima di attaccare si legge anche se costa l'azione bonus, perché lì il titolo non lo dice", () => {
  assert.match(riga(di(rex), "Voto di inimicizia").breve, /^bonus, /); assert.doesNotMatch(riga(di(rex), "Scudo della fede").breve, /bonus/);
});
test("una riserva a punti si conta con i numeri", () => assert.deepEqual(riga(di(rex), "Imposizione delle mani").uso, { k: "mani", max: 30, restano: 30, numeri: true }));
test("ciò che spende uno slot qualunque lo dice", () => { const r = riga(di(rex), "Punizione divina"); assert.equal(r.breve, "danni radianti in più, in mischia"); assert.equal(r.liv, 0); assert.equal(r.slot, true); assert.equal(r.uso, null); });

test("le azioni che può fare chiunque stanno insieme in fondo, con la loro spiegazione", () => {
  const g = sez(di(rombosogliola), "azione").gruppi.at(-1);
  assert.equal(g.titolo, "Le azioni di tutti"); assert.deepEqual(nomi(g.voci), ["Scatto", "Disimpegno", "Schivata", "Aiutare", "Nascondersi", "Prepararsi"]);
  for (const v of g.voci) { assert.ok(v.testo.length > 20, v.nome); assert.equal(v.apri, "", v.nome); }
});
test("l'attacco di opportunità è tra le reazioni di tutti; una pozione che si ha in tasca si usa da qui", () => {
  const r = sez(di(rombosogliola), "reazione").voci[0]; assert.deepEqual([r.nome, r.breve, r.figura, r.comune], ["Attacco di opportunità", "quando un nemico esce dalla tua portata", "spade", true]);
  const u = riga(di(rombosogliola, { inv: ["Pozione di guarigione ×2"] }), "Usare un oggetto"); assert.deepEqual([u.breve, u.vai, u.figura], ["Pozione di guarigione", "zaino", "ampolla"]);
});

test("gli slot in una riga, per chi li ha", () => {
  assert.deepEqual(di(rex, { slot1: 1 }).slot, [{ k: "slot1", liv: 1, max: 4, restano: 3 }, { k: "slot2", liv: 2, max: 2, restano: 2 }]); assert.deepEqual(di(rombosogliola).slot, []);
});

/* ---------- gli attacchi ---------- */
test("un trucchetto che attacca sta con le armi, con i numeri in colonna; negli incantesimi non si ripete", () => {
  const a = di(petrus), [v] = sez(a, "attacchi").voci;
  assert.deepEqual([v.nome, v.num, v.breve, v.figura], ["Produrre fiamma", { colpire: "+5", danni: "2d8" }, "da fuoco, 9 m", "fiamma"]); assert.match(v.apri, /^inc:/);
  assert.equal(sez(a, "azione").gruppi.find(g => g.id === "magie").nomi.includes("Produrre fiamma"), false);
});
test("contro un tiro salvezza si legge la CD, e quanti raggi partono", () => {
  const con = (classe, n) => sez(di(crea(classe, undefined, 5), { [`trucchetti_${classe}`]: [n] }), "attacchi").voci.find(v => v.nome === n);
  const f = con("chierico", "Fiamma sacra"); assert.deepEqual([f.num, f.breve], [{ colpire: "CD 13", danni: "2d8" }, "TS Destrezza, radianti, 18 m"]);
  assert.equal(con("warlock", "Deflagrazione occulta").breve, "da forza, 36 m, 2 raggi");
});
test("afferrare o spingere prende il posto di un attacco: sta lì, dopo le armi", () => {
  const v = sez(di(rombosogliola), "attacchi").voci.at(-1); assert.deepEqual([v.nome, v.breve, v.comune, v.num], ["Afferrare o spingere", "al posto di un attacco", true, null]); assert.match(v.testo, /Atletica/);
});

/* ---------- durante un turno ---------- */
test("durante uno scontro c'è anche l'Ispirazione, tra le cose di quando vuoi", () => {
  const { a } = inTurno(rombosogliola, { insp: 1 }), q = sez(a, "quando").voci; assert.deepEqual(nomi(q), ["Azione impetuosa", "Ispirazione"]);
  assert.deepEqual([q[1].figura, q[1].breve], ["stella", "vantaggio a un tiro, se lo dici prima"]); assert.equal(sez(inTurno(rombosogliola).a, "quando").voci.length, 1);
});
test("aspettando il proprio turno, l'Azione impetuosa sta tra le cose di dopo: adesso non si può fare", () => {
  const { sezioni } = inTurno(rombosogliola, { insp: 1 }).a, a = aspettando(sezioni), nomiDi = k => { const s = a.find(x => x.k === k); return s ? nomi(s.voci) : null; };
  assert.deepEqual(nomi(sezioni.find(s => s.k === "quando").voci), ["Azione impetuosa", "Ispirazione"]);
  assert.deepEqual(nomiDi("quando"), ["Ispirazione"]); assert.equal(nomiDi("azione")[0], "Azione impetuosa");
  /* se era l'unica, la parte «Quando vuoi» non c'è più */
  assert.equal(aspettando(sezioni.map(s => s.k === "quando" ? { ...s, voci: s.voci.slice(0, 1) } : s)).some(s => s.k === "quando"), false);
  /* chi non ce l'ha resta com'è */
  const suoi = inTurno(petrus).a.sezioni; assert.deepEqual(aspettando(suoi), suoi);
});

test("ciò che torna al prossimo turno si distingue da ciò che è finito", () => {
  const speso = { chiave: "k", azioni: 0, restano: 0, extra: 0, bonus: true }, { a } = inTurno(rex, { az: speso, slot2: 2 });
  assert.deepEqual([riga(a, "Marchio del cacciatore").spenta, riga(a, "Marchio del cacciatore").poi], ["azione bonus già usata", true]);
  assert.deepEqual([riga(a, "Blocca persone").spenta, riga(a, "Blocca persone").poi], ["slot finiti", false]);
  assert.deepEqual([riga(a, "Percezione del divino").spenta, riga(a, "Percezione del divino").poi], ["", false]);
});
test("accanto al titolo si dice perché una parte della pagina non serve più in questo turno", () => {
  const q = (az, x) => { const { p } = inTurno(rex, az ? { az: { chiave: "k", azioni: 0, restano: 0, extra: 0, bonus: false, ...az } } : {}, x); return k => nota(k, p); };
  for (const k of ["prima", "attacchi", "colpisci", "bonus", "azione", "reazione", "quando"]) assert.equal(q()(k), "", k);
  assert.equal(q({ bonus: true })("bonus"), "già usata"); assert.equal(q({ bonus: true })("prima"), "azione bonus già usata");
  assert.equal(q({ azioni: 1, restano: 1 })("azione"), "stai attaccando"); assert.equal(q({ azioni: 1, restano: 1 })("prima"), "");
  assert.equal(q({ azioni: 1 })("azione"), "già usata"); assert.equal(q({ azioni: 1 })("prima"), "vale dal prossimo turno"); assert.equal(q(null, { reazione: false })("reazione"), "già usata");
});

/* ---------- tutte le classi ---------- */
const crea = (classe, sottoclasse, L) => { const P = { id: "x", name: "Ada", classe, sottoclasse, stemma: "P", tags: [], kv: [], skills: [], def: { level: L, maxhp: 30, hp: 30, ca: 13, speed: "9 m",
  scores: { for: 16, des: 14, cos: 14, int: 12, sag: 15, car: 17 }, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], sottoclassi: { [classe]: sottoclasse } } };
  return componi(P, CLASSI, () => ({ tasha: true })); };
test("nessuna riga è più lunga di due righe del telefono, e nessuna delle nostre è rimasta senza il suo potere", () => {
  const visti = new Set(), lunghe = new Set();
  for (const [id, c] of Object.entries(CLASSI)) for (const sotto of [undefined, ...Object.keys(c.sottoclassi || {})]) for (const L of [5, 11, 20])
    for (const v of di(crea(id, sotto, L)).sezioni.flatMap(s => s.voci)) { visti.add(v.nome); if (v.breve.length > 72) lunghe.add(`${v.nome}: ${v.breve}`); }
  for (const P of Object.values(PERSONAGGI)) for (const v of di(P).sezioni.flatMap(s => s.voci)) { visti.add(v.nome); if (v.breve.length > 72) lunghe.add(`${v.nome}: ${v.breve}`); }
  assert.deepEqual([...lunghe], []); assert.deepEqual(Object.keys(IN_BREVE).filter(n => !visti.has(n)), []);
});
test("per ogni classe e sottoclasse ogni riga ha un nome, una frase breve, una figura che esiste e niente si ripete", () => {
  for (const [id, c] of Object.entries(CLASSI)) for (const sotto of [undefined, ...Object.keys(c.sottoclassi || {})]) for (const L of [1, 5, 11, 20]) {
    const a = di(crea(id, sotto, L)), chi = `${id} ${sotto || ""} ${L}`;
    for (const s of a.sezioni) {
      assert.ok(s.voci.length || s.gruppi.length, `${chi}: ${s.titolo} è vuota`);
      for (const v of [...s.voci, ...s.gruppi.flatMap(g => g.voci)]) {
        const qui = `${chi}: ${v.nome}`;
        assert.ok(FIGURE[v.figura], `${qui} non ha una figura (${v.figura})`); assert.ok(v.breve, `${qui} non dice che cosa fa`); assert.doesNotMatch(v.breve, /[.;:,]$|\(|\)|\bundefined\b|\bnull\b/, qui);
        assert.ok(v.comune || v.apri || v.vai, `${qui} non si apre`);
        assert.doesNotMatch(v.breve, /(\d+ (?:ki|punt[oi] stregoneria)).*\1|^(azione|reazione|azione bonus)[,:]|volt[ae] per riposo|per riposo (breve|lungo)$/, qui);
      }
      const n = nomi(s.voci); assert.equal(new Set(n).size, n.length, `${chi}: ${n}`);
    }
  }
});

test("nello scontro il costo si legge per intero, sulla pagina Azioni resta com'era", () => {
  assert.match(riga(di(rex), "Voto di inimicizia").breve, /^bonus, /);
  assert.match(riga(inTurno(rex).a, "Voto di inimicizia").breve, /^azione bonus, /);
});
