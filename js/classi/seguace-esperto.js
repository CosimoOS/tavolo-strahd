/* Seguace di classe Esperto (Calderone omnicomprensivo di Tasha): il compagno che sa fare le cose, più che menare le mani. */
const AIUTO = "l'azione Aiuto";
export default {
  id: "seguace-esperto", seguace: true, nome: "Esperto", dadoVita: 8, pfMedia: 5, ts: ["des"],
  testo: "Sa fare tante cose: aiuta gli altri come azione bonus, sguscia via, ha cinque abilità.",
  armature: ["leggera"], magia: () => false, asi: [4, 8, 10, 12, 16, 19], stileAl: 0, attacchi: () => 1,
  /* che cosa si sceglie quando nasce (js/regole/seguace.js) */
  nascita: { ts: ["des", "int", "car"], quante: 5, tra: null, parla: true, kv: [["Armature", "Leggere"], ["Armi", "Semplici"], ["Strumenti", "Due a scelta"]], kvBestia: [["Armature", "Leggere"]] },
  tsExtra: () => [],

  novita(l) {
    const f = [];
    if (l === 1) f.push(["Collaborativo", `Usi ${AIUTO} come azione bonus.`]);
    if (l === 2) f.push(["Azione scaltra", "Scatto, Disimpegno o Nascondersi come azione bonus."]);
    if (l === 3) f.push(["Maestria", "Due abilità in cui il bonus di competenza vale doppio."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 6) f.push(["Colpo coordinato", "Aiuti ad attaccare da 9 m, e il tuo prossimo colpo su quel bersaglio fa 2d6 danni in più."]);
    if (l === 7) f.push(["Elusione", "Dove gli altri dimezzano i danni con un tiro su Destrezza, tu non ne subisci; se fallisci, la metà."]);
    if (l === 11) f.push(["Aiuto ispiratore", "Chi aiuti aggiunge anche 1d6 al suo tiro."]);
    if (l === 14) f.push(["Talento affidabile", "Nelle prove in cui sei competente un 9 o meno sul d20 vale 10."]);
    if (l === 15) f.push(["Maestria", "Altre due abilità in cui il bonus di competenza vale doppio."]);
    if (l === 18) f.push(["Mente acuta", "Competenza in un altro tiro salvezza: Intelligenza, Saggezza o Carisma. Si segna a mano."]);
    if (l === 20) f.push(["Aiuto ispiratore (2d6)", "Il dado che dai a chi aiuti diventa 2d6."]);
    return f;
  },
  scelte: l => l === 3 || l === 15 ? [{ id: "maestria", tipo: "maestria", titolo: l === 3 ? "Maestria: due competenze" : "Maestria: altre due competenze", quante: 2 }] : [],
  privilegi(L) {
    const f = [["Collaborativo", `Azione bonus: usi ${AIUTO}.`]];
    if (L >= 2) f.push(["Azione scaltra", "Azione bonus: Scatto, Disimpegno o Nascondersi."]);
    if (L >= 6) f.push(["Colpo coordinato", "Quando con Collaborativo aiuti qualcuno ad attaccare, il bersaglio può essere fino a 9 m da te. Se lo colpisci prima della fine del turno gli fai 2d6 danni in più, dello stesso tipo dell'attacco."]);
    if (L >= 7) f.push(["Elusione", "Con un tiro salvezza su Destrezza che dimezza i danni: superato non ne subisci, fallito ne subisci la metà. Non vale se sei incapacitato."]);
    if (L >= 11) f.push(["Aiuto ispiratore", `Chi riceve il tuo Aiuto aggiunge anche ${L >= 20 ? "2d6" : "1d6"} al d20. Se è un attacco può tenerlo per i danni, quando colpisce.`]);
    if (L >= 14) f.push(["Talento affidabile", "Nelle prove in cui sommi la competenza un 9 o meno sul d20 vale 10."]);
    if (L >= 18) f.push(["Mente acuta", "Competenza in un tiro salvezza a scelta tra Intelligenza, Saggezza e Carisma: toccalo nella pagina Abilità per segnarlo."]);
    return f;
  },
};
