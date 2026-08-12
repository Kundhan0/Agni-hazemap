/*
# Store camera cloud stream URLs

Adds an optional cloud URL to each camera configured for a workspace.
*/

ALTER TABLE cameras
ADD COLUMN IF NOT EXISTS cloud_url text;
