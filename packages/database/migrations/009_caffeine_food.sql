-- Koffein, das aus einem erfassten Getränk stammt; verschwindet, wenn der Essens-Eintrag gelöscht wird.
ALTER TABLE caffeine_entries ADD COLUMN food_entry_id bigint REFERENCES food_entries (id) ON DELETE CASCADE;
