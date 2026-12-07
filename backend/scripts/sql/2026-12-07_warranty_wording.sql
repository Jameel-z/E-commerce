-- Warranty wording fix (2026-12-07), to match the Warranty section of /return-policy:
-- warranties are serviced by the distributor in Lebanon through 961shop.
--
-- Confirmed by the owner: 1 year for Apple MacBook, Lenovo, UGREEN and KB Elements;
-- 1 month for the Dahua TF-C100 microSD cards ("7-Year Warranty" removed from their names)
-- and for the Fantech W603 GO mice.
--
-- Touches only name, description and full_description of products 41,53,69,74,75,76,77,85,86,105,106,109,125,126,127,128,129,130,131,132,133,134,135,136,137,151,152.
-- A backup is saved first in products_backup_20261207. To undo:
--   UPDATE products p SET name = b.name, description = b.description, full_description = b.full_description
--   FROM products_backup_20261207 b WHERE p.id = b.id;

BEGIN;

CREATE TABLE products_backup_20261207 AS
SELECT id, name, description, full_description FROM products WHERE id IN (41,53,69,74,75,76,77,85,86,105,106,109,125,126,127,128,129,130,131,132,133,134,135,136,137,151,152);

UPDATE products SET description = replace(description, 'Brand new sealed with 1-year official Apple international warranty.', 'Brand new sealed. Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (125,126,127,128,129,131,132,133,134,135,136,137) AND position('Brand new sealed with 1-year official Apple international warranty.' in description) > 0;

UPDATE products SET description = replace(description, 'Brand new sealed with 1-year official Apple international warrant', 'Brand new sealed. Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (130) AND position('Brand new sealed with 1-year official Apple international warrant' in description) > 0;

UPDATE products SET full_description = replace(full_description, '<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year Official Apple International</p>', '<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year (distributor in Lebanon)</p>')
WHERE id IN (125,126,127,128,129,130,131,132,133,134,135,136,137) AND position('<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year Official Apple International</p>' in full_description) > 0;

UPDATE products SET description = replace(description, '1-year warranty included.', 'Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (75,76,77) AND position('1-year warranty included.' in description) > 0;

UPDATE products SET description = replace(description, '1-year warranty included</p>', 'Includes a 1-year warranty from the distributor in Lebanon.</p>')
WHERE id IN (74) AND position('1-year warranty included</p>' in description) > 0;

UPDATE products SET full_description = replace(full_description, '<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year</p>', '<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year (distributor in Lebanon)</p>')
WHERE id IN (74,75,76,77,109) AND position('<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year</p>' in full_description) > 0;

UPDATE products SET description = replace(description, 'Backed by a 1-year UGREEN warranty for peace of mind.', 'Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (41) AND position('Backed by a 1-year UGREEN warranty for peace of mind.' in description) > 0;

UPDATE products SET description = replace(description, 'Backed by a 1-year warranty.', 'Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (53) AND position('Backed by a 1-year warranty.' in description) > 0;

UPDATE products SET description = replace(description, 'Backed by a 1-year warranty</p>', 'Includes a 1-year warranty from the distributor in Lebanon.</p>')
WHERE id IN (69) AND position('Backed by a 1-year warranty</p>' in description) > 0;

UPDATE products SET full_description = replace(full_description, 'Backed by a 1-year warranty.', 'Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (53) AND position('Backed by a 1-year warranty.' in full_description) > 0;

UPDATE products SET description = replace(description, 'Backed by a 7-year limited warranty and 33TB TBW endurance rating.', 'Rated for 33TB TBW endurance. Includes a 1-month warranty from the distributor in Lebanon.')
WHERE id IN (85) AND position('Backed by a 7-year limited warranty and 33TB TBW endurance rating.' in description) > 0;

UPDATE products SET description = replace(description, 'Backed by a 7-year limited warranty and 66TB TBW endurance rating.', 'Rated for 66TB TBW endurance. Includes a 1-month warranty from the distributor in Lebanon.')
WHERE id IN (86) AND position('Backed by a 7-year limited warranty and 66TB TBW endurance rating.' in description) > 0;

UPDATE products SET name = replace(name, ' | 7-Year Warranty', '')
WHERE id IN (85,86) AND position(' | 7-Year Warranty' in name) > 0;

UPDATE products SET description = replace(description, 'Backed by a 1-year KB Elements warranty.', 'Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (105,109) AND position('Backed by a 1-year KB Elements warranty.' in description) > 0;

UPDATE products SET full_description = replace(full_description, 'Backed by a 1-year KB Elements warranty.', 'Includes a 1-year warranty from the distributor in Lebanon.')
WHERE id IN (106) AND position('Backed by a 1-year KB Elements warranty.' in full_description) > 0;

UPDATE products SET full_description = replace(full_description, '<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year (KB Elements Official)</p>', '<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year (distributor in Lebanon)</p>')
WHERE id IN (105) AND position('<p>Warranty</p></td><td colspan="1" rowspan="1"><p>1 Year (KB Elements Official)</p>' in full_description) > 0;

UPDATE products SET description = replace(description, 'Backed by a 1-year warranty.', 'Includes a 1-month warranty from the distributor in Lebanon.')
WHERE id IN (151,152) AND position('Backed by a 1-year warranty.' in description) > 0;

-- Safety check: roll everything back if any old warranty claim is still there.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM products WHERE id IN (41,53,69,74,75,76,77,85,86,105,106,109,125,126,127,128,129,130,131,132,133,134,135,136,137,151,152) AND (
      concat_ws(' ', name, description, full_description) ~* '(official apple|kb elements official|kb elements warranty|ugreen warranty|7-year)'
    )
  ) THEN
    RAISE EXCEPTION 'Old warranty wording still present - nothing was changed';
  END IF;
END $$;

COMMIT;

-- Show the result.
SELECT id, name, substring(description from '[^.]*warranty[^.]*') AS warranty_line FROM products WHERE id IN (41,53,69,74,75,76,77,85,86,105,106,109,125,126,127,128,129,130,131,132,133,134,135,136,137,151,152) ORDER BY id;
