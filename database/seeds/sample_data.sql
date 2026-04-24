-- Password for all demo accounts: password123
-- Hash: $2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy

-- Demo Users (Donors)
INSERT INTO users (
  user_id, name, email, phone, password_hash, blood_group, latitude, longitude,
  last_donation_date, donation_count, role, account_status, created_at, updated_at
) VALUES 
  -- Frequent donor (O+)
  (uuid_generate_v4(), 'Rajesh Kumar', 'rajesh@example.in', '9000000001', '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy', 'O+', 30.3165, 78.0322, '2024-12-01', 5, 'donor', 'active', NOW(), NOW()),
  -- Regular donor (A+)
  (uuid_generate_v4(), 'Priya Sharma', 'priya@example.in', '9000000002', '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy', 'A+', 30.3200, 78.0400, '2024-11-20', 3, 'donor', 'active', NOW(), NOW()),
  -- New donor (B+)
  (uuid_generate_v4(), 'Amit Singh', 'amit@example.in', '9000000003', '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy', 'B+', 30.3100, 78.0300, '2024-10-15', 1, 'donor', 'active', NOW(), NOW()),
  -- Frequent donor (AB+)
  (uuid_generate_v4(), 'Sneha Patel', 'sneha@example.in', '9000000004', '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy', 'AB+', 30.3250, 78.0450, '2024-11-25', 4, 'donor', 'active', NOW(), NOW()),
  -- Hospital user
  (uuid_generate_v4(), 'AIIMS Dehradun Admin', 'aiims.dehradun@example.in', '9000000005', '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy', NULL, 30.3165, 78.0322, NULL, 0, 'hospital', 'active', NOW(), NOW()),
  -- Admin user
  (uuid_generate_v4(), 'System Admin', 'admin@example.in', '9000000006', '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy', NULL, 30.3165, 78.0322, NULL, 0, 'admin', 'active', NOW(), NOW())
ON CONFLICT (email) DO UPDATE SET
  password_hash = EXCLUDED.password_hash,
  name = EXCLUDED.name,
  phone = EXCLUDED.phone,
  blood_group = EXCLUDED.blood_group,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  last_donation_date = EXCLUDED.last_donation_date,
  donation_count = EXCLUDED.donation_count,
  role = EXCLUDED.role,
  account_status = EXCLUDED.account_status,
  updated_at = NOW();

-- Hospital record
INSERT INTO hospitals (hospital_id, hospital_name, address, latitude, longitude, contact_person, phone_number, capacity, created_at, updated_at)
SELECT 
  uuid_generate_v4(), 
  'AIIMS Dehradun', 
  'Dehradun, Uttarakhand', 
  30.3165, 
  78.0322, 
  'Dr. Admin', 
  '01352600000', 
  500, 
  NOW(), 
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE hospital_name = 'AIIMS Dehradun');

-- Sample Blood Inventory (get hospital_id first)
DO $$
DECLARE
  hospital_uuid UUID;
  donor1_uuid UUID;
  donor2_uuid UUID;
  donor3_uuid UUID;
BEGIN
  SELECT hospital_id INTO hospital_uuid FROM hospitals WHERE hospital_name = 'AIIMS Dehradun' LIMIT 1;
  SELECT user_id INTO donor1_uuid FROM users WHERE email = 'rajesh@example.in' LIMIT 1;
  SELECT user_id INTO donor2_uuid FROM users WHERE email = 'priya@example.in' LIMIT 1;
  SELECT user_id INTO donor3_uuid FROM users WHERE email = 'sneha@example.in' LIMIT 1;

  -- Add some blood inventory (only if hospital exists)
  IF hospital_uuid IS NOT NULL THEN
    INSERT INTO blood_inventory (unit_id, blood_type, collection_date, expiration_date, storage_location_id, donor_id, status, created_at)
    VALUES 
      (uuid_generate_v4(), 'O+', '2024-12-01', '2025-01-12', hospital_uuid, donor1_uuid, 'available', NOW()),
      (uuid_generate_v4(), 'O+', '2024-11-28', '2025-01-09', hospital_uuid, donor1_uuid, 'available', NOW()),
      (uuid_generate_v4(), 'A+', '2024-11-20', '2025-01-01', hospital_uuid, donor2_uuid, 'available', NOW()),
      (uuid_generate_v4(), 'A+', '2024-11-15', '2024-12-27', hospital_uuid, donor2_uuid, 'available', NOW()),
      (uuid_generate_v4(), 'AB+', '2024-11-25', '2025-01-06', hospital_uuid, donor3_uuid, 'available', NOW()),
      (uuid_generate_v4(), 'B+', '2024-10-15', '2024-11-26', hospital_uuid, NULL, 'expired', NOW())
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- Sample Blood Requests
DO $$
DECLARE
  hospital_user_uuid UUID;
  donor1_uuid UUID;
  donor2_uuid UUID;
