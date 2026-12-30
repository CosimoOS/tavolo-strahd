/* I cammini del barbaro oltre al Berserker: Combattente Totemico (Manuale del Giocatore), Bestia e Magia Selvaggia (Calderone di Tasha),
   Guardiano Ancestrale, Araldo della Tempesta e Zelota (Guida di Xanathar).
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, scelta, cdDi, perRiposo, almeno1 } from "../comune.js";

/* ---------- Combattente Totemico: un animale per ognuno dei tre livelli in cui si sceglie ---------- */
const ANIMALI = { aquila: "Aquila", lupo: "Lupo", orso: "Orso" };
const TOTEM = {
  aquila: "Mentre sei in ira e senza armatura pesante: con l'azione bonus puoi scattare, e gli attacchi di opportunità contro di te hanno svantaggio.",
  lupo: "Mentre sei in ira, i tuoi compagni hanno vantaggio agli attacchi in mischia contro i nemici entro 1,5 m da te.",
  orso: "Mentre sei in ira resisti a tutti i danni, tranne quelli psichici.",
};
const ASPETTO = {
  aquila: "Vedi bene fino a 1,5 km, nei dettagli come se fosse a 30 m; la luce fioca non ti dà svantaggio alle prove di Percezione.",
  lupo: "Segui le tracce anche andando a passo veloce, e ti muovi in silenzio anche a passo normale.",
  orso: "Porti il doppio del peso, e hai vantaggio alle prove di Forza per spingere, tirare, sollevare o rompere.",
};
const SINTONIA = {
  aquila: "Mentre sei in ira voli alla tua velocità, a balzi: se finisci il turno in aria senza un appoggio, cadi.",
  lupo: "Mentre sei in ira, quando colpisci in mischia una creatura Grande o più piccola, con l'azione bonus la butti a terra.",
  orso: "Mentre sei in ira, i nemici entro 1,5 m da te hanno svantaggio ad attaccare chiunque altro. Non vale per chi non ti vede e non ti sente, o non può essere spaventato.",
};
const animale = (S, id, cosa) => { const a = scelta(S, id); return a && cosa[a] ? `${ANIMALI[a]}. ${cosa[a]}` : "L'animale è ancora da scegliere."; };
const domanda = (id, titolo, cosa) => ({ id, titolo, opzioni: Object.keys(cosa).map(k => ({ id: k, nome: ANIMALI[k], testo: cosa[k] })) });

const totem = { fonte: "Manuale del Giocatore", ...compatta({
  nome: "Cammino del Combattente Totemico", testo: "Uno spirito animale ti guida: l'orso che non cade, l'aquila che non si ferma, il lupo che caccia con il branco.",
  per: {
    3: [["Cercatore di spiriti", "Lanci Sensi animali e Parlare con gli animali, ma soltanto come rituali."],
      ["Spirito totemico", "Scegli un animale: mentre sei in ira ti dà il suo potere.", (L, X, S) => animale(S, "totem", TOTEM)]],
    6: [["Aspetto della bestia", "Scegli un animale, lo stesso o un altro: ti dà una sua dote, sempre.", (L, X, S) => animale(S, "aspetto-bestia", ASPETTO)]],
    10: [["Viandante degli spiriti", "Lanci Comunione con la natura, ma soltanto come rituale: ti risponde lo spirito di uno dei tuoi animali."]],
    14: [["Sintonia totemica", "Scegli un animale, lo stesso o un altro: mentre sei in ira ti dà un potere più grande.", (L, X, S) => animale(S, "sintonia-totem", SINTONIA)]],
  },
  scelte: l => ({ 3: [domanda("totem", "Spirito totemico: quale animale?", TOTEM)], 6: [domanda("aspetto-bestia", "Aspetto della bestia: quale animale?", ASPETTO)],
    14: [domanda("sintonia-totem", "Sintonia totemica: quale animale?", SINTONIA)] })[l] || [],
}) };

