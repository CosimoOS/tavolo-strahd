/* I giuramenti del paladino oltre a quello di Vendetta: Devozione e Antichi (Manuale del Giocatore), Sentinelle e Gloria
   (Calderone di Tasha), Conquista e Redenzione (Guida di Xanathar), e lo spergiuro della Guida del Dungeon Master.
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, conMod, conPronti, cdDi, perRiposo, almeno1 } from "../comune.js";
import { senzArmi } from "../../regole/stili.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha", DMG = "Guida del Dungeon Master";
const conGiuramento = (pronti, per) => conPronti("Incantesimi del giuramento", pronti, per);
const canale = nome => `Incanalare divinità: ${nome}`, cd = X => cdDi(X, "car"), car = X => almeno1(X.M.car);
const raggio = L => L >= 18 ? "9 m" : "3 m";                       // fin dove arrivano le aure
/* chi viene scacciato scappa: vale per tutti i giuramenti che scacciano qualcuno */
const SCACCIATO = "è scacciato per 1 minuto o finché non subisce danni: deve allontanarsi da te più che può, senza reazioni, e con l'azione può solo scattare o liberarsi.";
const unaVolta = (k, nome, testo) => ({ k, nome, testo: `${testo} · riposo lungo`, max: 1, riposo: "lungo" });

const devozione = { fonte: PHB, ...compatta({
  nome: "Giuramento di Devozione", testo: "Il cavaliere dall'armatura splendente: onesto, coraggioso, una luce contro immondi e non morti.",
  ...conGiuramento({ 3: ["Protezione dal bene e dal male", "Santuario"], 5: ["Ristorare inferiore", "Zona di verità"], 9: ["Faro di speranza", "Dissolvi magie"], 13: ["Libertà di movimento", "Guardiano della fede"], 17: ["Comunione", "Colpo infuocato"] }, {
    3: [[canale("Arma sacra"), "Azione: per 1 minuto un'arma che impugni ha il tuo Carisma in più ai tiri per colpire, fa luce e conta come magica.",
        (L, X) => `Azione: per 1 minuto un'arma che impugni ha +${car(X)} ai tiri per colpire, conta come magica e fa luce intensa per 6 m e fioca per altri 6. Finisce se la lasci o perdi i sensi.`],
      [canale("Scacciare i sacrileghi"), "Azione: immondi e non morti entro 9 m che non superano un tiro salvezza su Saggezza scappano da te.",
        (L, X) => `Azione: ogni immondo o non morto entro 9 m che ti vede o ti sente fa un tiro salvezza su Saggezza CD ${cd(X)}. Chi fallisce ${SCACCIATO}`]],
    7: [["Aura di devozione", "Finché sei cosciente, tu e gli alleati entro 3 m non potete essere affascinati; dal 18° livello entro 9 m.",
      L => `Finché sei cosciente, tu e gli alleati entro ${raggio(L)} non potete essere affascinati.`]],
    15: [["Purezza dello spirito", "Sei sempre sotto l'effetto di Protezione dal bene e dal male."]],
    20: [["Nimbo sacro", "Azione: per 1 minuto emani luce del sole, intensa per 9 m e fioca per altri 9. I nemici che cominciano il turno nella luce intensa subiscono 10 danni radianti, e tu hai vantaggio ai tiri salvezza contro gli incantesimi di immondi e non morti. Una volta per riposo lungo."]],
  }),
  risorse: L => L >= 20 ? [unaVolta("nimboSacro", "Nimbo sacro", "Azione: luce del sole per 1 minuto")] : [],
}) };

