/**
 * UpSource — Database Seed Script
 * Creates the first admin user.
 * 
 * Usage: npm run seed
 * (requires MONGODB_URI in .env.local)
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

// Load env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI not set in .env.local');
  process.exit(1);
}

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: String,
  role: { type: String, enum: ['admin', 'recruiter'], default: 'recruiter' },
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
}, { timestamps: true });

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI!);
    console.log('✅ Connected to MongoDB');

    const User = mongoose.models.User || mongoose.model('User', UserSchema);

    const email = (process.env.ADMIN_EMAIL || 'admin@posterity.in').toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
    const name = process.env.ADMIN_NAME || 'Admin';

    // Check if admin already exists
    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`⚡ Admin user already exists: ${email}`);
      console.log('   To reset password, delete the user from MongoDB and re-run seed.');
      await mongoose.disconnect();
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
      isActive: true,
    });

    console.log(`✅ Admin user created successfully!`);
    console.log(`   Email:    ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Role:     admin`);
    console.log('');
    console.log('⚠️  Change the password after first login!');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err: any) {
    console.error('❌ Seed failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
