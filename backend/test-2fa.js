import axios from 'axios';

const BASE_URL = 'http://localhost:5002/api';

async function test2FA() {
  try {
    console.log('🔐 Testing TOTP 2FA Setup\n');

    // 1. Login as admin
    console.log('1. Logging in as admin...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'Admin@123'
    });

    const token = loginResponse.data.data.accessToken;
    console.log('✅ Login successful\n');

    // 2. Setup TOTP
    console.log('2. Setting up TOTP...');
    const setupResponse = await axios.post(
      `${BASE_URL}/2fa/setup/totp`,
      {},
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    console.log('✅ TOTP Setup Response:');
    console.log('Secret:', setupResponse.data.data.secret);
    console.log('QR Code URL (first 100 chars):', setupResponse.data.data.qrCode.substring(0, 100) + '...');
    console.log('\n📱 Scan the QR code with your authenticator app!');
    console.log('   Apps: Google Authenticator, Authy, Microsoft Authenticator');
    console.log('\n🔑 Or manually enter this secret:', setupResponse.data.data.secret);

    return {
      token,
      secret: setupResponse.data.data.secret,
      qrCode: setupResponse.data.data.qrCode
    };

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
    if (error.request && !error.response) {
      console.error('No response received. Is the server running on port 5002?');
    }
    throw error;
  }
}

test2FA()
  .then(result => {
    console.log('\n✅ Test completed successfully!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Test failed');
    process.exit(1);
  });
