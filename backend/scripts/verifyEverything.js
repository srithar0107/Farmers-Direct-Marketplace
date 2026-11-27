const mongoose = require('../node_modules/mongoose');
const dotenv = require('../node_modules/dotenv');
dotenv.config({ path: __dirname + '/../.env' });

async function verify() {
  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected.');

  const Product = require('../models/Product');
  const { seed50Products } = require('../seeds/seed50Products');

  console.log('\n--- 1. AUDITING ALL MONGODB PRODUCTS ---');
  const prods = await Product.find({})
    .select('name category price quantity unit isSample image')
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  console.log(`Total products in database: ${prods.length}`);

  let validCount = 0;
  let invalidCount = 0;

  for (let i = 0; i < prods.length; i++) {
    const p = prods[i];
    const isB64 = p.image && p.image.startsWith('data:image/');
    const imgLen = (p.image || '').length;

    if (!p.image || imgLen < 1000) {
      console.error(`❌ [${i + 1}] "${p.name}" has invalid or missing image!`);
      invalidCount++;
    } else {
      validCount++;
      const kb = (imgLen / 1024).toFixed(1);
      const sampleTag = p.isSample ? '[Sample]' : '[Custom]';
      console.log(`✓ [${String(i + 1).padStart(2, ' ')}] ${sampleTag} "${p.name}" | ${p.category} | ₹${p.price}/${p.unit} | Stock: ${p.quantity} | Image: ${kb} KB base64`);
    }
  }

  console.log(`\nAudit Summary: ${validCount} valid authentic images, ${invalidCount} invalid.`);

  console.log('\n--- 2. SIMULATING BACKEND RESTART & IDEMPOTENT SEED ---');
  await seed50Products();

  const prodsAfter = await Product.find({})
    .select('name category price quantity unit isSample image')
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  console.log(`Total products after seed check: ${prodsAfter.length} (Expected: 52)`);

  let unchanged = true;
  for (let i = 0; i < prods.length; i++) {
    const before = prods[i];
    const after = prodsAfter.find(p => p._id.toString() === before._id.toString());
    if (!after) {
      console.error(`❌ Product "${before.name}" was lost!`);
      unchanged = false;
    } else if (after.image !== before.image) {
      console.error(`❌ Product "${before.name}" image changed after restart!`);
      unchanged = false;
    } else if (after.price !== before.price || after.quantity !== before.quantity) {
      console.error(`❌ Product "${before.name}" price or quantity changed!`);
      unchanged = false;
    }
  }

  if (unchanged && prodsAfter.length === 52) {
    console.log('✅ RESTART SAFETY VERIFIED: All 52 products, images, prices, and stock remain 100% intact and uncorrupted after restart.');
  } else {
    console.error('❌ RESTART SAFETY FAILED!');
  }

  await mongoose.disconnect();
}

verify().catch(console.error);
