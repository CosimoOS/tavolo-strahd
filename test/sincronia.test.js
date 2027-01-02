/* Il salvataggio di una scheda quando la usano in due (js/sincronia.js): il telefono di chi gioca e quello del master, sullo stesso archivio
   finto (strumenti/archivio-finto.js), che si comporta come quello vero. I primi due casi sono quelli trovati nella versione 61. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { creaSincronia, cursoreDopo } from "../js/sincronia.js";
import { nellaCampagna } from "../js/archivio.js";
import { pausa, serverFinto } from "../strumenti/archivio-finto.js";

const P = "personaggi/rombosogliola", BASE = { hp: 10, notes: "", inv: [], conds: [], coins: { mo: 0, ma: 0 } };
const copia = x => JSON.parse(JSON.stringify(x));
/* un telefono con una scheda aperta: come js/scheda.js, senza schermo. cassetto: la bozza delle note che resta sul telefono */
async function scheda(tel, { cassetto = {}, p = P, conta, viva } = {}) {
  const c = { tel, S: copia(BASE), cassetto, cambi: 0 };
  c.y = creaSincronia({ arch: tel, p, conta, viva, leggi: d => ({ ...copia(BASE), ...copia(d || {}) }), ora: () => c.S, metti: S => { c.S = S; c.cambi++; },
    bozza: { leggi: () => cassetto.v || null, scrivi: v => { cassetto.v = v ? copia(v) : null; } } });
  c.stop = tel.ascolta(p, d => c.y.arrivato(d), null, { anchePropri: true });
  await pausa();
  /* si tocca la scheda: la scrittura parte solo con salva(), dopo il mezzo secondo */
  c.tocca = f => { f(c.S); c.y.attesa = true; c.y.toccata && c.y.toccata(); };
  c.scrive = t => c.tocca(S => { S.notes = t; });
  c.salva = async () => { const x = c.y.salva().then(() => null, e => e); await pausa(); const e = await x; if (e) throw e; };
  return c;
}
const due = async (doc = { hp: 40, notes: "" }, opz = {}) => {
  const s = serverFinto({ [P]: doc }), io = await scheda(s.telefono("io"), opz), dm = await scheda(s.telefono("dm"));
  return { s, io, dm };
};
/* chi riapre l'app legge dal server */
const riapri = async (s, opz) => (await scheda(s.telefono("dopo"), opz)).S;

/* ---------- la nota e il danno ---------- */
test("scrivo una nota e intanto il master mi toglie 10 PF: restano tutte e due le cose", async () => {
  const { s, io, dm } = await due();
  io.scrive("Cimitero");
  dm.tocca(S => { S.hp = 30; }); await dm.salva();
  await io.salva();
  for (const S of [io.S, dm.S, await riapri(s)]) assert.deepEqual([S.hp, S.notes], [30, "Cimitero"]);
});
test("nell'altro ordine: prima arriva la nota, poi il danno di un master che non l'aveva ancora ricevuta", async () => {
  const { s, io, dm } = await due();
  dm.tel.sordo = true;
  io.scrive("Cimitero"); await io.salva();
  dm.tocca(S => { S.hp = 30; }); await dm.salva();
  assert.deepEqual([s.db[P].hp, s.db[P].notes], [30, "Cimitero"]);
  dm.tel.sordo = false; dm.tel.senti();
  for (const S of [io.S, dm.S, await riapri(s)]) assert.deepEqual([S.hp, S.notes], [30, "Cimitero"]);
});
test("il danno arriva mentre la nota è già in viaggio", async () => {
  const { s, io, dm } = await due();
  io.tel.lento = true; io.scrive("Cimitero"); io.y.salva();
  dm.tocca(S => { S.hp = 30; }); await dm.salva();
  io.tel.parti(); await pausa();
  for (const S of [io.S, dm.S, await riapri(s)]) assert.deepEqual([S.hp, S.notes], [30, "Cimitero"]);
});

