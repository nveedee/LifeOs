-- Art des Lebensmittels.
ALTER TABLE foods
  ADD COLUMN category text NOT NULL DEFAULT 'food' CHECK (category IN ('food', 'drink', 'snack', 'supplement'));
