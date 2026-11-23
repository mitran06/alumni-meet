/** Placeholder agenda. Replace with the real programme when it's final. */
export type AgendaItem = { time: string; title: string; detail?: string };

export const agenda: { items: AgendaItem[]; note?: string } = {
  items: [{ time: "4:00 PM", title: "Doors open", detail: "Registration desk at the main entrance. Keep your pass ready." }],
  note: "The full programme for the evening will be posted here soon.",
};