/* ---------- solo ciò che è cambiato ---------- */
test("si scrivono solo le voci cambiate; se non è cambiato niente non si scrive niente", async () => {
  const { s, io } = await due({ hp: 40, notes: "", inv: ["Torcia"], coins: { mo: 3, ma: 1 } });
  io.tocca(S => { S.hp = 38; }); await io.salva();
  assert.deepEqual(s.diario.map(x => x.campi), [{ hp: 38 }]);
  io.tocca(() => {}); await io.salva(); assert.equal(s.diario.length, 1);
});
test("gli stessi valori in un altro ordine non sono un cambiamento", async () => {
  const { s, io } = await due({ hp: 40, notes: "", coins: { mo: 3, ma: 1 } });
  io.tocca(S => { S.coins = { ma: 1, mo: 3 }; }); await io.salva(); assert.equal(s.diario.length, 0);
});
test("le monete cambiate sul posto si salvano: appena aperta la scheda, e dopo una notizia dall'archivio", async () => {
  const { s, io, dm } = await due({ hp: 40, notes: "", coins: { mo: 50, ma: 0 } });
  io.tocca(S => { S.coins.mo += 10; }); assert.equal(io.y.daMandare, true); await io.salva(); assert.equal(s.db[P].coins.mo, 60);
  dm.tocca(S => { S.hp = 30; }); await dm.salva();
  io.tocca(S => { S.coins.mo += 5; }); await io.salva();
  for (const S of [io.S, dm.S, await riapri(s)]) assert.deepEqual([S.hp, S.coins.mo], [30, 65]);
});
test("ciò che l'app corregge da sola dentro un elenco arriva nell'archivio con il primo salvataggio", async () => {
  const conta = S => { if (!S.corretta) { S.inv.push("Arco"); S.corretta = true; } return S; };
  const { s, io } = await due({ hp: 40, notes: "", inv: ["Torcia"] }, { conta });
  assert.deepEqual(io.S.inv, ["Torcia", "Arco"]); assert.equal(io.y.daMandare, false, "da sola non basta per scrivere");
  io.tocca(S => { S.hp = 38; }); await io.salva(); assert.deepEqual([s.db[P].inv, s.db[P].corretta], [["Torcia", "Arco"], true]);
});
test("un salvataggio vecchio che finisce dopo la riapertura non tocca la bozza: la nota resta", async () => {
  for (const cade of [false, true]) {
    let viva = true; const s = serverFinto({ [P]: { hp: 40, notes: "Dieci sessioni" } }), tel = s.telefono("io"), cassetto = {}, io = await scheda(tel, { cassetto, viva: () => viva });
    tel.lento = true; io.scrive("Dieci sessioni e una"); const fine = io.y.salva().catch(() => {});
    io.stop(); viva = false; io.S = copia(BASE);   // la scheda si riapre: sullo schermo, per un attimo, c'è quella vuota
    if (cade) tel.guasto = () => true; tel.parti(); await fine; tel.lento = false; tel.guasto = null;
    const poi = await scheda(tel, { cassetto }); await poi.salva();
    assert.deepEqual([poi.S.notes, s.db[P].notes], ["Dieci sessioni e una", "Dieci sessioni e una"], cade ? "il salvataggio vecchio era fallito" : "era riuscito");
  }
});
test("una voce tolta dalla scheda si toglie anche dall'archivio, e un elenco cambiato va intero", async () => {
  const { s, io, dm } = await due({ hp: 40, notes: "", colpito: { n: 3 }, inv: ["Torcia", "Corda"] });
  io.tocca(S => { delete S.colpito; S.inv = ["Corda"]; }); await io.salva();
  assert.equal("colpito" in s.db[P], false); assert.deepEqual(s.db[P].inv, ["Corda"]); assert.equal(s.db[P].hp, 40);
  assert.equal("colpito" in dm.S, false);
});
test("la prima volta la scheda non c'è ancora: nasce intera; se intanto l'ha creata un altro non la si copre", async () => {
  const s = serverFinto({}), io = await scheda(s.telefono("io")), dm = await scheda(s.telefono("dm"));
  dm.tel.sordo = true;
  io.scrive("Cimitero"); await io.salva(); assert.deepEqual(s.db[P], { ...BASE, notes: "Cimitero" });
  dm.tocca(S => { S.hp = 7; }); await dm.salva(); assert.equal(s.db[P].notes, "Cimitero", "il master non aveva ancora visto la scheda nuova");
  dm.tel.sordo = false; dm.tel.senti(); await dm.salva();
  assert.deepEqual([s.db[P].hp, s.db[P].notes], [7, "Cimitero"]);
});
test("le modifiche fatte mentre un salvataggio è in viaggio partono dopo, e non si perdono", async () => {
  const { s, io, dm } = await due();
  io.tel.lento = true;
  io.tocca(S => { S.hp = 39; }); io.y.salva();
  io.tocca(S => { S.conds = ["Prono"]; }); io.scrive("Cim");
  dm.tocca(S => { S.inv = ["Lanterna"]; }); await dm.salva();
  assert.deepEqual([io.S.hp, io.S.conds, io.S.notes, io.S.inv], [39, ["Prono"], "Cim", ["Lanterna"]]);
  io.y.salva(); io.tel.parti(); await pausa(); io.tel.parti(); await pausa();
  assert.deepEqual([s.db[P].hp, s.db[P].conds, s.db[P].notes, s.db[P].inv], [39, ["Prono"], "Cim", ["Lanterna"]]);
});
test("una scrittura che non riesce si ritenta, e nel frattempo la modifica resta sulla scheda", async () => {
  const { s, io, dm } = await due();
  io.tel.guasto = () => true;
  io.tocca(S => { S.hp = 35; }); await assert.rejects(io.salva());
  dm.tocca(S => { S.inv = ["Lanterna"]; }); await dm.salva();
  assert.deepEqual([io.S.hp, io.S.inv], [35, ["Lanterna"]]);
  io.tel.guasto = null; await io.salva(); assert.deepEqual([s.db[P].hp, s.db[P].inv], [35, ["Lanterna"]]);
});
test("senza rete i PF aspettano in coda sul telefono e arrivano al ritorno, senza coprire ciò che è successo intanto", async () => {
  const { s, io, dm } = await due();
  io.tel.inRete = false;
  io.tocca(S => { S.hp = 35; }); io.y.salva(); await pausa();
  io.tocca(S => { S.conds = ["Prono"]; }); io.y.salva(); await pausa();
  dm.tocca(S => { S.inv = ["Lanterna"]; }); await dm.salva();
  assert.equal(s.db[P].hp, 40);
  io.tel.torna(); await pausa();
  assert.deepEqual([s.db[P].hp, s.db[P].conds, s.db[P].inv], [35, ["Prono"], ["Lanterna"]]); assert.deepEqual([io.S.hp, io.S.inv], [35, ["Lanterna"]]);
});
test("ogni campagna ha la sua scheda", async () => {
  const s = serverFinto({ [P]: { hp: 40, notes: "" }, [`campagne/cripte/${P}`]: { hp: 12, notes: "" } });
  const io = await scheda(nellaCampagna(s.telefono("io"), "cripte"));
  io.scrive("Cripta"); await io.salva();
  assert.equal(s.db[P].notes, ""); assert.deepEqual([s.db[`campagne/cripte/${P}`].hp, s.db[`campagne/cripte/${P}`].notes], [12, "Cripta"]);
});