const antichi = { fonte: PHB, ...compatta({
  nome: "Giuramento degli Antichi", testo: "Il cavaliere verde: difende la vita, la gioia e la luce del mondo, con la forza dei boschi.",
  ...conGiuramento({ 3: ["Colpo intrappolante", "Parlare con gli animali"], 5: ["Raggio di luna", "Passo velato"], 9: ["Crescita vegetale", "Protezione dall'energia"], 13: ["Tempesta di ghiaccio", "Pelle di pietra"], 17: ["Comunione con la natura", "Passo arboreo"] }, {
    3: [[canale("Ira della natura"), "Azione: rampicanti spettrali trattengono una creatura vicina.",
        (L, X) => `Azione: una creatura che vedi entro 3 m fa un tiro salvezza su Forza o Destrezza, a sua scelta, CD ${cd(X)}. Se fallisce resta trattenuta dai rampicanti, e ripete il tiro alla fine di ogni suo turno.`],
      [canale("Scacciare gli infedeli"), "Azione: folletti e immondi entro 9 m che non superano un tiro salvezza su Saggezza scappano da te, e mostrano il loro vero aspetto.",
        (L, X) => `Azione: ogni folletto o immondo entro 9 m che ti sente fa un tiro salvezza su Saggezza CD ${cd(X)}. Chi fallisce mostra il suo vero aspetto ed ${SCACCIATO}`]],
    7: [["Aura di interdizione", "Tu e gli alleati entro 3 m resistete ai danni degli incantesimi; dal 18° livello entro 9 m.",
      L => `Tu e gli alleati entro ${raggio(L)} resistete ai danni degli incantesimi.`]],
    15: [["Sentinella imperitura", "Quando scendi a 0 PF senza morire sul colpo puoi restare a 1 PF. Una volta per riposo lungo. Non risenti della vecchiaia, e la magia non può invecchiarti."]],
    20: [["Campione antico", "Azione: per 1 minuto diventi una forza della natura.",
      "Azione: per 1 minuto diventi una forza della natura. Recuperi 10 PF all'inizio di ogni tuo turno; gli incantesimi da paladino che costano un'azione li lanci con l'azione bonus; i nemici entro 3 m hanno svantaggio ai tiri salvezza contro i tuoi incantesimi da paladino e contro Incanalare divinità. Una volta per riposo lungo."]],
  }),
  risorse: L => [...(L >= 15 ? [unaVolta("sentinellaImperitura", "Sentinella imperitura", "A 0 PF resti a 1")] : []), ...(L >= 20 ? [unaVolta("campioneAntico", "Campione antico", "Azione: una forza della natura per 1 minuto")] : [])],
}) };

/* ---------- Calderone di Tasha ---------- */
const sentinelle = { fonte: TASHA, bonusIni: (l, P) => l >= 7 ? P : 0, ...compatta({
  nome: "Giuramento delle Sentinelle", testo: "Vigili contro ciò che arriva dagli altri piani: pronti prima di tutti, e difficili da ingannare.",
  ...conGiuramento({ 3: ["Allarme", "Individuazione del magico"], 5: ["Raggio di luna", "Vedere invisibilità"], 9: ["Anti-individuazione", "Controincantesimo"], 13: ["Aura di purezza", "Esilio"], 17: ["Blocca mostri", "Scrutare"] }, {
    3: [[canale("Volontà della sentinella"), "Azione: per 1 minuto tu e alcuni compagni avete vantaggio ai tiri salvezza su Intelligenza, Saggezza e Carisma.",
        (L, X) => `Azione: per 1 minuto tu e ${car(X) === 1 ? "una creatura che vedi" : `fino a ${car(X)} creature che vedi`} entro 9 m avete vantaggio ai tiri salvezza su Intelligenza, Saggezza e Carisma.`],
      [canale("Abiurare creature extraplanari"), "Azione: aberrazioni, celestiali, elementali, folletti e immondi entro 9 m che non superano un tiro salvezza su Saggezza scappano da te.",
        (L, X) => `Azione: ogni aberrazione, celestiale, elementale, folletto o immondo entro 9 m che ti sente fa un tiro salvezza su Saggezza CD ${cd(X)}. Chi fallisce ${SCACCIATO}`]],
    7: [["Aura della sentinella", "Tu e chi vuoi tu entro 3 m sommate la tua competenza all'iniziativa; dal 18° livello entro 9 m.",
      (L, X) => `Se non sei incapacitato, tu e chi vuoi tu entro ${raggio(L)} avete +${X.P} all'iniziativa. Nella tua è già nei numeri.`]],
    15: [["Punizione solerte", "Reazione, quando tu o un compagno superate un tiro salvezza della mente: chi ve l'ha imposto subisce danni da forza.",
      (L, X) => `Reazione, quando tu o una creatura che vedi entro 9 m superate un tiro salvezza su Intelligenza, Saggezza o Carisma: chi l'ha imposto subisce 2d8${X.M.car > 0 ? `+${X.M.car}` : ""} danni da forza.`]],
    20: [["Baluardo dei mortali", "Azione bonus: per 1 minuto vedi il vero, colpisci meglio le creature extraplanari e puoi rimandarle a casa.",
      (L, X) => `Azione bonus: per 1 minuto hai la vista pura entro 36 m e vantaggio ai tiri per colpire contro le creature extraplanari. Quando ne ferisci una puoi farle fare un tiro salvezza su Carisma CD ${cd(X)}, o torna sul suo piano; se riesce, per 24 ore non puoi riprovare su di lei. Una volta per riposo lungo, poi spendendo uno slot di 5° livello.`]],
  }),
  risorse: L => L >= 20 ? [unaVolta("baluardoMortali", "Baluardo dei mortali", "Azione bonus: 1 minuto contro le creature degli altri piani")] : [],
}) };

