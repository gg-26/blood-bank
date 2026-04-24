-- Quick reseed script
-- Run this to clear and reseed the database

-- Truncate all tables (in correct order due to foreign keys)
TRUNCATE TABLE requests CASCADE;
TRUNCATE TABLE blood_inventory CASCADE;
TRUNCATE TABLE hospitals CASCADE;
TRUNCATE TABLE users CASCADE;

-- Now run the seed data
\i seeds/sample_data.sql