/* ---------- la nota: «Salvato» e le due versioni ---------- */
test("«Salvato» si dice solo quando la scrittura è confermata", async () => {
  const { s, io } = await due();
  assert.equal(io.y.nota.come, "salvata");
  io.tel.lento = true; io.scrive("Cimitero"); assert.equal(io.y.nota.come, "salvo");
  io.y.salva(); await pausa(); assert.equal(io.y.nota.come, "salvo"); assert.equal(s.db[P].notes, "");
  io.tel.parti(); await pausa(); assert.equal(io.y.nota.come, "salvata"); assert.equal(s.db[P].notes, "Cimitero");
});
test("senza rete la nota resta come bozza sul telefono, lo dice, e al ritorno si salva", async () => {
  const { s, io } = await due();
  io.tel.inRete = false; io.scrive("Cimitero"); await io.salva().catch(() => {});
  assert.equal(io.y.nota.come, "errore"); assert.equal(io.cassetto.v.testo, "Cimitero"); assert.equal(s.db[P].notes, "");
  io.tel.torna(); await io.salva();
  assert.equal(io.y.nota.come, "salvata"); assert.equal(s.db[P].notes, "Cimitero"); assert.equal(io.cassetto.v, null);
});
test("si chiude l'app prima che la nota sia salvata: riaprendo la bozza c'è ancora, e parte", async () => {
  const cassetto = {}, { s, io } = await due({ hp: 40, notes: "Uno" }, { cassetto });
  io.tel.inRete = false; io.scrive("Uno e due"); io.stop();
  const ancora = await scheda(s.telefono("io"), { cassetto });
  assert.equal(ancora.S.notes, "Uno e due"); assert.equal(ancora.y.nota.come, "salvo");
  await ancora.salva(); assert.equal(s.db[P].notes, "Uno e due"); assert.equal(cassetto.v, null);
});
test("aprire e chiudere l'app senza toccare niente non lascia bozze: la nota c'è ancora alla terza apertura", async () => {
  const s = serverFinto({ [P]: { hp: 40, notes: "Cimitero" } }), cassetto = {};
  for (const giro of [1, 2, 3]) {
    const io = await scheda(s.telefono("giro" + giro), { cassetto });
    assert.deepEqual([io.S.notes, cassetto.v || null, io.y.daMandare], ["Cimitero", null, false]);
    await io.salva(); io.stop();
  }
  assert.deepEqual([s.db[P].notes, s.diario.length], ["Cimitero", 0]);
});
test("il master cambia la nota mentre l'app è aperta e poi la si chiude: riaprendo resta la sua, non torna quella di prima", async () => {
  const s = serverFinto({ [P]: { hp: 40, notes: "Cimitero" } }), cassetto = {}, io = await scheda(s.telefono("io"), { cassetto }), dm = await scheda(s.telefono("dm"));
  dm.scrive("Cripta"); await dm.salva();
  assert.deepEqual([io.S.notes, cassetto.v || null], ["Cripta", null]); io.stop();
  const poi = await scheda(s.telefono("poi"), { cassetto }); await poi.salva();
  assert.deepEqual([poi.S.notes, s.db[P].notes], ["Cripta", "Cripta"]);
});
test("la stessa nota cambiata in due posti: si vedono tutte e due, e non si scrive niente finché non si sceglie", async () => {
  const { s, io, dm } = await due({ hp: 40, notes: "Uno" });
  io.scrive("Uno, mio"); dm.scrive("Uno, del master"); await dm.salva();
  assert.deepEqual([io.y.nota.come, io.S.notes, io.y.nota.altra], ["due", "Uno, mio", "Uno, del master"]);
  await io.salva(); assert.equal(s.db[P].notes, "Uno, del master");
  io.tocca(S => { S.hp = 39; }); await io.salva(); assert.deepEqual([s.db[P].hp, s.db[P].notes], [39, "Uno, del master"], "il resto della scheda si salva lo stesso");
});
for (const [come, atteso] of [["mia", "Uno, mio"], ["altra", "Uno, del master"], ["tutte", "Uno, mio\n\nUno, del master"]])
  test(`due versioni della nota, si tiene: ${come}`, async () => {
    const { s, io, dm } = await due({ hp: 40, notes: "Uno" });
    io.scrive("Uno, mio"); dm.scrive("Uno, del master"); await dm.salva();
    io.y.scegli(come); await io.salva();
    assert.equal(io.S.notes, atteso); assert.equal(s.db[P].notes, atteso); assert.equal(dm.S.notes, atteso); assert.equal(io.y.nota.come, "salvata"); assert.equal(io.y.nota.altra, null); assert.equal(io.cassetto.v ?? null, null);
  });
