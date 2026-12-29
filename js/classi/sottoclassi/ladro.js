/* Gli archetipi del ladro oltre al Furfante: Assassino e Mistificatore Arcano (Manuale del Giocatore), Fantasma e Lama
   Spirituale (Calderone di Tasha).
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, cdDi, volte, conMod, dadoPsi, energiaPsionica, recuperoPsionico } from "../comune.js";
import { unTerzo, conMagia } from "../terzi.js";

const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);

const assassino = { fonte: "Manuale del Giocatore", ...compatta({
  nome: "Assassino", testo: "Il primo colpo è l'ultimo: agguati, veleni, travestimenti e identità false.",
  per: {
    3: [["Competenze dell'assassino", "Competenza nei trucchi per il camuffamento e nella borsa da avvelenatore."],
      ["Assassinare", "Vantaggio contro chi non ha ancora agito nello scontro; contro chi è sorpreso ogni colpo a segno è un critico.",
        "Prima di tirare per colpire: hai vantaggio contro chi non ha ancora avuto il suo turno in questo scontro, e contro chi è sorpreso ogni colpo a segno è un critico."]],
    9: [["Esperto di infiltrazione", "Con 7 giorni di lavoro e 25 mo ti costruisci un'identità falsa, con documenti, conoscenze e travestimento: chi la incontra ci crede finché non ha un buon motivo per dubitarne."]],
    13: [["Impostore", "Dopo almeno 3 ore passate a studiare una persona ne imiti la voce, la scrittura e i modi. Se qualcuno sospetta qualcosa, hai vantaggio alle prove di Inganno per non farti scoprire."]],
    17: [["Colpo mortale", "Quando colpisci una creatura sorpresa, i danni possono raddoppiare.",
        (L, X) => `Quando colpisci una creatura sorpresa: tiro salvezza su Costituzione CD ${cdDi(X, "des")}, o i danni dell'attacco raddoppiano.`]],
  },
}) };

const mistificatore = { fonte: "Manuale del Giocatore", lancia: unTerzo({ ammaliamento: "ammaliamento", illusione: "illusione" }), ...compatta({
  nome: "Mistificatore Arcano", testo: "Il ladro che bara con la magia: una mano invisibile, incanti e illusioni.",
  pronti: { 3: ["Mano magica"] },
  per: conMagia({
    3: [["Mano magica truffaldina", "La tua Mano magica può essere invisibile, rubare dalle tasche e scassinare a distanza; la muovi anche con l'azione bonus di Azione scaltra.",
        "Azione bonus: con Azione scaltra muovi la tua Mano magica, che può essere invisibile. In più sa mettere o prendere un oggetto addosso a un'altra creatura e usare a distanza gli arnesi da scasso. Per non farti notare: Rapidità di mano contro la Percezione di chi ti sta davanti."]],
    9: [["Agguato magico", "Se sei nascosto quando lanci un incantesimo su una creatura, lei ha svantaggio ai tiri salvezza contro quell'incantesimo in questo turno."]],
    13: [["Ingannatore versatile", "Azione bonus: la Mano magica distrae una creatura e tu hai vantaggio contro di lei.",
        "Azione bonus: la Mano magica distrae una creatura entro 1,5 m da lei; fino alla fine del turno hai vantaggio ai tiri per colpire quella creatura."]],
    17: [["Ladro di incantesimi", "Reazione, una volta per riposo lungo: annulli su di te un incantesimo e te ne impadronisci per 8 ore.",
        (L, X) => `Reazione, quando un incantesimo ha te come bersaglio o ti prende nella sua area: chi lo lancia fa un tiro salvezza con la sua caratteristica da incantatore, CD ${cdDi(X, "int")}. Se fallisce, su di te non ha effetto; e se è almeno di 1° livello, di un livello che puoi lanciare, per 8 ore lo conosci tu e chi l'ha lanciato no. Una volta per riposo lungo.`]],
  }, "Mano magica"),
  risorse: l => l >= 17 ? [{ k: "ladroIncantesimi", nome: "Ladro di incantesimi", testo: "Reazione: annulli un incantesimo e lo rubi · riposo lungo", max: 1, riposo: "lungo" }] : [],
}) };

const lamentiDadi = l => Math.ceil(Math.ceil(l / 2) / 2);   // metà dei dadi dell'Attacco furtivo, per eccesso
const fantasma = { fonte: "Calderone di Tasha", ...compatta({
  nome: "Fantasma", testo: "Un piede nell'altro mondo: i morti ti insegnano, combattono con te e ti lasciano i loro segreti.",
  per: {
    3: [["Sussurri dei morti", "Dopo ogni riposo, breve o lungo, scegli un'abilità o uno strumento che non conosci: ne hai la competenza finché non ne scegli un altro."],
      ["Lamenti dalla tomba", "Quando fai un Attacco furtivo nel tuo turno, anche una seconda creatura vicina subisce danni necrotici.",
        (L, X) => `Quando colpisci con un Attacco furtivo nel tuo turno: una seconda creatura che vedi entro 9 m dalla prima subisce ${lamentiDadi(L)}d6 danni necrotici${L >= 17 ? ", e li subisce anche la prima" : ""}. ${maiuscola(volte(X.P))} per riposo lungo.`]],
    9: [["Pegni dei defunti", "Reazione: quando qualcuno muore vicino a te ne raccogli un pegno, che ti protegge e si può spendere.",
        (L, X) => `Reazione, quando una creatura che vedi muore entro 9 m da te: ti compare in mano un pegno, un oggettino da segnare nello zaino (${X.P} al massimo). Finché ne porti almeno uno hai vantaggio ai tiri salvezza su Costituzione e contro la morte. Distruggendone uno usi i Lamenti dalla tomba senza spendere un uso; oppure, con un'azione, fai una domanda allo spirito, che risponde se vuole e può mentire.`]],
    13: [["Cammino fantasma", "Azione bonus: per 10 minuti fluttui come uno spettro, attraverso oggetti e creature.",
        "Azione bonus: per 10 minuti, o finché non smetti con un'altra azione bonus, voli a 3 m e resti sospeso, chi ti attacca ha svantaggio e attraversi creature e oggetti come fossero terreno difficile. Se finisci il turno dentro qualcosa subisci 1d10 danni da forza. Una volta per riposo lungo, oppure distruggendo un pegno."]],
    17: [["Compagno della morte", "I Lamenti dalla tomba feriscono tutte e due le creature. Alla fine di un riposo lungo, se non hai pegni, te ne compare uno in mano."]],
  },
  risorse: (l, X) => [{ k: "lamenti", nome: "Lamenti dalla tomba", testo: "Dopo un Attacco furtivo, danni a una seconda creatura · riposo lungo", max: X.P, riposo: "lungo" },
    ...(l >= 13 ? [{ k: "cammino", nome: "Cammino fantasma", testo: "Una volta, poi distruggendo un pegno · riposo lungo", max: 1, riposo: "lungo" }] : [])],
}) };

const NOTA_LAMA = "accurata, lancio 18 m; compare nella mano libera", poi = costo => ({ k: "psiLadro", costo });
const lamaSpirituale = { fonte: "Calderone di Tasha", ...compatta({
  nome: "Lama Spirituale", testo: "Un assassino della mente: lame di pensiero, voci nella testa, passi che nessuno vede.",
  per: {
    3: [["Potere psionico", "Una riserva di dadi (d6), il doppio del tuo bonus di competenza, che torna con un riposo lungo. Uno lo recuperi con l'azione bonus, una volta per riposo breve.",
        (L, X) => `${2 * X.P} dadi di energia psionica (d${dadoPsi(L)}), che tornano con un riposo lungo; uno si recupera anche prima, con Recupero psionico.`],
      ["Abilità psicorinforzata", "Quando fallisci una prova in cui sei competente, un dado può trasformarla in un successo.",
        L => `Quando fallisci una prova con un'abilità o uno strumento in cui sei competente, un dado di energia psionica: +1d${dadoPsi(L)} al risultato. Se non basta, il dado non si spende.`],
      ["Sussurri psichici", "Azione: parli con la mente a un gruppo di creature che vedi, per qualche ora.",
        (L, X) => `Azione: per 1d${dadoPsi(L)} ore tu e altre creature che vedi (${X.P} al massimo) vi parlate con la mente entro 1,5 km. La prima volta dopo un riposo lungo è gratis, poi costa un dado di energia psionica.`],
      ["Lame psichiche", "Quando attacchi fai comparire nella mano libera una lama di energia (1d6 danni psichici); poi, con l'azione bonus, una seconda (1d4).",
        (L, X) => `Azione bonus, dopo un attacco con la lama psichica: se hai l'altra mano libera, un attacco con una seconda lama, ${conMod("1d4", Math.max(X.M.for, X.M.des))} danni psichici. La prima compare in mano quando usi l'azione di attacco, è tra i tuoi attacchi e svanisce subito dopo, senza lasciare ferite.`]],
    5: [["I dadi psionici diventano d8", "E crescono di numero ogni volta che cresce il bonus di competenza.", null]],
    9: [["Colpi guidati", "Se manchi con una lama psichica, un dado può trasformare l'attacco in un colpo a segno.",
        L => `Quando manchi con una lama psichica, un dado di energia psionica: +1d${dadoPsi(L)} al tiro per colpire. Se non basta, il dado non si spende.`],
      ["Teletrasporto psichico", "Azione bonus e un dado: ti teletrasporti di 3 m per ogni punto uscito.",
        L => `Azione bonus, un dado di energia psionica: tiri 1d${dadoPsi(L)} e ti teletrasporti fino a 3 m per ogni punto uscito, in uno spazio libero che vedi.`]],
    11: [["I dadi psionici diventano d10", "Tutti i poteri crescono con loro.", null]],
    13: [["Velo psichico", "Azione: invisibile per 1 ora, finché non fai danni o non costringi qualcuno a un tiro salvezza.",
        "Azione: tu e ciò che porti siete invisibili per 1 ora, o finché non lo interrompi. Finisce appena fai danni o costringi qualcuno a un tiro salvezza. Una volta per riposo lungo, poi costa un dado di energia psionica."]],
    17: [["I dadi psionici diventano d12", "Il massimo.", null],
      ["Squarciare la mente", "Quando fai un Attacco furtivo con le lame psichiche puoi stordire il bersaglio.",
        (L, X) => `Quando colpisci con un Attacco furtivo fatto con le lame psichiche: tiro salvezza su Saggezza CD ${cdDi(X, "des")}, o il bersaglio è stordito per 1 minuto; ripete il tiro alla fine di ogni suo turno. Una volta per riposo lungo, poi costa tre dadi di energia psionica.`]],
  },
  armi: l => l >= 3 ? [{ id: "lama-psichica", n: "Lama psichica", t: "Psichici", note: NOTA_LAMA, ab: "fin", dice: [1, 6], magic: 0 }] : [],
  risorse: (l, X) => [energiaPsionica("psiLadro", l, X), recuperoPsionico("psiRecuperoLadro"),
    { k: "sussurriPsichici", nome: "Sussurri psichici", testo: "Una volta gratis, poi un dado · riposo lungo", max: 1, riposo: "lungo", poi: poi(1) },
    ...(l >= 13 ? [{ k: "veloPsichico", nome: "Velo psichico", testo: "Una volta gratis, poi un dado · riposo lungo", max: 1, riposo: "lungo", poi: poi(1) }] : []),
    ...(l >= 17 ? [{ k: "squarciare", nome: "Squarciare la mente", testo: "Una volta gratis, poi tre dadi · riposo lungo", max: 1, riposo: "lungo", poi: poi(3) }] : [])],
}) };

export const LADRO = { assassino, mistificatore, fantasma, "lama-spirituale": lamaSpirituale };
