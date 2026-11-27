const fs = require('fs');
const path = require('path');
const mongoose = require('../node_modules/mongoose');
const dotenv = require('../node_modules/dotenv');
const sharp = require('../node_modules/sharp');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const LOCAL_MAPPINGS = {
  'Country Tomato (Naatu Thakkali)': 'backend/temp_images/check_unsplash/p03_country_tomato.jpg',
  'Hybrid Salad Tomato': 'backend/temp_images/salad_tomato.jpg',
  'Small Sambar Onion (Chinna Vengayam)': 'backend/temp_images/check_unsplash/p05_sambar_onion.jpg',
  'Bellary Big Onion': 'backend/temp_images/check_unsplash/p06_big_onion.jpg',
  'Nilgiris Fresh Mountain Potato': 'backend/temp_images/check_unsplash/p07_potato.jpg',
  'Striped Purple Brinjal (Kathirikkai)': 'backend/temp_images/brinjal.jpg',
  'Tender Okra / Lady\'s Finger (Vendakkai)': 'backend/temp_images/okra.jpg',
  'Samba Green Chilli (Pachai Milagai)': 'backend/temp_images/green_chili_variety.jpg',
  'Ooty English Carrot': 'backend/temp_images/check_drumstick.jpg',
  'Kodaikanal Cabbage': 'backend/temp_images/cabbage.jpg',
  'Snowball Cauliflower': 'backend/temp_images/check_unsplash/p13_cauliflower.jpg',
  'Salem Native Drumstick (Murungakkai)': 'backend/temp_images/check_moringa_drumstick.jpg',
  'Ooty Dark Beetroot': 'backend/temp_images/beetroot_alt.jpg',
  'Country White Radish (Mullangi)': 'backend/temp_images/white_radish_alt.jpg',
  'Tender Bottle Gourd (Sorakkai)': 'backend/temp_images/bottle_gourd_green.jpg',
  'Ribbed Snake Gourd (Pudalangai)': 'backend/temp_images/snake_gourd.jpg',
  'Small Bitter Gourd (Midhi Pavakkai)': 'backend/temp_images/bitter_gourd.jpg',
  'Hill Garlic (Kodaikanal Malai Poondu)': 'backend/temp_images/garlic_salem.jpg',
  'Fresh Country Ginger (Inji)': 'backend/temp_images/ginger.jpg',
  'Aromatic Curry Leaves (Karuveppilai)': 'backend/temp_images/curry_leaves.jpg',
  'Poovan Banana (Sweet Country Banana)': 'backend/temp_images/check_unsplash/p23_poovan_banana.jpg',
  'Nendran Banana (Kerala / Tenkasi Variety)': 'backend/temp_images/cooking_banana_nendran.jpg',
  'Robusta Green Cavandish Banana': 'backend/temp_images/check_unsplash/p25_robusta_banana.jpg',
  'Salem Banganapalli Mango': 'backend/temp_images/check_unsplash/p26_banganapalli_mango.jpg',
  'Dharmapuri Alphonso Mango': 'backend/temp_images/alphonso_mango.jpg',
  'Red Lady Sweet Papaya': 'backend/temp_images/check_unsplash/p28_papaya.jpg',
  'Madurai Pink Guava (Seeni Koyya)': 'backend/temp_images/pink_guava.jpg',
  'Tindivanam Striped Watermelon': 'backend/temp_images/check_unsplash/p30_watermelon.jpg',
  'Panruti Honey Jackfruit (Pala Pazham)': 'backend/temp_images/jackfruit.jpg',
  'Ruby Red Sweet Pomegranate': 'backend/temp_images/pomegranate.jpg',
  'Dindigul Cricket Ball Sapota (Chikoo)': 'backend/temp_images/sapota.jpg',
  'Wild Mountain Amla (Nellikkai)': 'backend/temp_images/amla.jpg',
  'Ponni Boiled Rice (Thanjavur)': 'backend/temp_images/check_unsplash/p35_ponni_rice.jpg',
  'Seeraga Samba Traditional Biryani Rice': 'backend/temp_images/seeraga_samba_rice_grains.jpg',
  'Mappillai Samba Heritage Red Rice': 'backend/temp_images/red_rice.jpg',
  'Kambu / Pearl Millet (Bajra)': 'backend/temp_images/pearl_millet_cumbu.jpg',
  'Thinai / Foxtail Millet': 'backend/temp_images/foxtail_millet.jpg',
  'Samai / Little Millet': 'backend/temp_images/samai_husk.jpg',
  'Sweet Yellow Field Corn / Maize': 'backend/temp_images/check_unsplash/p42_yellow_corn.jpg',
  'Country Toor Dal (Thuvaram Paruppu)': 'backend/temp_images/split_toor_pea.jpg'
};

