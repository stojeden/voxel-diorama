/**
 * Narrative labels for the train's progress along the portal loop.
 * Progress 0 starts deep inside the west tunnel.
 */

const CHAPTERS = [
  { at: 0, label: 'Tunel Zachodni — portal' },
  { at: 0.05, label: 'Przedmieścia' },
  { at: 0.16, label: 'Stacja Zachodnia' },
  { at: 0.3, label: 'Dzielnica mieszkalna' },
  { at: 0.47, label: 'Wjazd na wiadukt' },
  { at: 0.58, label: 'Przystanek Wiadukt' },
  { at: 0.72, label: 'Zjazd ze wzgórza' },
  { at: 0.85, label: 'Wschodnie peryferie' },
  { at: 0.93, label: 'Tunel Wschodni — portal' },
];

const SLONECZNE_CHAPTERS = [
  { at: 0, label: 'Wschodni portal' },
  { at: 0.08, label: 'Osiedle Słoneczne' },
  { at: 0.45, label: 'Stacja Słoneczne' },
  { at: 0.62, label: 'Osiedle Słoneczne' },
  { at: 0.92, label: 'Zachodni portal' },
];

export function chapterForProgress(progress: number, sloneczne = false): string {
  const chapters = sloneczne ? SLONECZNE_CHAPTERS : CHAPTERS;
  const normalizedProgress = ((progress % 1) + 1) % 1;
  let chapter = chapters[0].label;

  for (const candidate of chapters) {
    if (normalizedProgress >= candidate.at) chapter = candidate.label;
  }

  return chapter;
}
