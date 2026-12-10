/**
 * Il font del display FreeClock ha solo caratteri ASCII: le vocali accentate diventano
 * vocale + apostrofo (come nei testi del firmware, es. "e'"), gli altri accenti vengono
 * tolti e i caratteri non rappresentabili scartati.
 */
export function toDisplayText(text: string, maxLength?: number): string {
  const out = (text ?? '')
    .replace(/[àáâä]/g, "a'").replace(/[ÀÁÂÄ]/g, "A'")
    .replace(/[èéêë]/g, "e'").replace(/[ÈÉÊË]/g, "E'")
    .replace(/[ìíîï]/g, "i'").replace(/[ÌÍÎÏ]/g, "I'")
    .replace(/[òóôö]/g, "o'").replace(/[ÒÓÔÖ]/g, "O'")
    .replace(/[ùúûü]/g, "u'").replace(/[ÙÚÛÜ]/g, "U'")
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E]/g, '');
  return maxLength ? out.slice(0, maxLength) : out;
}
