import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:5002/api';

async function setup2FAForAdmin() {
  try {
    console.log('🔐 Setting up TOTP 2FA for Admin User\n');
    console.log('='.repeat(60));

    // 1. Login as admin
    console.log('\n📝 Step 1: Logging in as admin...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'Admin@123'
    });

    const token = loginResponse.data.data.accessToken;
    console.log('✅ Login successful');

    // 2. Setup TOTP
    console.log('\n📱 Step 2: Generating TOTP secret and QR code...');
    const setupResponse = await axios.post(
      `${BASE_URL}/2fa/setup/totp`,
      {},
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    const { secret, qrCode } = setupResponse.data.data;
    console.log('✅ TOTP setup successful');

    // 3. Save QR code to HTML file
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>TOTP 2FA Setup - Admin</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 50px auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            border-bottom: 3px solid #4CAF50;
            padding-bottom: 10px;
        }
        .qr-container {
            text-align: center;
            margin: 30px 0;
            padding: 20px;
            background: #f9f9f9;
            border-radius: 8px;
        }
        img {
            max-width: 300px;
            border: 2px solid #ddd;
            padding: 10px;
            background: white;
        }
        .secret {
            background: #fff3cd;
            border: 2px solid #ffc107;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            font-family: 'Courier New', monospace;
            font-size: 18px;
            word-break: break-all;
        }
        .instructions {
            background: #d1ecf1;
            border: 2px solid #0c5460;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
        }
        .instructions h3 {
            margin-top: 0;
            color: #0c5460;
        }
        .instructions ol {
            margin: 10px 0;
        }
        .instructions li {
            margin: 10px 0;
        }
        .warning {
            background: #f8d7da;
            border: 2px solid #721c24;
            padding: 15px;
            border-radius: 5px;
            color: #721c24;
            margin: 20px 0;
        }
        .apps {
            display: flex;
            justify-content: space-around;
            margin: 20px 0;
        }
        .app {
            text-align: center;
        }
        .app-icon {
            font-size: 48px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔐 TOTP 2FA Setup - Healthcare System</h1>

        <div class="instructions">
            <h3>📱 Setup Instructions:</h3>
            <ol>
                <li><strong>Download an Authenticator App</strong> (if you don't have one):
                    <div class="apps">
                        <div class="app">
                            <div class="app-icon">📱</div>
                            <div>Google Authenticator</div>
                        </div>
                        <div class="app">
                            <div class="app-icon">🔐</div>
                            <div>Authy</div>
                        </div>
                        <div class="app">
                            <div class="app-icon">🛡️</div>
                            <div>Microsoft Authenticator</div>
                        </div>
                    </div>
                </li>
                <li><strong>Scan the QR Code below</strong> with your authenticator app</li>
                <li><strong>Or manually enter the secret key</strong> shown below</li>
                <li><strong>Enter the 6-digit code</strong> from your app to verify and enable 2FA</li>
            </ol>
        </div>

        <div class="qr-container">
            <h2>📸 Scan this QR Code</h2>
            <img src="${qrCode}" alt="TOTP QR Code" />
        </div>

        <div class="secret">
            <h3>🔑 Secret Key (Manual Entry):</h3>
            <div style="text-align: center; font-size: 20px; font-weight: bold;">
                ${secret}
            </div>
        </div>

        <div class="warning">
            <strong>⚠️ Important:</strong>
            <ul>
                <li>Save your secret key in a secure location (password manager)</li>
                <li>You'll receive 10 backup codes after verification - save them!</li>
                <li>Don't share this QR code or secret with anyone</li>
            </ul>
        </div>

        <div class="instructions">
            <h3>🔄 Next Steps:</h3>
            <ol>
                <li>After scanning, your app will show a 6-digit code that changes every 30 seconds</li>
                <li>Use the verification script to enable 2FA:
                    <pre style="background: #333; color: #fff; padding: 10px; border-radius: 5px;">node verify-2fa.js ${secret} YOUR_6_DIGIT_CODE</pre>
                </li>
                <li>Save the backup codes that will be generated</li>
                <li>Try logging in with 2FA enabled!</li>
            </ol>
        </div>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666;">
            <p>Healthcare Management System - Secure 2FA Setup</p>
            <p>Generated: ${new Date().toLocaleString()}</p>
        </div>
    </div>
</body>
</html>
    `;

    const filename = 'admin-2fa-setup.html';
    fs.writeFileSync(filename, htmlContent);
    console.log(`\n📄 QR code saved to: ${filename}`);
    console.log(`\n🌐 Open this file in your browser to scan the QR code!`);
    console.log(`   File location: ${process.cwd()}/${filename}`);

    console.log('\n' + '='.repeat(60));
    console.log('✅ Setup Complete!');
    console.log('='.repeat(60));
    console.log('\n📋 Summary:');
    console.log(`   Secret: ${secret}`);
    console.log(`   QR Code: Saved to ${filename}`);
    console.log('\n📱 Next: Open the HTML file and scan with your authenticator app');
    console.log('🔐 Then: Run "node verify-2fa.js" to complete setup\n');

    return { token, secret };

  } catch (error) {
    console.error('\n❌ Error:', error.response?.data || error.message);
    if (error.request && !error.response) {
      console.error('No response received. Is the server running on port 5002?');
    }
    throw error;
  }
}

setup2FAForAdmin()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
