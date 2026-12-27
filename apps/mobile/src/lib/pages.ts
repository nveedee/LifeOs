// Die vier Seiten liegen nebeneinander; hier steht, wie man zu einer springt und wie oft sie sichtbar wurde.
import { createContext } from 'react';

export type PageName = 'today' | 'sport' | 'nutrition' | 'progress';

/** Zählt, wie oft die eigene Seite in den Vordergrund kam. Daten-Hooks laden dann neu. */
export const PageVisit = createContext(0);

let jump: (name: PageName) => void = () => {};
export const goTo = (name: PageName) => jump(name);
export const setJump = (next: (name: PageName) => void) => {
  jump = next;
};
