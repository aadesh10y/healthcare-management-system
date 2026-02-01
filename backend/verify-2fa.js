import axios from 'axios';

const BASE_URL = 'http://localhost:5002/api';

async function verify2FA() {
  try {
    const secret = process.argv[2];
    const code = process.argv[3];

    if (!secret || !code) {
      console.error('❌ Usage: node verify-2fa.js <SECRET> <6-DIGIT-CODE>');
      console.log('\nExample: node verify-2fa.js MN3FI3SA... 123456');
      process.exit(1);
    }

    console.log('🔐 Verifying TOTP Code and Enabling 2FA\n');
    console.log('='.repeat(60));

    // 1. Login as admin
    console.log('\n📝 Step 1: Logging in as admin...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'Admin@123'
    });

    const token = loginResponse.data.data.accessToken;
    console.log('✅ Login successful');

    // 2. Verify TOTP code and enable 2FA
    console.log('\n🔍 Step 2: Verifying TOTP code...');
    const verifyResponse = await axios.post(
      `${BASE_URL}/2fa/verify/totp`,
      {
        secret,
        code
      },
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    console.log('✅ Code verified successfully!');
    console.log('\n🎉 2FA has been enabled for the admin account!\n');

    // 3. Display backup codes
    const backupCodes = verifyResponse.data.data.backupCodes;
    console.log('=' repeat(60));
    console.log('🔑 BACKUP CODES (SAVE THESE SECURELY!)');
    console.log('='.repeat(60));
    console.log('\n⚠️  IMPORTANT: Save these codes in a secure location!');
    console.log('   You can use these codes if you lose access to your authenticator app.\n');

    backupCodes.forEach((code, index) => {
      console.log(`   ${String(index + 1).padStart(2, '0')}. ${code}`);
    });

    console.log('\n' + '='.repeat(60));
    console.log('✅ Setup Complete!');
    console.log('='.repeat(60));
    console.log('\n📋 What to do next:');
    console.log('   1. Save the backup codes above in a password manager');
    console.log('   2. Test the 2FA login with: node test-2fa-login.js');
    console.log('   3. Keep your authenticator app accessible for future logins\n');

  } catch (error) {
    console.error('\n❌ Error:', error.response?.data?.error?.message || error.message);
    if (error.response?.data?.error?.code === 'INVALID_CODE') {
      console.log('\n💡 Tips:');
      console.log('   - Make sure the code is correct (6 digits)');
      console.log('   - Codes change every 30 seconds - try a new one');
      console.log('   - Check your phone/computer time is synchronized');
    }
    process.exit(1);
  }
}

verify2FA()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
