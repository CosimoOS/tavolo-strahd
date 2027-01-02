/* Le scelte del passaggio di livello: quali opzioni si mostrano, cosa fa ogni tocco, quando la scelta è completa
   e che valore finisce sulla scheda. Funzioni pure, provate da test/scelte.test.js.

   Una scelta la dichiara la classe (js/classi/…): { id, titolo, opzioni?, quante?, tipo?, tra?, anche?, segnaposto?, breve? }
     breve           come si chiama in un pulsante, quando il titolo è una domanda («lingue»)
     senza tipo      una tra le opzioni scritte, o `quante` insieme
     "maestria"      `quante` abilità tra quelle in cui si ha competenza e non ancora la maestria (`anche`: voci in più)
     "abilita"       `quante` abilità tra quelle senza competenza (`tra` restringe l'elenco, finché basta; con `comunque` si offrono
                     tutte quelle di `tra`, anche se la competenza c'è già: chi la raddoppia, come il Dominio della Conoscenza)
     "sottoclasse"   una tra le opzioni; «altra» chiede il nome a mano
     "testo"         si scrive a mano
     "cambio-stile"  facoltativa: la disegna e la applica la finestra del livello
   `senza: [id, valore]` lega una scelta a un'altra dello stesso passaggio: sparisce quando quell'altra vale così;
   `con: [id, valore]` al contrario: compare solo quando quell'altra vale così.
   `predefinita: valore` è ciò che vale se non si è mai scelto (le alternative facoltative di Tasha: "no");
   `dopo: true`: salendo non si chiede, si cambia quando si vuole da «Rivedi le scelte» (gli incantesimi dell'origine dello stregone).

   Chi sceglie: { abilita: tutte le abilità, competenti: quelle in cui ha competenza, maestrie: quelle già raddoppiate,
                  appena: le abilità scelte in questo stesso passaggio (la maestria può andare anche a loro) } */

import { elencoNomi } from "./gruppo.js";

const pulito = t => String(t || "").replace(/\s+/g, " ").trim();
const voce = n => ({ id: n, nome: n });

/** Ciò che una sottoclasse porterà più avanti, in una riga: ogni nome una volta sola, con i suoi livelli tra parentesi.
    voci: [{ nome, livello }], in ordine di livello. */
export function piuAvanti(voci) {
  const per = new Map(); voci.forEach(v => per.set(v.nome, [...new Set([...(per.get(v.nome) || []), `${v.livello}°`])]));
  return [...per].map(([nome, l]) => `${nome} (${l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0]})`).join(", ");
}

/** Le scelte da fare davvero, con ciò che si è già scelto in questo passaggio. */
export const siChiede = (c, valori) => (!c.senza || valori[c.senza[0]] !== c.senza[1]) && (!c.con || valori[c.con[0]] === c.con[1]);
export const attive = (scelte, valori = {}) => scelte.filter(c => siChiede(c, valori));

/** La scelta si salva come elenco (più valori insieme)? */
export const aElenco = c => c.quante != null || c.tipo === "maestria" || c.tipo === "abilita";

/** Le opzioni tra cui scegliere, per chi sta salendo. */
export function opzioniDi(c, { abilita = [], competenti = [], maestrie = [], appena = [] } = {}) {
  if (c.tipo === "maestria") {
    const note = [...new Set([...competenti, ...appena])], tra = (c.tra || note).filter(n => note.includes(n));
    return [...tra, ...(c.anche || [])].filter(n => !maestrie.includes(n)).map(voce);
  }
  if (c.tipo === "abilita" && c.comunque) return (c.tra || abilita).map(voce);
  if (c.tipo === "abilita") {
    const libere = abilita.filter(n => !competenti.includes(n)), strette = c.tra ? libere.filter(n => c.tra.includes(n)) : libere;
    return (strette.length >= (c.quante || 1) ? strette : libere).map(voce);
  }
  return c.opzioni || [];
}

/** Quante se ne scelgono: quante ne chiede la classe, o meno se le opzioni non bastano. */
export const quanteDi = (c, opzioni) => Math.min(c.quante || 1, opzioni.length);

