-- Network, camp drives, appointments, request partial fulfillment, user eligibility fields
-- Run after 001–003. Safe to re-run with IF NOT EXISTS / checks where applicable.

-- Hospital networks
CREATE TABLE IF NOT EXISTS hospital_networks (
  network_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Users: eligibility + network (hospital org)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS weight_kg DECIMAL(5, 2),
  ADD COLUMN IF NOT EXISTS network_id UUID REFERENCES hospital_networks(network_id) ON DELETE SET NULL;

-- Storage sites in same network
ALTER TABLE hospitals
  ADD COLUMN IF NOT EXISTS network_id UUID REFERENCES hospital_networks(network_id) ON DELETE SET NULL;

-- Requests: partial fulfillment
ALTER TABLE requests
  ADD COLUMN IF NOT EXISTS units_fulfilled INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fulfilled_by_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL;

-- Expand status to include 'partial'
ALTER TABLE requests DROP CONSTRAINT IF EXISTS requests_status_check;
ALTER TABLE requests
  ADD CONSTRAINT requests_status_check
  CHECK (status IN ('pending', 'partial', 'fulfilled', 'cancelled'));

-- Camp drives
CREATE TABLE IF NOT EXISTS camp_drives (
  camp_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  network_id UUID REFERENCES hospital_networks(network_id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  address TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  start_at TIMESTAMP NOT NULL,
  end_at TIMESTAMP NOT NULL,
  host_hospital_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  max_donors INTEGER,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_camp_drives_time ON camp_drives(start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_camp_drives_host ON camp_drives(host_hospital_user_id);

-- Appointment slots (hospital org user_id)
CREATE TABLE IF NOT EXISTS appointment_slots (
  slot_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  start_at TIMESTAMP NOT NULL,
  end_at TIMESTAMP NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 1 CHECK (capacity > 0),
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointment_slots_hospital_time ON appointment_slots(hospital_user_id, start_at);

-- Donor bookings
CREATE TABLE IF NOT EXISTS donation_appointments (
  appointment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  donor_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  slot_id UUID NOT NULL REFERENCES appointment_slots(slot_id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT donation_appointments_donor_slot_unique UNIQUE (donor_id, slot_id)
);

CREATE INDEX IF NOT EXISTS idx_donation_appointments_donor ON donation_appointments(donor_id);
CREATE INDEX IF NOT EXISTS idx_donation_appointments_slot ON donation_appointments(slot_id);
