import axios from 'axios';
import readline from 'readline';

const BASE_URL = 'http://localhost:5002/api';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise(resolve => {
    rl.question(prompt, resolve);
  });
}

async function test2FALogin() {
  try {
    console.log('🔐 Testing 2FA Login Flow\n');
    console.log('='.repeat(60));

    // Step 1: Initial login (username + password)
    console.log('\n📝 Step 1: Logging in with username and password...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'Admin@123'
    });

    const loginData = loginResponse.data;

    if (!loginData.requiresTwoFactor) {
      console.log('❌ 2FA is not enabled for this account');
      console.log('   Run "node setup-2fa-admin.js" first to set up 2FA');
      rl.close();
      return;
    }

    console.log('✅ Password verified');
    console.log(`📱 2FA Required: ${loginData.twoFactorMethod}`);
    console.log(`   User ID: ${loginData.userId}`);

    // Step 2: Get 2FA code from user
    console.log('\n🔍 Step 2: Verifying 2FA code...');
    const code = await question('\n   Enter the 6-digit code from your authenticator app: ');

    // Step 3: Verify 2FA code
    console.log('\n   Verifying...');
    const verifyResponse = await axios.post(
      `${BASE_URL}/2fa/verify`,
      {
        userId: loginData.userId,
        code: code.trim(),
        method: loginData.twoFactorMethod
      }
    );

    console.log('✅ 2FA code verified!');
    console.log('\n🎉 Login Successful!\n');

    const { user, accessToken, refreshToken } = verifyResponse.data.data;

    console.log('='.repeat(60));
    console.log('USER INFORMATION');
    console.log('='.repeat(60));
    console.log(`   Username: ${user.username}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Roles: ${user.roles.join(', ')}`);
    console.log(`   Permissions: ${user.permissions.length} permissions`);

    console.log('\n' + '='.repeat(60));
    console.log('TOKENS');
    console.log('='.repeat(60));
    console.log(`   Access Token: ${accessToken.substring(0, 50)}...`);
    console.log(`   Refresh Token: ${refreshToken.substring(0, 50)}...`);

    console.log('\n✅ You can now use these tokens to access protected endpoints!\n');

    rl.close();

  } catch (error) {
    console.error('\n❌ Error:', error.response?.data?.error?.message || error.message);

    if (error.response?.data?.error?.code === 'INVALID_CODE') {
      console.log('\n💡 Tips:');
      console.log('   - Make sure the code is correct (6 digits)');
      console.log('   - Codes change every 30 seconds - try again');
      console.log('   - If you lost your authenticator, use a backup code');
    }

    rl.close();
    process.exit(1);
  }
}

test2FALogin();