const gloria = { fonte: TASHA, ...compatta({
  nome: "Giuramento di Gloria", testo: "Nati per diventare leggenda, insieme ai compagni: atletici, veloci, sempre d'esempio.",
  ...conGiuramento({ 3: ["Dardo tracciante", "Eroismo"], 5: ["Arma magica", "Potenziare caratteristica"], 9: ["Protezione dall'energia", "Velocità"], 13: ["Compulsione", "Libertà di movimento"], 17: ["Colpo infuocato", "Comunione"] }, {
    3: [[canale("Atleta impareggiabile"), "Azione bonus: per 10 minuti hai vantaggio alle prove di Atletica e di Acrobazia, sposti e sollevi il doppio del peso e salti 3 m più lontano e più in alto."],
      [canale("Punizione ispiratrice"), "Azione bonus, subito dopo i danni di una Punizione divina: dai PF temporanei a chi vuoi tu entro 9 m.",
        L => `Azione bonus, subito dopo i danni di una Punizione divina: 2d8+${L} PF temporanei da dividere come vuoi tra le creature entro 9 m, te compreso.`]],
    7: [["Aura di alacrità", "La tua velocità cresce di 3 m, e un alleato che comincia il turno accanto a te ne ha 3 in più fino alla fine del turno.",
      L => `+3 m di velocità, già inclusi. Se non sei incapacitato, un alleato che comincia il turno entro ${L >= 18 ? "3 m" : "1,5 m"} da te ne ha 3 in più fino alla fine di quel turno.`]],
    15: [["Difesa gloriosa", "Reazione, quando tu o un compagno vicino venite attaccati: più CA contro quel colpo, e se manca contrattacchi.",
      (L, X) => `Reazione, quando tu o una creatura che vedi entro 3 m venite attaccati: +${car(X)} alla CA contro quel colpo. Se manca, fai subito un attacco con un'arma contro chi ha attaccato, se è alla tua portata. ${perRiposo(car(X))}`]],
    18: [["Aura di alacrità più ampia", "L'aura arriva a 3 m da te.", null]],
    20: [["Leggenda vivente", "Azione bonus: per 1 minuto le storie che raccontano di te diventano vere.",
      "Azione bonus: per 1 minuto hai vantaggio alle prove di Carisma, una volta per turno uno dei tuoi attacchi mancati va a segno lo stesso, e con la reazione ritiri un tiro salvezza fallito, tenendo il nuovo risultato. Una volta per riposo lungo, poi spendendo uno slot di 5° livello."]],
  }),
  velocita: L => L >= 7 ? { nome: "Aura di alacrità", metri: 3 } : null,
  risorse: (L, X) => [...(L >= 15 ? [{ k: "difesaGloriosa", nome: "Difesa gloriosa", testo: "Reazione: più CA contro un colpo · riposo lungo", max: car(X), riposo: "lungo" }] : []), ...(L >= 20 ? [unaVolta("leggendaVivente", "Leggenda vivente", "Azione bonus: 1 minuto da leggenda")] : [])],
}) };