BEGIN
  -- Get hospital user's user_id (not hospital_id)
  SELECT user_id INTO hospital_user_uuid FROM users WHERE email = 'aiims.dehradun@example.in' LIMIT 1;
  SELECT user_id INTO donor1_uuid FROM users WHERE email = 'rajesh@example.in' LIMIT 1;
  SELECT user_id INTO donor2_uuid FROM users WHERE email = 'priya@example.in' LIMIT 1;

  -- Only insert if hospital user exists
  IF hospital_user_uuid IS NOT NULL THEN
    INSERT INTO requests (request_id, hospital_id, blood_type_needed, units_required, urgency_level, status, requester_id, created_at)
    VALUES
      (uuid_generate_v4(), hospital_user_uuid, 'O+', 2, 'high', 'pending', donor1_uuid, NOW() - INTERVAL '2 hours'),
      (uuid_generate_v4(), hospital_user_uuid, 'A+', 1, 'critical', 'pending', donor2_uuid, NOW() - INTERVAL '1 hour'),
      (uuid_generate_v4(), hospital_user_uuid, 'B+', 3, 'medium', 'pending', NULL, NOW() - INTERVAL '5 hours')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- Extended features: requires migration 004_extended_features.sql (hospital_networks, units_fulfilled, camp_drives, appointment_slots, etc.)
DO $$
DECLARE
  nid UUID;
  h_aiims UUID;
BEGIN
  INSERT INTO hospital_networks (name, created_at, updated_at)
  SELECT 'Uttarakhand Blood Network', NOW(), NOW()
  WHERE NOT EXISTS (SELECT 1 FROM hospital_networks WHERE name = 'Uttarakhand Blood Network');

  SELECT network_id INTO nid FROM hospital_networks WHERE name = 'Uttarakhand Blood Network' LIMIT 1;
  IF nid IS NULL THEN
    RAISE NOTICE 'hospital_networks missing; run migration 004 first.';
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'network_id'
  ) THEN
    RAISE NOTICE 'Skipping network/eligibility seed: run database/migrations/004_extended_features.sql first.';
    RETURN;
  END IF;

  UPDATE users SET
    network_id = nid,
    date_of_birth = COALESCE(date_of_birth, CASE email
      WHEN 'rajesh@example.in' THEN '1990-01-10'::date
      WHEN 'priya@example.in' THEN '1998-05-20'::date
      WHEN 'amit@example.in' THEN '2000-11-12'::date
      WHEN 'sneha@example.in' THEN '1995-08-01'::date
      ELSE date_of_birth
    END),
    weight_kg = COALESCE(weight_kg, CASE email
      WHEN 'rajesh@example.in' THEN 72
      WHEN 'priya@example.in' THEN 58
      WHEN 'amit@example.in' THEN 64
      WHEN 'sneha@example.in' THEN 60
      ELSE weight_kg
    END)
  WHERE email IN ('rajesh@example.in', 'priya@example.in', 'amit@example.in', 'sneha@example.in', 'aiims.dehradun@example.in');

  UPDATE users SET network_id = nid WHERE email = 'aiims.dehradun@example.in';
  UPDATE hospitals SET network_id = nid WHERE hospital_name = 'AIIMS Dehradun';

  INSERT INTO users (
    name, email, phone, password_hash, blood_group, latitude, longitude,
    last_donation_date, donation_count, role, account_status, network_id, created_at, updated_at
  ) VALUES (
    'Max Hospital Admin', 'max.dehradun@example.in', '9000000007', '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy', NULL, 30.33, 78.05, NULL, 0, 'hospital', 'active', nid, NOW(), NOW()
  )
  ON CONFLICT (email) DO UPDATE SET
    network_id = EXCLUDED.network_id,
    name = EXCLUDED.name,
    phone = EXCLUDED.phone,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    password_hash = EXCLUDED.password_hash,
    updated_at = NOW();

  SELECT user_id INTO h_aiims FROM users WHERE email = 'aiims.dehradun@example.in' LIMIT 1;

  IF NOT EXISTS (SELECT 1 FROM hospitals WHERE hospital_name = 'Max Hospital Blood Centre') THEN
    INSERT INTO hospitals (hospital_id, hospital_name, address, latitude, longitude, contact_person, phone_number, capacity, network_id, created_at, updated_at)
    VALUES (uuid_generate_v4(), 'Max Hospital Blood Centre', 'Clement Town, Dehradun', 30.33, 78.05, 'Reception', '01350000007', 200, nid, NOW(), NOW());
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'camp_drives') THEN
    IF h_aiims IS NOT NULL AND NOT EXISTS (SELECT 1 FROM camp_drives WHERE name = 'Spring Donation Camp') THEN
      INSERT INTO camp_drives (name, address, latitude, longitude, start_at, end_at, host_hospital_user_id, network_id, max_donors, created_at, updated_at)
      VALUES (
        'Spring Donation Camp', 'Rispana, Dehradun', 30.3180, 78.0400,
        (NOW() - INTERVAL '1 day'), (NOW() + INTERVAL '60 days'),
        h_aiims, nid, 150, NOW(), NOW()
      );
    END IF;
    IF h_aiims IS NOT NULL AND NOT EXISTS (SELECT 1 FROM appointment_slots WHERE hospital_user_id = h_aiims) THEN
      INSERT INTO appointment_slots (hospital_user_id, start_at, end_at, capacity, booked_count, created_at, updated_at)
      VALUES
        (h_aiims, (NOW() + INTERVAL '1 day'), (NOW() + INTERVAL '1 day' + INTERVAL '3 hours'), 6, 0, NOW(), NOW()),
        (h_aiims, (NOW() + INTERVAL '2 day'), (NOW() + INTERVAL '2 day' + INTERVAL '3 hours'), 6, 0, NOW(), NOW());
    END IF;
  END IF;
END $$;

