/*
# Track employees working today

Adds a saved daily employee count to each workspace so the Data Operator
dashboard can update it and workspace cards can display working/total employees.
*/

ALTER TABLE workspaces
ADD COLUMN IF NOT EXISTS employees_working_today integer DEFAULT 0;