/* ---------- Guida del Dungeon Master: per chi ha tradito il giuramento, se il master è d'accordo ---------- */
const spergiuro = { fonte: DMG,
  /* Aura d'odio: il Carisma in più ai danni delle armi da mischia */
  danniArma: (l, a, M) => l >= 7 && !a.ranged && !senzArmi(a) ? [["Aura d'odio", almeno1(M.car)]] : [],
  ...compatta({
    nome: "Paladino spergiuro", testo: "Ha tradito il giuramento per un'ambizione oscura o per servire il male, e comanda i non morti. Serve l'accordo del master.",
    ...conGiuramento({ 3: ["Infliggi ferite", "Intimorire infernale"], 5: ["Corona di follia", "Oscurità"], 9: ["Animare morti", "Scagliare maledizione"], 13: ["Confusione", "Inaridire"], 17: ["Contagio", "Dominare persone"] }, {
      3: [[canale("Controllare non morti"), "Azione: un non morto che non supera un tiro salvezza su Saggezza ti obbedisce per 24 ore.",
          (L, X) => `Azione: un non morto che vedi entro 9 m fa un tiro salvezza su Saggezza CD ${cd(X)}, o ti obbedisce per 24 ore o finché non usi di nuovo questa opzione. Non funziona su quelli di grado di sfida ${L} o più.`],
        [canale("Aspetto terrificante"), "Azione: chi vuoi tu entro 9 m, se non supera un tiro salvezza su Saggezza, ha paura di te per 1 minuto.",
          (L, X) => `Azione: ogni creatura a tua scelta entro 9 m che ti vede fa un tiro salvezza su Saggezza CD ${cd(X)}, o è spaventata per 1 minuto. Chi finisce il turno a più di 9 m da te può ripetere il tiro.`]],
      7: [["Aura d'odio", "Tu, e gli immondi e i non morti entro 3 m, fate più danni con le armi da mischia: il tuo Carisma. Dal 18° livello entro 9 m.",
        (L, X) => `Tu, e gli immondi e i non morti entro ${raggio(L)} (anche nemici), fate +${car(X)} danni con le armi da mischia. Nei tuoi attacchi è già contato.`]],
      15: [["Resistenza soprannaturale", "Resisti ai danni contundenti, perforanti e taglienti delle armi non magiche."]],
      20: [["Signore del terrore", "Azione: per 1 minuto un'aura di ombre ti protegge e tormenta chi ha paura di te.",
        (L, X) => `Azione: per 1 minuto entro 9 m la luce intensa diventa fioca. Un nemico spaventato da te che comincia il turno nell'aura subisce 4d10 danni psichici; chi si affida alla vista ha svantaggio ad attaccare te e chi vuoi tu nell'aura. Con l'azione bonus le ombre colpiscono una creatura nell'aura: attacco con incantesimo in mischia, ${conMod("3d10", X.M.car)} danni necrotici. Una volta per riposo lungo.`]],
    }),
    risorse: L => L >= 20 ? [unaVolta("signoreTerrore", "Signore del terrore", "Azione: aura di ombre per 1 minuto")] : [],
  }) };

