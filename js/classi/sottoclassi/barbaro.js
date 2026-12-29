/* I cammini del barbaro oltre al Berserker: Combattente Totemico (Manuale del Giocatore), Bestia e Magia Selvaggia (Calderone di Tasha).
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

export const BARBARO = { totem, bestia, "magia-selvaggia": selvaggia };