/* ---------- Bestia ---------- */
const naturale = (id, n, dado, t, note, l) => ({ id, n, t, note: `in ira; ${note}${l >= 6 ? "; conta come arma magica" : ""}`, ab: "for", dice: [1, dado], magic: 0 });
const bestia = { fonte: "Calderone di Tasha", ...compatta({
  nome: "Cammino della Bestia", testo: "L'ira ti trasforma il corpo: zanne, artigli o una coda, e un istinto che contagia chi ti sta vicino.",
  per: {
    3: [["Forma della bestia", "Ogni volta che entri in ira scegli un'arma naturale: morso, artigli o coda.",
        "Quando entri in ira scegli un'arma naturale, che resta finché l'ira non finisce: il morso, che quando ferisce ti cura se sei sotto metà PF; gli artigli, che danno un attacco in più; o la coda, che arriva a 3 m e para. Sono già tra i tuoi attacchi."],
      ["Coda sferzante", "Reazione: con la coda pari il colpo di chi ti sta entro 3 m.",
        "Reazione, in ira con la coda, quando una creatura che vedi entro 3 m ti colpisce: +1d8 alla CA contro quell'attacco, che può diventare un colpo a vuoto."]],
    6: [["Anima bestiale", "Le tue armi naturali contano come magiche; e a ogni riposo scegli se nuotare, arrampicarti o saltare come una bestia.",
      "Le armi naturali contano come magiche. Alla fine di un riposo, breve o lungo, scegli che cosa sai fare fino al prossimo: nuotare alla tua velocità e respirare sott'acqua; arrampicarti alla tua velocità anche sui soffitti, senza prove; oppure, una volta per turno, allungare un salto di 30 cm per ogni punto di una prova di Atletica."]],
    10: [["Furia contagiosa", "Quando colpisci in ira con un'arma naturale, puoi far impazzire il bersaglio o ferirgli la mente.",
      (L, X) => `Quando colpisci in ira con un'arma naturale: tiro salvezza su Saggezza CD ${cdDi(X, "cos")}. Se fallisce, a tua scelta: usa la sua reazione per attaccare in mischia un'altra creatura che indichi, oppure subisce 2d12 danni psichici. ${perRiposo(X.P)}`]],
    14: [["Chiamata alla caccia", "Quando entri in ira trascini con te i compagni: PF temporanei per te, danni in più per loro.",
      (L, X) => `Quando entri in ira: scegli fino a ${almeno1(X.M.cos)} creature consenzienti entro 9 m. Ricevi 5 PF temporanei per ognuna; finché l'ira dura ognuna di loro, una volta per suo turno, aggiunge 1d6 ai danni di un colpo a segno. ${perRiposo(X.P)}`]],
  },
  armi: l => l >= 3 ? [naturale("bestia-morso", "Morso", 8, "Perforanti", "una volta per turno, se hai meno di metà PF, recuperi quanto il bonus di competenza", l),
    naturale("bestia-artigli", "Artigli", 6, "Taglienti", "a mani libere; un attacco in più quando usi l'azione di attacco", l), naturale("bestia-coda", "Coda", 8, "Perforanti", "portata 3 m", l)] : [],
  risorse: (L, X) => [...(L >= 10 ? [{ k: "furiaContagiosa", nome: "Furia contagiosa", testo: "Quando colpisci con un'arma naturale · riposo lungo", max: X.P, riposo: "lungo" }] : []),
    ...(L >= 14 ? [{ k: "chiamataCaccia", nome: "Chiamata alla caccia", testo: "Quando entri in ira · riposo lungo", max: X.P, riposo: "lungo" }] : [])],
}) };

