const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'blood_bank_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || ''
});

// Correct password hash for 'password123'
const CORRECT_HASH = '$2b$10$4ij80m8tTT7UiHW2PZNIQOXrdq6P8H74ZZuDVTtRdMih97sBj6qqy';

const demoUsers = [
  'rajesh@example.in',
  'priya@example.in',
  'amit@example.in',
  'sneha@example.in',
  'aiims.dehradun@example.in',
  'admin@example.in'
];

async function fixPasswords() {
  const client = await pool.connect();
  try {
    console.log('✓ Database connection established.');

    // Update password hashes
    const result = await client.query(`
      UPDATE users 
      SET password_hash = $1, updated_at = NOW()
      WHERE email = ANY($2)
    `, [CORRECT_HASH, demoUsers]);

    console.log(`✓ Updated password hashes for ${result.rowCount} user(s).`);

    // Verify users exist
    const usersResult = await client.query(`
      SELECT email, name, role, account_status 
      FROM users 
      WHERE email = ANY($1)
      ORDER BY email
    `, [demoUsers]);
    
    const users = usersResult.rows;

    console.log('\n✓ Verified users:');
    users.forEach(user => {
      console.log(`  - ${user.email} (${user.name}) - ${user.role} - ${user.account_status}`);
    });

    if (users.length === 0) {
      console.log('\n⚠ No users found. You may need to run the seed file first:');
      console.log('  psql -U gaurav -d blood_bank_db -f database/seeds/sample_data.sql');
    }

    console.log('\n✓ Password fix complete! You can now login with password: password123');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error:', error.message);
    process.exit(1);
  }
}

fixPasswords();