test("le due versioni si scoprono anche se la notizia dell'altra non è ancora arrivata: decide il server", async () => {
  const { s, io, dm } = await due({ hp: 40, notes: "Uno" });
  io.tel.sordo = true; dm.scrive("Uno, del master"); await dm.salva();
  io.scrive("Uno, mio"); await io.salva();
  assert.equal(s.db[P].notes, "Uno, del master"); assert.deepEqual([io.y.nota.come, io.y.nota.altra, io.S.notes], ["due", "Uno, del master", "Uno, mio"]);
  io.tel.sordo = false; io.tel.senti(); assert.equal(io.y.nota.come, "due");
});
test("due versioni scoperte riaprendo dopo essere rimasti senza rete", async () => {
  const cassetto = {}, { s, io, dm } = await due({ hp: 40, notes: "Uno" }, { cassetto });
  io.tel.inRete = false; io.scrive("Uno, mio"); io.stop();
  dm.scrive("Uno, del master"); await dm.salva();
  const ancora = await scheda(s.telefono("io"), { cassetto });
  assert.deepEqual([ancora.y.nota.come, ancora.S.notes, ancora.y.nota.altra], ["due", "Uno, mio", "Uno, del master"]);
});
test("chi scrive la stessa identica nota nei due posti non vede nessun avviso", async () => {
  const { io, dm } = await due();
  io.scrive("Cimitero"); dm.scrive("Cimitero"); await dm.salva(); await io.salva();
  assert.deepEqual([io.y.nota.come, io.S.notes], ["salvata", "Cimitero"]);
});
test("si continua a scrivere mentre la nota viaggia: niente falsi avvisi, arriva anche il resto", async () => {
  const { s, io } = await due();
  io.tel.lento = true; io.scrive("Cim"); io.y.salva(); io.scrive("Cimitero");
  io.tel.parti(); await pausa();
  assert.deepEqual([io.S.notes, io.y.nota.come, io.y.nota.altra], ["Cimitero", "salvo", null]); assert.equal(s.db[P].notes, "Cim");
  io.y.salva(); io.tel.parti(); await pausa(); assert.deepEqual([s.db[P].notes, io.y.nota.come], ["Cimitero", "salvata"]);
});
test("una notizia vecchia che arriva dopo la conferma non riporta indietro la nota", async () => {
  const { s, io, dm } = await due();
  io.tel.sordo = true;
  dm.tocca(S => { S.hp = 30; }); await dm.salva();      // questa notizia è ancora in viaggio, con la nota vuota di prima
  io.scrive("Cimitero"); await io.salva(); assert.equal(io.y.nota.come, "salvata");
  io.scrive("Cimitero vecchio");
  io.tel.sordo = false; io.tel.senti();
  assert.deepEqual([io.S.hp, io.S.notes, io.y.nota.altra], [30, "Cimitero vecchio", null]);
  await io.salva(); assert.equal(s.db[P].notes, "Cimitero vecchio");
});
test("due salvataggi di fila e le notizie in ritardo, tutte insieme: la nota resta l'ultima", async () => {
  const { io, dm } = await due();
  io.tel.sordo = true;
  dm.tocca(S => { S.hp = 30; }); await dm.salva();
  io.scrive("Uno"); await io.salva(); io.scrive("Uno e due"); await io.salva(); io.scrive("Uno, due e tre");
  io.tel.sordo = false; io.tel.senti();
  assert.deepEqual([io.S.hp, io.S.notes, io.y.nota.altra], [30, "Uno, due e tre", null]);
});
test("il master cambia la nota e io non ci sto scrivendo: la vedo e basta", async () => {
  const { io, dm } = await due({ hp: 40, notes: "Uno" });
  dm.scrive("Uno e due"); await dm.salva(); assert.deepEqual([io.S.notes, io.y.nota.come], ["Uno e due", "salvata"]);
});
test("una scheda rimessa da una copia vale così com'è: ciò che aspettava di essere salvato non la copre", async () => {
  const { s, io } = await due();
  io.scrive("Cimitero"); io.tocca(S => { S.hp = 12; });
  s.db[P] = { hp: 30, notes: "Vecchia" }; io.y.rimessa({ hp: 30, notes: "Vecchia" });
  assert.deepEqual([io.S.hp, io.S.notes, io.y.nota.come], [30, "Vecchia", "salvata"]);
  await io.salva(); assert.deepEqual(s.db[P], { hp: 30, notes: "Vecchia" }); assert.equal(io.cassetto.v ?? null, null);
});
test("la propria scrittura che torna indietro non ridisegna niente", async () => {
  const { io } = await due(); const n = io.cambi;
  io.tocca(S => { S.hp = 39; }); await io.salva(); io.scrive("Cimitero"); await io.salva(); assert.equal(io.cambi, n);
});
test("i numeri che l'app conta da sola non si scrivono aprendo la scheda: vanno con la prima modifica vera", async () => {
  const conta = S => ({ ...S, ca: 10 + S.inv.length, contata: true }), { s, io, dm } = await due({ hp: 40, notes: "", inv: ["Scudo"], ca: 10 }, { conta });
  assert.equal(io.S.ca, 11); assert.equal(io.y.daMandare, false); await io.salva(); assert.equal(s.diario.length, 0);
  io.tocca(S => { S.hp = 39; }); dm.tocca(S => { S.inv = ["Scudo", "Elmo"]; }); await dm.salva();
  assert.deepEqual([io.S.hp, io.S.ca], [39, 12]); await io.salva();
  assert.deepEqual([s.db[P].hp, s.db[P].ca, s.db[P].contata], [39, 12, true]); assert.equal(io.y.daMandare, false);
});
test("la nota cambia mentre il cursore è nel campo: resta accanto alle stesse parole", () => {
  assert.equal(cursoreDopo("Uno due", "Uno due tre", 7), 7);           // aggiunto dopo
  assert.equal(cursoreDopo("Uno due", "Zero. Uno due", 4), 10);        // aggiunto prima
  assert.equal(cursoreDopo("Uno due", "Ciao", 7), 4);                  // tutto diverso: non oltre la fine
});