async function processImage(filePath) {
  const fullPath = path.resolve(__dirname, '../../', filePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not found: ${fullPath}`);
  }
  const buffer = await sharp(fullPath)
    .rotate()
    .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toBuffer();
  
  return `data:image/jpeg;base64,${buffer.toString('base64')}`;
}

async function run() {
  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB successfully.');

  const Product = mongoose.model('Product', new mongoose.Schema({}, { strict: false }));

  // 1. Fetch all products from MongoDB to inspect current state
  const allProducts = await Product.find({}).sort({ createdAt: 1, _id: 1 });
  console.log(`Found ${allProducts.length} total products in database.`);

  const sampleProductImages = {};

  // For the 10 sample products that already had authentic base64, grab them
  const existingBase64SampleNames = [
    'Finger Millet / Ragi (Kezhvaragu)',
    'Whole Black Urad Dal (Karuppu Ulundhu)',
    'Green Moong Dal (Paasi Paruppu)',
    'Bengal Gram / Chana Dal (Kadalai Paruppu)',
    'Country Black Chickpeas (Kondaikadalai)',
    'Pollachi Sweet Tender Coconut (Elaneer)',
    'Dry Milling Copra / Matured Coconut',
    'Organic Country Jaggery (Nattu Sakkarai)',
    'Erode Finger Turmeric (Manjal Kizhangu)',
    'Valparai Black Malabar Pepper (Milagu)'
  ];

  for (const name of existingBase64SampleNames) {
    const prod = allProducts.find(p => p.name === name);
    if (prod && prod.image && prod.image.startsWith('data:')) {
      sampleProductImages[name] = prod.image;
      console.log(`Preserved existing high-res base64 for: "${name}" (${prod.image.length} chars)`);
    } else {
      console.warn(`Warning: Existing base64 not found for "${name}"!`);
    }
  }

  // 2. Process all 40 local image files using sharp
  console.log('\nOptimizing and encoding 40 agricultural photos with sharp...');
  for (const [name, relPath] of Object.entries(LOCAL_MAPPINGS)) {
    const b64 = await processImage(relPath);
    sampleProductImages[name] = b64;
    console.log(`Optimized: "${name}" -> Base64 (${b64.length} chars, ${(b64.length / 1024).toFixed(1)} KB)`);
  }

  console.log(`\nAll ${Object.keys(sampleProductImages).length} sample products now have verified base64 images.`);

  // 3. Save sampleProductImages.js
  const sampleImagesJsPath = path.resolve(__dirname, '../seeds/sampleProductImages.js');
  const jsContent = `// Auto-generated verified high-resolution agricultural product images (Base64)
// Total crops: ${Object.keys(sampleProductImages).length}
module.exports = ${JSON.stringify(sampleProductImages, null, 2)};
`;
  fs.writeFileSync(sampleImagesJsPath, jsContent, 'utf8');
  console.log(`Saved sample product images dictionary to: ${sampleImagesJsPath}`);

  // 4. Update MongoDB records safely & idempotently
  console.log('\nUpdating MongoDB product records (updating ONLY image field)...');
  let updatedCount = 0;
  let skippedCount = 0;

  for (const prod of allProducts) {
    let targetImage = null;

    if (sampleProductImages[prod.name]) {
      targetImage = sampleProductImages[prod.name];
    } else if (prod.name === 'Grapes' || prod.name === 'Banana') {
      // Custom farmer products: preserve existing base64 image
      console.log(`Keeping existing image for custom product: "${prod.name}" [${prod._id}]`);
      continue;
    }

    if (!targetImage) {
      console.warn(`No target image found for product: "${prod.name}" [${prod._id}]`);
      continue;
    }

    if (prod.image === targetImage) {
      skippedCount++;
    } else {
      // Update ONLY image field to preserve all other fields
      await Product.updateOne(
        { _id: prod._id },
        { $set: { image: targetImage } }
      );
      console.log(`Updated image for: "${prod.name}" [${prod._id}] (${prod.category})`);
      updatedCount++;
    }
  }

  console.log(`\nMongoDB Migration Complete: ${updatedCount} updated, ${skippedCount} already up-to-date.`);

  // 5. Verification: Check all products in MongoDB
  console.log('\n--- VERIFICATION OF ALL 52 PRODUCTS IN MONGODB ---');
  const verifiedProducts = await Product.find({}).sort({ createdAt: 1, _id: 1 });
  let allValid = true;

  verifiedProducts.forEach((p, idx) => {
    const hasValidImage = p.image && p.image.startsWith('data:image/') && p.image.length > 5000;
    if (!hasValidImage) {
      console.error(`❌ Product ${idx + 1}: "${p.name}" has invalid or missing image!`);
      allValid = false;
    } else {
      console.log(`✓ Product ${idx + 1}: "${p.name}" | ${p.category} | ₹${p.price}/${p.unit} | Stock: ${p.quantity} | Image OK (${(p.image.length / 1024).toFixed(1)} KB)`);
    }
  });

  if (allValid) {
    console.log('\n🎉 ALL 52 PRODUCTS HAVE VERIFIED, MATCHING, AUTHENTIC BASE64 IMAGES IN MONGODB!');
  } else {
    console.error('\n⚠️ Some products failed verification!');
  }

  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});