/** Il valore dopo un tocco su un'opzione. */
export function tocca(c, valore, id, opzioni) {
  if (!opzioni.some(o => o.id === id)) return valore;
  if (!aElenco(c)) return id;
  const v = Array.isArray(valore) ? valore : [], n = quanteDi(c, opzioni);
  if (v.includes(id)) return v.filter(x => x !== id);
  if (n === 1) return [id];
  return v.length >= n ? v : [...v, id];
}

/** Ciò che si è già scelto in questo passaggio, senza quello che non si può più scegliere: cambiata l'abilità nuova, la maestria messa
    su quella di prima se ne va. */
export function ripulisci(scelte, valori, chi) {
  const out = { ...valori };
  scelte.filter(c => c.tipo === "maestria" && Array.isArray(out[c.id])).forEach(c => { const o = opzioniDi(c, chi); out[c.id] = out[c.id].filter(x => o.some(y => y.id === x)); });
  return out;
}

/** La scelta è fatta? `testo` è ciò che si è scritto a mano (tipo "testo", o la sottoclasse «altra»). */
export function completa(c, valore, testo, opzioni) {
  if (c.tipo === "cambio-stile") return true;
  if (c.tipo === "testo") return !!pulito(testo);
  if (aElenco(c)) {
    const n = quanteDi(c, opzioni), v = Array.isArray(valore) ? valore : [];
    return v.length === n && v.every(x => opzioni.some(o => o.id === x));
  }
  if (!opzioni.some(o => o.id === valore)) return false;
  return c.tipo !== "sottoclasse" || valore !== "altra" || !!pulito(testo);
}

/** Il valore da scrivere sulla scheda; null se non c'è niente da scrivere. */
export function daSalvare(c, valore, testo) {
  if (c.tipo === "cambio-stile") return null;
  if (c.tipo === "testo") return pulito(testo) || null;
  if (aElenco(c)) return Array.isArray(valore) && valore.length ? valore.slice() : null;
  if (c.tipo === "sottoclasse" && valore === "altra") return pulito(testo) || null;
  return valore == null ? null : valore;
}

/** Tutto il passaggio insieme. scelte = quelle del livello (C.passo(…).scelte); fatto = { scelte: { id: valore }, testi: { id: testo } }.
    → { completa, mancano: [le scelte ancora da fare], voci: [{ id, valore }] da aggiungere a S.scelte, sottoclasse: la sottoclasse scelta o null } */
export function raccogli(scelte, fatto, chi) {
  const valori = (fatto && fatto.scelte) || {}, testi = (fatto && fatto.testi) || {};
  const out = { completa: true, mancano: [], voci: [], sottoclasse: null };
  attive(scelte, valori).forEach(c => {
    const o = opzioniDi(c, chi), v = valori[c.id], t = testi[c.id];
    if (!completa(c, v, t, o)) { out.completa = false; out.mancano.push(c); return; }
    const s = daSalvare(c, v, t); if (s == null) return;
    if (c.tipo === "sottoclasse") out.sottoclasse = s; else out.voci.push({ id: c.id, valore: s });
  });
  return out;
}

/* il titolo senza la domanda: «Manovre: scegline tre» → «manovre» */
const lungo = c => { const t = pulito(c.titolo).replace(/\s*[:(].*$| al posto di .*$/, ""); return /\?$/.test(t) ? c.breve : t.charAt(0).toLowerCase() + t.slice(1); };
/** Come si chiama una scelta in due parole, per un pulsante. */
export const nomeScelta = c => c.breve || lungo(c);
/** Che cosa manca per andare avanti: il pulsante («Scegli nemico e terreno») e la frase che lo spiega. null se non manca niente. */
export function invitoScelte(mancano) {
  const n = mancano.length, corto = `Scegli ${elencoNomi(mancano.map(nomeScelta))}`;
  return n ? { tasto: corto.length <= 30 ? corto : n > 1 ? `Completa le ${n} scelte` : "Completa la scelta", frase: `Da scegliere: ${elencoNomi(mancano.map(lungo))}.` } : null;
}
