#!/bin/bash

# Reseed database script
# This script will truncate tables and re-insert sample data

DB_NAME=${DB_NAME:-blood_bank_db}
DB_USER=${DB_USER:-postgres}
DB_HOST=${DB_HOST:-localhost}

echo "Reseeding database: $DB_NAME"
echo "This will DELETE all existing data!"
read -p "Are you sure? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "Cancelled."
    exit 1
fi

echo "Truncating tables..."
psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" <<EOF
TRUNCATE TABLE requests CASCADE;
TRUNCATE TABLE blood_inventory CASCADE;
TRUNCATE TABLE hospitals CASCADE;
TRUNCATE TABLE users CASCADE;
EOF

echo "Running seed file..."
psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -f "$(dirname "$0")/seeds/sample_data.sql"

echo "Done! Database has been reseeded."

