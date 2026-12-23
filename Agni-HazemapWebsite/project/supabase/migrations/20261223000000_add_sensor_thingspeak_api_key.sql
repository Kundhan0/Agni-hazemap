/*
# Store ThingSpeak Channel ID and API key on sensors

Adds optional ThingSpeak Channel ID and Read API key columns to each sensor
configured for a workspace so Data Operator can display live sensor readings.
*/

ALTER TABLE sensors
ADD COLUMN IF NOT EXISTS thingspeak_channel_id text,
ADD COLUMN IF NOT EXISTS thingspeak_api_key text;