/* ---------- Magia Selvaggia ---------- */
const IMPETO = [
  "ogni creatura a tua scelta entro 9 m, tiro salvezza su Costituzione o 1d12 danni necrotici, e tu 1d12 PF temporanei",
  "ti teletrasporti fino a 9 m, e puoi rifarlo a ogni turno con l'azione bonus",
  "uno spirito compare accanto a una creatura entro 9 m e a fine turno scoppia: chi è entro 1,5 m, tiro salvezza su Destrezza o 1d6 danni da forza; puoi rifarlo a ogni turno con l'azione bonus",
  "un'arma che impugni fa danni da forza, diventa leggera e si lancia (6/18 m), e a fine turno ti torna in mano",
  "chi ti colpisce subisce 1d6 danni da forza",
  "+1 alla CA per te e per gli alleati entro 3 m",
  "il terreno entro 4,5 m da te è difficile per i tuoi nemici",
  "un raggio dal petto contro una creatura entro 9 m, tiro salvezza su Costituzione o 1d6 danni radianti e accecata fino al tuo prossimo turno; puoi rifarlo a ogni turno con l'azione bonus",
];
const selvaggia = { fonte: "Calderone di Tasha", ...compatta({
  nome: "Cammino della Magia Selvaggia", testo: "L'ira fa traboccare una magia che non controlli: ogni volta succede qualcosa di diverso.",
  per: {
    3: [["Consapevolezza magica", "Azione: senti dove sono incantesimi e oggetti magici entro 18 m.",
        (L, X) => `Azione: fino alla fine del tuo prossimo turno sai dove si trovano incantesimi e oggetti magici entro 18 m, se non sono dietro una copertura totale, e di che scuola sono gli incantesimi. ${perRiposo(X.P)}`],
      ["Impeto selvaggio", "Ogni volta che entri in ira tiri un d8 e succede qualcosa di magico: un'esplosione, un teletrasporto, uno scudo di luci…",
        (L, X) => `Quando entri in ira tiri 1d8 (CD ${cdDi(X, "cos")}), e l'effetto dura quanto l'ira. ${IMPETO.map((t, i) => `${i + 1}: ${t}`).join(". ")}.`]],
    6: [["Magia corroborante", "Azione: tocchi una creatura e la rafforzi, o le restituisci uno slot.",
      (L, X) => `Azione: tocchi una creatura, anche te. O per 10 minuti aggiunge 1d3 a ogni tiro per colpire e a ogni prova; oppure tiri 1d3 e recupera uno slot già speso di quel livello o meno (ognuno una volta sola per riposo lungo). ${perRiposo(X.P)}`]],
    10: [["Reazione instabile", "Reazione, in ira, dopo che hai subito danni o fallito un tiro salvezza: tiri di nuovo l'Impeto selvaggio, e il nuovo effetto prende il posto di quello in corso."]],
    14: [["Impeto controllato", "Per l'Impeto selvaggio tiri due dadi e scegli tu quale effetto usare; se escono uguali, scegli liberamente dalla tabella."]],
  },
  risorse: (L, X) => [{ k: "consapevolezzaMagica", nome: "Consapevolezza magica", testo: "Azione: senti la magia entro 18 m · riposo lungo", max: X.P, riposo: "lungo" },
    ...(L >= 6 ? [{ k: "magiaCorroborante", nome: "Magia corroborante", testo: "Azione: 1d3 ai tiri di una creatura, o uno slot · riposo lungo", max: X.P, riposo: "lungo" }] : [])],
}) };

/* ---------- Guida di Xanathar ---------- */
const XANATHAR = "Guida di Xanathar";
const guardiano = { fonte: XANATHAR, ...compatta({
  nome: "Cammino del Guardiano Ancestrale", testo: "Gli spiriti degli antenati combattono al tuo fianco e proteggono i compagni. In inglese: Ancestral Guardian.",
  per: {
    3: [["Protettori ancestrali", "Mentre sei in ira, la prima creatura che colpisci nel tuo turno è circondata dagli spiriti: fatica a colpire i tuoi compagni, e fa loro metà danni.",
      "Quando colpisci in ira la prima creatura del tuo turno: fino all'inizio del tuo prossimo turno ha svantaggio ad attaccare chiunque non sia tu, e se colpisce un altro quello resiste ai danni. Finisce prima se finisce l'ira."]],
    6: [["Scudo degli spiriti", "Reazione, mentre sei in ira: riduci i danni a una creatura entro 9 m. Di 2d6, che diventano 3d6 al 10° livello e 4d6 al 14°.",
      L => `Reazione, in ira, quando un'altra creatura che vedi entro 9 m subisce danni: li riduci di ${L >= 14 ? 4 : L >= 10 ? 3 : 2}d6.${L >= 14 ? " Chi ha attaccato subisce altrettanti danni da forza." : ""}`]],
    10: [["Consultare gli spiriti", "Lanci Presagio o Chiaroveggenza senza slot né componenti materiali, chiedendo agli antenati: la caratteristica è la Saggezza, e con Chiaroveggenza a guardare è uno spirito invisibile. Una volta per riposo breve."]],
    14: [["Antenati vendicativi", "Quando lo Scudo degli spiriti riduce i danni di un attacco, chi ha attaccato subisce altrettanti danni da forza.", null]],
  },
  risorse: L => L >= 10 ? [{ k: "consultareSpiriti", nome: "Consultare gli spiriti", testo: "Presagio o Chiaroveggenza senza slot · riposo breve", max: 1, riposo: "breve" }] : [],
}) };

