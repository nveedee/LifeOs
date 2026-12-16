export interface Progress {
  days: { day: string; proteinG: number; kcal: number; creatine: boolean }[]; // ältester zuerst, inkl. heute
  lifts: { exercise: string; day: string; weightKg: number | null; reps: number }[]; // bester Satz je Übung und Tag
  body: { day: string; weightKg: number | null; waistCm: number | null }[]; // ältester zuerst
}
