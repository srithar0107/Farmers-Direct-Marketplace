const mongoose = require('../node_modules/mongoose');
const dotenv = require('../node_modules/dotenv');
dotenv.config({ path: __dirname + '/../.env' });

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const Product = mongoose.model('Product', new mongoose.Schema({}, { strict: false }));
  const prods = await Product.find({}).sort({ createdAt: 1, _id: 1 });
  console.log('Total products:', prods.length);
  prods.forEach((p, i) => {
    const img = p.image || '';
    const isB64 = img.startsWith('data:');
    const preview = isB64 ? 'base64 (' + img.length + ' chars)' : img.slice(0, 70);
    console.log(`${i + 1}. [${p._id}] "${p.name}" (${p.category}) -> ${preview}`);
  });
  await mongoose.disconnect();
}
check().catch(console.error);