/* L'Araldo della Tempesta: l'ambiente si sceglie al 3° livello e si può cambiare ogni volta che si sale (da «Rivedi le scelte») */
const cresce = l => l >= 20 ? 6 : l >= 15 ? 5 : l >= 10 ? 4 : l >= 5 ? 3 : 2, fulmini = l => l >= 20 ? 4 : l >= 15 ? 3 : l >= 10 ? 2 : 1;
const AMBIENTI = {
  deserto: { nome: "Deserto", res: "Fuoco", breve: "Il calore ferisce tutti quelli che ti stanno vicino.", aura: l => `ogni altra creatura nell'aura subisce ${cresce(l)} danni da fuoco`,
    anima: "Resisti ai danni da fuoco e il caldo estremo non ti dà fastidio. Con l'azione dai fuoco a un oggetto che tocchi, se nessuno lo porta addosso.",
    furia: (L, X) => `Reazione, quando una creatura nell'aura ti colpisce: tiro salvezza su Destrezza CD ${cdDi(X, "cos")}, o subisce ${Math.floor(L / 2)} danni da fuoco.` },
  mare: { nome: "Mare", res: "Fulmine", breve: "Un fulmine colpisce una creatura a tua scelta.", aura: (l, X) => `un'altra creatura che vedi nell'aura fa un tiro salvezza su Destrezza${X ? ` CD ${cdDi(X, "cos")}` : ""}, o subisce ${fulmini(l)}d6 danni da fulmine; la metà se riesce`,
    anima: "Resisti ai danni da fulmine, respiri sott'acqua e nuoti a 9 m.",
    furia: (L, X) => `Reazione, quando colpisci una creatura nell'aura: tiro salvezza su Forza CD ${cdDi(X, "cos")}, o cade prona come travolta da un'onda.` },
  tundra: { nome: "Tundra", res: "Freddo", breve: "Il gelo protegge i tuoi compagni.", aura: l => `ogni creatura a tua scelta nell'aura riceve ${cresce(l)} PF temporanei`,
    anima: "Resisti ai danni da freddo e il gelo estremo non ti dà fastidio. Con l'azione ghiacci un cubo d'acqua di 1,5 m che tocchi: si scioglie dopo 1 minuto, e non funziona se c'è dentro qualcuno.",
    furia: (L, X) => `Quando l'aura si attiva: una creatura che vedi nell'aura fa un tiro salvezza su Forza CD ${cdDi(X, "cos")}, o la sua velocità scende a 0 fino all'inizio del tuo prossimo turno.` },
};
const ambienteDi = S => AMBIENTI[scelta(S || {}, "ambiente-tempesta")] || null, DA_SCEGLIERE = "L'ambiente è ancora da scegliere.";
const tempesta = { fonte: XANATHAR, resiste: (l, S) => l >= 6 && ambienteDi(S) ? [ambienteDi(S).res] : [], ...compatta({
  nome: "Cammino dell'Araldo della Tempesta", testo: "La tua ira diventa una tempesta: il deserto che brucia, il mare che fulmina, la tundra che ripara. In inglese: Storm Herald.",
  per: {
    3: [["Aura della tempesta", "Mentre sei in ira un'aura di 3 m ti circonda. Fa effetto quando entri in ira, e poi con l'azione bonus: che cosa fa dipende dall'ambiente che scegli.",
      (L, X, S) => { const a = ambienteDi(S); return `Azione bonus, in ira (e subito, quando ci entri): entro 3 m da te ${a ? a.aura(L, X) : "l'aura fa effetto"}. ${a ? `${a.nome}: salendo di livello puoi cambiare ambiente, da «Rivedi le scelte».` : DA_SCEGLIERE}`; }]],
    6: [["Anima della tempesta", "Il tuo ambiente ti protegge sempre, anche fuori dall'ira: una resistenza ai danni e un piccolo potere.", (L, X, S) => (ambienteDi(S) || { anima: DA_SCEGLIERE }).anima]],
    10: [["Tempesta protettrice", "Finché sono nella tua aura, le creature che scegli hanno la stessa resistenza che ti dà l'Anima della tempesta."]],
    14: [["Tempesta furente", "La tempesta si scaglia contro i nemici nell'aura, in un modo diverso per ogni ambiente.", (L, X, S) => ambienteDi(S) ? ambienteDi(S).furia(L, X) : DA_SCEGLIERE]],
  },
  scelte: l => l === 3 ? [{ id: "ambiente-tempesta", titolo: "Aura della tempesta: quale ambiente?", opzioni: Object.entries(AMBIENTI).map(([id, a]) => ({ id, nome: a.nome, testo: `${a.breve} Mentre la usi, ${a.aura(3)}.` })) }] : [],
}) };

