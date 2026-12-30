/* Come si scrive in breve un oggetto magico: A anello, M meraviglioso, B bacchetta, S bastone, V verga, W arma, R armatura, C scudo, P pozione.
   A(nome, rarità, sintonia, testo, { campi }, [altri nomi]). Che cosa vuol dire ogni campo è scritto in magici.js. */
export const voce = tipo => (n, raro, sint, t, altro = {}, di = []) => ({ n, tipo, ...(raro ? { raro } : {}), ...(sint ? { sint } : {}), t, ...altro, ...(di.length ? { di } : {}) });
export const A = voce("anello"), M = voce("meraviglioso"), B = voce("bacchetta"), S = voce("bastone"), V = voce("verga"), W = voce("arma"), R = voce("armatura"), C = voce("scudo"), P = voce("pozione");
export const piu = (cosa, n, altro = {}) => ({ cosa, come: "piu", n, ...altro }), almeno = (cosa, n) => ({ cosa, come: "almeno", n }), resiste = testo => ({ cosa: "res", come: "piu", testo });
export const cariche = (max, torna = "", nome = "") => ({ usi: { max, riposo: "lungo", ...(torna ? { torna } : {}), ...(nome ? { nome } : {}) } });
export const alGiorno = { max: 1, riposo: "lungo" }, su = { su: true };
export const INCANTATORE = "chi lancia incantesimi", ARCANO = "uno stregone, un warlock o un mago", FUOCO = "un druido, uno stregone, un warlock o un mago";

/* i tipi di danno: come si scrivono in "resistenza …" */
export const DANNI = [["Acido", "all'acido"], ["Freddo", "al freddo"], ["Fuoco", "al fuoco"], ["Forza", "alla forza"], ["Fulmine", "al fulmine"], ["Necrotico", "ai danni necrotici"], ["Psichico", "ai danni psichici"], ["Radioso", "ai danni radiosi"], ["Tuono", "al tuono"], ["Veleno", "al veleno"]];
export const contro = (n, f, t) => ({ altri: [{ n, f, t }] });
/** Un elenco di voci prese da un manuale: ognuna dice quale. */
export const dal = (fonte, lista) => lista.map(o => ({ ...o, fonte }));
/** Gli incantesimi che un oggetto fa lanciare: lancia(CD, [nome, cariche, nota]…). Senza CD vale quella di chi lo usa. */
export const lancia = (cd, ...voci) => ({ inc: voci.map(([n, costo = 0, nota = ""]) => ({ n, ...(cd ? { cd } : {}), ...(costo ? { costo } : {}), ...(nota ? { nota } : {}) })) });
/** Come lancia(), ma ognuno una volta al giorno. */
export const unaVolta = (cd, ...voci) => ({ inc: lancia(cd, ...voci.map(([n, nota]) => [n, 0, nota])).inc.map(i => ({ ...i, ...alGiorno })) });
/** Le tre versioni +1, +2, +3 dello stesso oggetto. */
export const treVolte = (rarita, fai) => rarita.map((raro, i) => fai(i + 1, raro));
export const NC_R_MR = ["non comune", "raro", "molto raro"];
/** I numeri di chi lancia incantesimi: +n ai tiri per colpire e alla CD. */
export const magia = n => ({ eff: [piu("magia", n), piu("cd", n)] });
