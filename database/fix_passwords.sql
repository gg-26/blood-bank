-- Quick fix: Update password hashes for all demo users
-- Password: password123
-- Hash: $2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy

UPDATE users 
SET password_hash = '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy',
    updated_at = NOW()
WHERE email IN (
  'rajesh@example.in',
  'priya@example.in',
  'amit@example.in',
  'sneha@example.in',
  'aiims.dehradun@example.in',
  'admin@example.in'
);

-- Verify the update
SELECT email, name, role, account_status FROM users 
WHERE email IN (
  'rajesh@example.in',
  'priya@example.in',
  'amit@example.in',
  'sneha@example.in',
  'aiims.dehradun@example.in',
  'admin@example.in'
);

