export const STORAGE_KEY = 'watchvote-friday-quartet-v1';
export const reasons = ['Design & aesthetics', 'Craftsmanship', 'Movement', 'Heritage', 'Wearability', 'Value proposition'];
export const experiences = ['I own it', "I've tried it on", 'Neither'];
export const watches = [
  { id: '5007', brand: 'Rolex', model: 'Oyster Perpetual Day-Date', edition: '“Lapis Lazuli”', detail: 'A rare dial. An unmistakable presence.', image: 'rolex-lapis.webp', tag: 'STONE-DIAL ICON', yes: 26, no: 18,
    specs: { Dial: 'Blue lapis lazuli with pyrite; no hour markers.', Case: '36 mm 18k yellow gold Oyster case; approx. 12.5 mm thick; 100 m water resistance; President bracelet.', Movement: 'Automatic calibre 3055; 27 jewels; 4 Hz; approx. 48-hour power reserve.' } },
  { id: '4882', brand: 'Alexandre Martin Watches', model: 'The Superb 1965', edition: '', detail: 'An independent take on a timeless classic.', image: 'superb-1965.webp', tag: 'INDEPENDENT SPIRIT', yes: 28, no: 25,
    specs: { Dial: 'Matte gray three-part dial; suspended white-gold markers; grand feu enamel small seconds.', Case: 'Stainless steel; 38 × 9.35 mm; 46.8 mm lug-to-lug; 50 m water resistance.', Movement: 'Hand-wound, reworked CYMA 586 architecture; 19 jewels; 2.5 Hz; designed to exceed the original 36-hour reserve.' } },
  { id: '4880', brand: 'Roger Dubuis', model: 'Hommage La Placide', edition: '', detail: 'A grand complication, quietly expressed.', image: 'hommage-la-placide.webp', tag: 'HAUTE HORLOGERIE', yes: 34, no: 35,
    specs: { Dial: 'Five-layer lacquered “Leman Blue” dial.', Case: '38 mm 18k pink gold; sapphire display back; 30 m water resistance.', Movement: 'Automatic RD1472 (RD14 + RD72); perpetual calendar, biretrograde display and moon phase; 307 components; 33 jewels; 4 Hz; Poinçon de Genève.' } },
  { id: '4878', brand: 'A. Lange & Söhne', model: 'Odysseus', edition: 'in 750 White Gold', detail: 'Saxon precision, beyond the dress code.', image: 'odysseus.webp', tag: 'EVERYDAY EXCEPTIONAL', yes: 57, no: 18,
    specs: { Dial: 'Gray brass dial; outsize date and day.', Case: '18-carat white gold; 40.5 × 11.1 mm; sapphire back; 12 bar water resistance.', Movement: 'Automatic L155.1; 312 parts; 4 Hz; 50-hour power reserve.' } },
];

export function validVote(vote) {
  return !!vote && ['yes', 'no'].includes(vote.choice) && Array.isArray(vote.reasons) && vote.reasons.length > 0 && vote.reasons.every(reason => reasons.includes(reason)) && experiences.includes(vote.experience);
}
export function loadVotes(raw) {
  try {
    const stored = JSON.parse(raw);
    return Object.fromEntries(watches.filter(watch => validVote(stored?.[watch.id])).map(watch => [watch.id, stored[watch.id]]));
  } catch { return {}; }
}
export function resultFor(watch, vote) {
  const yes = watch.yes + (validVote(vote) && vote.choice === 'yes' ? 1 : 0);
  const no = watch.no + (validVote(vote) && vote.choice === 'no' ? 1 : 0);
  const yesPercent = Math.round(yes / (yes + no) * 100);
  return { yes, no, total: yes + no, yesPercent, noPercent: 100 - yesPercent };
}