/* ---------- Guida di Xanathar ---------- */
const XANATHAR = "Guida di Xanathar";
const conquista = { fonte: XANATHAR, ...compatta({
  nome: "Giuramento di Conquista", testo: "Non basta vincere: il nemico deve avere paura di rialzare la testa. In inglese: Conquest.",
  ...conGiuramento({ 3: ["Armatura di Agathys", "Comando"], 5: ["Arma spirituale", "Blocca persone"], 9: ["Paura", "Scagliare maledizione"], 13: ["Dominare bestie", "Pelle di pietra"], 17: ["Dominare persone", "Nube mortale"] }, {
    3: [[canale("Presenza conquistatrice"), "Azione: chi vuoi tu entro 9 m, se non supera un tiro salvezza su Saggezza, ha paura di te per 1 minuto.",
        (L, X) => `Azione: ogni creatura a tua scelta che vedi entro 9 m fa un tiro salvezza su Saggezza CD ${cd(X)}, o è spaventata da te per 1 minuto. Ripete il tiro alla fine di ogni suo turno.`],
      [canale("Colpo guidato"), "Quando tiri per colpire: +10 al tiro, deciso dopo aver visto il dado ma prima di sapere com'è andata."]],
    7: [["Aura di conquista", "Chi ha paura di te, entro 3 m, resta inchiodato e soffre; dal 18° livello entro 9 m.",
      L => `Se non sei incapacitato, chi è spaventato da te entro ${raggio(L)} ha velocità 0, e subisce ${Math.floor(L / 2)} danni psichici quando comincia lì il suo turno.`]],
    15: [["Rimprovero sprezzante", "Chi ti colpisce con un attacco subisce danni psichici, quanto il tuo Carisma.", (L, X) => `Chi ti colpisce con un attacco, se non sei incapacitato, subisce ${car(X)} danni psichici.`]],
    20: [["Conquistatore invincibile", "Azione: per 1 minuto resisti a tutti i danni, attacchi una volta in più quando usi l'azione di attacco, e i tuoi attacchi in mischia sono critici con 19 o 20. Una volta per riposo lungo."]],
  }),
  risorse: L => L >= 20 ? [unaVolta("conquistatoreInvincibile", "Conquistatore invincibile", "Azione: 1 minuto senza rivali")] : [],
}) };

const redenzione = { fonte: XANATHAR, ...compatta({
  nome: "Giuramento di Redenzione", testo: "La violenza è l'ultima strada: prima si parla, e quando non basta i colpi li prendi tu. In inglese: Redemption.",
  ...conGiuramento({ 3: ["Santuario", "Sonno"], 5: ["Blocca persone", "Calmare emozioni"], 9: ["Controincantesimo", "Trama ipnotica"], 13: ["Pelle di pietra", "Sfera elastica"], 17: ["Blocca mostri", "Muro di forza"] }, {
    3: [[canale("Emissario di pace"), "Azione bonus: per 10 minuti hai +5 alle prove di Persuasione."],
      [canale("Rimproverare il violento"), "Reazione: chi ha appena ferito qualcuno vicino a te subisce altrettanti danni radianti.",
        (L, X) => `Reazione, quando un attacco entro 9 m da te ferisce una creatura che non sei tu: chi ha attaccato fa un tiro salvezza su Saggezza CD ${cd(X)}, o subisce tanti danni radianti quanti ne ha fatti; la metà se riesce.`]],
    7: [["Aura del guardiano", "Reazione: prendi tu i danni di chi ti sta vicino, entro 3 m; dal 18° livello entro 9 m.",
      L => `Reazione, quando una creatura entro ${raggio(L)} subisce danni: li subisci tu al suo posto, e non si possono ridurre. Gli altri effetti del colpo restano a lei.`]],
    15: [["Spirito protettore", "Se finisci il turno con meno di metà dei PF e non sei incapacitato, ne recuperi un po'.", L => `Se finisci il tuo turno con meno di metà dei PF e non sei incapacitato: recuperi 1d6+${Math.floor(L / 2)} PF.`]],
    20: [["Emissario di redenzione", "Resisti a tutti i danni che ti fanno le altre creature, e chi ti ferisce subisce danni radianti pari alla metà di quelli che ti ha fatto. Se attacchi una creatura, le lanci un incantesimo o la ferisci in altro modo, contro di lei non vale più fino al prossimo riposo lungo."]],
  }),
}) };

export const PALADINO = { devozione, antichi, sentinelle, gloria, spergiuro, conquista, redenzione };
