-- Adds two categories for hazards from Kanlaon
alter table public.incident_reports drop constraint incident_reports_category_check;

alter table public.incident_reports add constraint incident_reports_category_check
check (category in (
  'flood', 'flash_flood', 'lahar', 'ashfall', 'road_accident', 'landslide',
  'fallen_tree', 'fire', 'infrastructure_damage', 'other_emergency'
));