const furore = S => scelta(S || {}, "furia-divina") === "necrotici" ? "necrotici" : "radianti";
const zelota = { fonte: XANATHAR, ...compatta({
  nome: "Cammino dello Zelota", testo: "Un dio ti ha scelto per combattere, e non ha intenzione di lasciarti morire. In inglese: Zealot.",
  per: {
    3: [["Furia divina", "Mentre sei in ira, il primo colpo a segno di ogni tuo turno fa più danni: 1d6 più metà del livello da barbaro.",
        (L, X, S) => `Quando colpisci in ira la prima creatura del tuo turno con un'arma: +1d6+${Math.floor(L / 2)} danni ${furore(S)}.`],
      ["Guerriero degli dèi", "Un incantesimo che ti riporta in vita, ma non ti trasforma in un non morto, non ha bisogno di componenti materiali."]],
    6: [["Fervore fanatico", "Una volta per ogni ira, se fallisci un tiro salvezza lo ritiri e tieni il nuovo risultato."]],
    10: [["Presenza zelante", "Azione bonus: il tuo grido dà vantaggio ai compagni, agli attacchi e ai tiri salvezza. Una volta per riposo lungo.",
      "Azione bonus: fino a dieci altre creature entro 18 m che ti sentono hanno vantaggio ai tiri per colpire e ai tiri salvezza fino all'inizio del tuo prossimo turno. Una volta per riposo lungo."]],
    14: [["Ira oltre la morte", "Mentre sei in ira, a 0 PF non perdi i sensi. I tiri salvezza contro la morte li fai lo stesso, e i danni contano come sempre; ma se dovresti morire, muori solo quando l'ira finisce, e soltanto se in quel momento sei ancora a 0 PF."]],
  },
  scelte: l => l === 3 ? [{ id: "furia-divina", titolo: "Furia divina: che danni fa?", opzioni: [{ id: "radianti", nome: "Radianti", testo: "La luce del tuo dio." }, { id: "necrotici", nome: "Necrotici", testo: "La sua ombra." }] }] : [],
  extraDanni: (l, X, S) => [{ id: "furia-divina", nome: "Furia divina", parti: [{ n: 1, f: 6, mod: Math.floor(l / 2), t: furore(S) }], volte: "turno", nota: "in ira, il primo colpo a segno del turno" }],
  risorse: L => L >= 10 ? [{ k: "presenzaZelante", nome: "Presenza zelante", testo: "Azione bonus: vantaggio ai compagni · riposo lungo", max: 1, riposo: "lungo" }] : [],
}) };

export const BARBARO = { totem, bestia, "magia-selvaggia": selvaggia, guardiano, tempesta, zelota };
