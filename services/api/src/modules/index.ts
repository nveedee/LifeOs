import { analytics } from './analytics';
import { coaching } from './coaching';
import { garmin } from './garmin';
import { training } from './training';

// Jedes Modul ist getrennt und kann später in einen eigenen Service ausgelagert werden.
export const modules = [garmin, training, analytics, coaching];
