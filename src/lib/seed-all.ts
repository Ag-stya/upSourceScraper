import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const MONGODB_URI = process.env.MONGODB_URI!;
const UserSchema = new mongoose.Schema({
  name: String, email: { type: String, unique: true, lowercase: true },
  password: String, role: { type: String, default: 'recruiter' },
  isActive: { type: Boolean, default: true }, lastLogin: Date,
  avatar: String, phone: String, department: String,
}, { timestamps: true });

const users = [
  { role: 'admin', email: 'dilip@posterity.in', password: 'Dilip@posterity', name: 'Dilip' },
  { role: 'admin', email: 'charles@posterity.in', password: 'Charles@posterity', name: 'Charles' },
  { role: 'admin', email: 'sorabh@posterity.in', password: 'Sorab@posterity', name: 'Sorabh' },
  { role: 'admin', email: 'deepa@posterity.in', password: 'Deepa@posterity', name: 'Deepa' },
  { role: 'admin', email: 'manpreet@posterity.in', password: 'Manpreet@posterity', name: 'Manpreet' },
  { role: 'admin', email: 'kaamini@posterity.in', password: 'Kaamini@posterity', name: 'Kaamini' },
  { role: 'admin', email: 'manoj@posterity.in', password: 'Manoj@posterity', name: 'Manoj' },
  { role: 'recruiter', email: 'srishty@posterity.in', password: 'Srishty@posterity', name: 'Srishty' },
  { role: 'recruiter', email: 'data@posterity.in', password: 'Mukesh@posterity', name: 'Mukesh' },
  { role: 'recruiter', email: 'pratiksha@posterity.in', password: 'Pratiksha@posterity', name: 'Pratiksha' },
  { role: 'recruiter', email: 'pulkit@posterity.in', password: 'Pulkit@posterity', name: 'Pulkit' },
  { role: 'recruiter', email: 'vishal@posterity.in', password: 'Vishal@posterity', name: 'Vishal' },
  { role: 'recruiter', email: 'shubham@posterity.in', password: 'Shubham@posterity', name: 'Shubham' },
  { role: 'recruiter', email: 'sparsh@posterity.in', password: 'Sparsh@posterity', name: 'Sparsh' },
  { role: 'recruiter', email: 'vanshika@posterity.in', password: 'Vanshika@posterity', name: 'Vanshika' },
  { role: 'recruiter', email: 'rhea@posterity.in', password: 'Rhea@posterity', name: 'Rhea' },
  { role: 'recruiter', email: 'lovejeet.kaur@posterity.in', password: 'Lovejeet@posterity', name: 'Lovejeet Kaur' },
  { role: 'recruiter', email: 'tanvi@posterity.in', password: 'Tanvi@posterity', name: 'Tanvi' },
  { role: 'recruiter', email: 'tushar@posterity.in', password: 'Tushar@posterity', name: 'Tushar' },
  { role: 'recruiter', email: 'bhawana@posterity.in', password: 'Bhavana@posterity', name: 'Bhawana' },
  { role: 'recruiter', email: 'nomaan@posterity.in', password: 'Nomaan@posterity', name: 'Nomaan' },
  { role: 'recruiter', email: 'sahil.sharma@posterity.in', password: 'Sahil@posterity', name: 'Sahil Sharma' },
  { role: 'recruiter', email: 'ishita.nayal@posterity.in', password: 'Ishita@posterity', name: 'Ishita Nayal' },
  { role: 'recruiter', email: 'suchitra@posterity.in', password: 'Suchitra@posterity', name: 'Suchitra' },
  { role: 'recruiter', email: 'khushi@posterity.in', password: 'Khushi@posterity', name: 'Khushi' },
  { role: 'recruiter', email: 'karan.guduru@posterity.in', password: 'Karan@posterity', name: 'Karan Guduru' },
  { role: 'recruiter', email: 'khadijah@posterity.in', password: 'Khadijah@posterity', name: 'Khadijah' },
  { role: 'recruiter', email: 'sneha@posterity.in', password: 'Sneha@posterity', name: 'Sneha' },
  { role: 'recruiter', email: 'ayushi.srivastava@posterity.in', password: 'Ayushi@posterity', name: 'Ayushi Srivastava' },
  { role: 'recruiter', email: 'tushank@posterity.in', password: 'Tushank@posterity', name: 'Tushank Mishra' },
  { role: 'recruiter', email: 'aryan@posterity.in', password: 'Aryan@posterity', name: 'Aryan' },
  { role: 'recruiter', email: 'ankit@posterity.in', password: 'Ankit@posterity', name: 'Ankit' },
  { role: 'recruiter', email: 'rasleen@posterity.in', password: 'Rasleen@posterity', name: 'Rasleen' },
  { role: 'recruiter', email: 'rakshit@posterity.in', password: 'Rakshit@posterity', name: 'Rakshit' },
  { role: 'recruiter', email: 'shreya@posterity.in', password: 'Shreya@posterity', name: 'Shreya' },
  { role: 'recruiter', email: 'srishti.verma@posterity.in', password: 'Srishti@posterity', name: 'Srishti Verma' },
  { role: 'recruiter', email: 'srishti.bhakuni@posterity.in', password: 'Srishti@posterity', name: 'Srishti Bhakuni' },
  { role: 'recruiter', email: 'sarthak.rustagi@posterity.in', password: 'Sarthak@posterity', name: 'Sarthak Rustagi' },
  { role: 'recruiter', email: 'misha@posterity.in', password: 'Misha@posterity', name: 'Misha' },
  { role: 'recruiter', email: 'sneha.paliwal@posterity.in', password: 'Sneha@posterity', name: 'Sneha Paliwal' },
  { role: 'recruiter', email: 'sirshty.ghildiyal@posterity.in', password: 'Sirshty@posterity', name: 'Sirshty Ghildiyal' },
  { role: 'recruiter', email: 'kartikey@posterity.in', password: 'Kartikey@posterity', name: 'Kartikey' },
  { role: 'recruiter', email: 'jasleen@posterity.in', password: 'Jasleen@posterity', name: 'Jasleen' },
  { role: 'recruiter', email: 'tavleen@posterity.in', password: 'Tavleen@posterity', name: 'Tavleen' },
  { role: 'recruiter', email: 'aryavrat@posterity.in', password: 'Aryavrat@posterity', name: 'Aryavrat' },
  { role: 'recruiter', email: 'utkarsh.mishra@posterity.in', password: 'Utkarsh@posterity', name: 'Utkarsh Mishra' },
  { role: 'recruiter', email: 'rishabh.sharma@posterity.in', password: 'Rishabh@posterity', name: 'Rishabh Sharma' },
  { role: 'recruiter', email: 'mehak.nangia@posterity.in', password: 'Mehak@posterity', name: 'Mehak Nangia' },
  { role: 'recruiter', email: 'ishika.singh@posterity.in', password: 'Ishika@posterity', name: 'Ishika Singh' },
  { role: 'recruiter', email: 'kushagra.jain@posterity.in', password: 'Kushagra@posterity', name: 'Kushagra Jain' },
  { role: 'recruiter', email: 'ankita.verma@posterity.in', password: 'Ankita@posterity', name: 'Ankita Verma' },
  { role: 'recruiter', email: 'khyati@posterity.in', password: 'Khyati@posterity', name: 'Khyati' },
  { role: 'recruiter', email: 'khushi.garg@posterity.in', password: 'Khushi@posterity', name: 'Khushi Garg' },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');
  const User = mongoose.models.User || mongoose.model('User', UserSchema);

  let created = 0, skipped = 0, updated = 0;
  for (const u of users) {
    const existing = await User.findOne({ email: u.email.toLowerCase() });
    if (existing) {
      // Update role if different
      if (existing.role !== u.role) {
        await User.updateOne({ _id: existing._id }, { role: u.role, name: u.name });
        updated++;
        console.log(`  🔄 Updated ${u.email} → ${u.role}`);
      } else {
        skipped++;
        console.log(`  ⏭️  Skipped ${u.email} (exists)`);
      }
      continue;
    }
    const hash = await bcrypt.hash(u.password, 12);
    await User.create({ name: u.name, email: u.email.toLowerCase(), password: hash, role: u.role, isActive: true });
    created++;
    console.log(`  ✅ Created ${u.email} (${u.role})`);
  }

  console.log(`\n🎉 Done! Created: ${created}, Skipped: ${skipped}, Updated: ${updated}`);
  console.log(`   Total users in DB: ${await User.countDocuments()}`);
  await mongoose.disconnect();
  process.exit(0);
}
seed().catch(e => { console.error('❌', e); process.exit(1); });
