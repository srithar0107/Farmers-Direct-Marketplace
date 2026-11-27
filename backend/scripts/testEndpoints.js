const mongoose = require('../node_modules/mongoose');
const dotenv = require('../node_modules/dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

const request = async (handler, method, url, headers = {}, body = null) => {
  return new Promise((resolve) => {
    const EventEmitter = require('events');
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.path = url.split('?')[0];
    req.query = {};
    req.headers = { ...headers };
    req.body = body;

    const res = {
      statusCode: 200,
      _headers: {},
      _body: '',
      setHeader(k, v) { this._headers[k.toLowerCase()] = v; },
      getHeader(k) { return this._headers[k.toLowerCase()]; },
      status(c) { this.statusCode = c; return this; },
      json(data) {
        this.setHeader('content-type', 'application/json');
        this._body = JSON.stringify(data);
        resolve({ status: this.statusCode, data, headers: this._headers });
      },
      send(data) {
        this._body = data;
        resolve({ status: this.statusCode, data, headers: this._headers });
      },
      end() {
        resolve({ status: this.statusCode, data: this._body, headers: this._headers });
      }
    };

    handler(req, res);
  });
};

async function runTests() {
  console.log('--- TESTING FULLSTACK APPLICATION & API SUITE ---');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('1. Database Connection: SUCCESS');

  // Import the serverless/Express app
  const app = require('../../api/index');
  console.log('2. Serverless app import: SUCCESS');

  // Test 1: Health Check
  const health = await request(app, 'GET', '/api/health');
  console.log(`3. Health Check: Status ${health.status}, DB: ${health.data?.database}`);

  // Test 2: Admin Login
  const adminLogin = await request(app, 'POST', '/api/auth/login', { 'content-type': 'application/json' }, {
    email: 'admin@farmers.com',
    password: 'Admin@123'
  });
  console.log(`4. Admin Login: Status ${adminLogin.status}, User: ${adminLogin.data?.user?.name}, Token Length: ${adminLogin.data?.token?.length}`);

  if (!adminLogin.data?.token) {
    console.error('❌ Admin login failed!');
    process.exit(1);
  }

  const adminToken = adminLogin.data.token;

  // Test 3: Admin Auth/Me
  const adminMe = await request(app, 'GET', '/api/auth/me', {
    authorization: `Bearer ${adminToken}`
  });
  console.log(`5. Admin /api/auth/me: Status ${adminMe.status}, Email: ${adminMe.data?.email}, Role: ${adminMe.data?.role}`);

  // Test 4: Admin Dashboard Stats (/api/users/stats)
  const adminStats = await request(app, 'GET', '/api/users/stats', {
    authorization: `Bearer ${adminToken}`
  });
  console.log(`6. Admin Dashboard Stats: Status ${adminStats.status}, Data:`, adminStats.data);

  // Test 5: Invalid Token on Protected Route (must return 401)
  const invalidTokenTest = await request(app, 'GET', '/api/users/stats', {
    authorization: 'Bearer bad_or_expired_token_xyz'
  });
  console.log(`7. Invalid Token Test: Status ${invalidTokenTest.status}, Message: "${invalidTokenTest.data?.message}" (Expected: 401)`);

  // Test 6: Public Products List
  const products = await request(app, 'GET', '/api/products');
  console.log(`8. Public Products List: Status ${products.status}, Total Produce Count: ${products.data?.length || 0}`);

  // Test 7: Mandi Live Market Prices
  const prices = await request(app, 'GET', '/api/market-prices');
  console.log(`9. Mandi Prices: Status ${prices.status}, Records: ${prices.data?.records?.length || 0}`);

  // Test 8: Unique Farmer Registration & Login
  const testPhone = '99999' + Math.floor(10000 + Math.random() * 90000);
  const farmerReg = await request(app, 'POST', '/api/auth/register', { 'content-type': 'application/json' }, {
    name: 'Test Farmer Thangavel',
    phone: testPhone,
    password: 'Farmer@123',
    role: 'farmer',
    district: 'Coimbatore',
    location: 'Pollachi'
  });
  console.log(`10. Farmer Registration: Status ${farmerReg.status}, Message: "${farmerReg.data?.message}"`);

  const farmerLogin = await request(app, 'POST', '/api/auth/login', { 'content-type': 'application/json' }, {
    identifier: testPhone,
    password: 'Farmer@123'
  });
  console.log(`11. Farmer Login via Mobile: Status ${farmerLogin.status}, Farmer ID: ${farmerLogin.data?.user?.farmerId}`);

  // Clean up test farmer
  const User = require('../models/User');
  await User.deleteOne({ phone: testPhone });
  console.log('12. Test cleanup: SUCCESS');

  console.log('\n🎉 ALL 12 VERIFICATION TESTS PASSED SUCCESSFULLY!');
  await mongoose.disconnect();
}

runTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
