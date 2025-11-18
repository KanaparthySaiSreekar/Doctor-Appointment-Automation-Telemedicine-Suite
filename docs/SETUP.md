# Complete Setup Guide

This guide provides step-by-step instructions to set up the Doctor Appointment Automation & Telemedicine Suite from scratch.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [WhatsApp Business API Setup](#whatsapp-business-api-setup)
3. [Google Calendar API Setup](#google-calendar-api-setup)
4. [Razorpay Setup](#razorpay-setup)
5. [Backend Configuration](#backend-configuration)
6. [Frontend Configuration](#frontend-configuration)
7. [Testing](#testing)

## Prerequisites

Before starting, ensure you have:

- ✅ Node.js 18+ installed
- ✅ PostgreSQL 13+ installed and running
- ✅ Git installed
- ✅ Text editor (VS Code, nano, vim, etc.)
- ✅ Meta Business Account
- ✅ Google Account
- ✅ Razorpay Account
- ✅ Basic command line knowledge

## WhatsApp Business API Setup

### Step 1: Create Meta Business Account

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Click "Get Started" and create a developer account
3. Create a new app:
   - Select "Business" as app type
   - Fill in app details
   - Add WhatsApp product

### Step 2: Set Up WhatsApp Business

1. In your app dashboard, go to WhatsApp > Getting Started
2. Add a phone number:
   - Use a phone number not associated with personal WhatsApp
   - Verify the number via SMS/call
3. Note down:
   - Phone Number ID
   - WhatsApp Business Account ID

### Step 3: Get Access Token

1. In Getting Started page, you'll see a temporary token
2. For production, create a permanent token:
   - Go to Settings > System Users
   - Create a system user
   - Assign WhatsApp permissions
   - Generate token (select never expire)
   - **Save this token securely**

### Step 4: Configure Webhook

This will be done after deploying the server. For now, note you'll need:
- Webhook URL: `https://your-domain.com/api/webhooks/whatsapp`
- Verify Token: Create a random string (e.g., `my_secret_verify_token_12345`)

**Save these for later:**
```
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id
WHATSAPP_ACCESS_TOKEN=your_permanent_token
WHATSAPP_VERIFY_TOKEN=your_verify_token
```

## Google Calendar API Setup

### Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project:
   - Click "Select a project" > "New Project"
   - Name: "Doctor Appointment System"
   - Click "Create"

### Step 2: Enable Google Calendar API

1. In the project dashboard, go to "APIs & Services" > "Library"
2. Search for "Google Calendar API"
3. Click on it and press "Enable"

### Step 3: Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Configure consent screen first:
   - User Type: External
   - Fill in app information
   - Add scopes: `https://www.googleapis.com/auth/calendar`
   - Add test users (your email)
4. Create OAuth client ID:
   - Application type: Web application
   - Name: "Doctor Appointment Backend"
   - Authorized redirect URIs: `http://localhost:3000/auth/google/callback`
   - Click "Create"
5. **Save Client ID and Client Secret**

### Step 4: Get Refresh Token

Create a script to get the refresh token:

```bash
cd backend
nano get-google-token.js
```

Add this code:
```javascript
import { google } from 'googleapis';
import readline from 'readline';

const oauth2Client = new google.auth.OAuth2(
  'YOUR_CLIENT_ID',
  'YOUR_CLIENT_SECRET',
  'http://localhost:3000/auth/google/callback'
);

const scopes = ['https://www.googleapis.com/auth/calendar'];

const url = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: scopes,
  prompt: 'consent'
});

console.log('Authorize this app by visiting this url:', url);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Enter the code from that page here: ', (code) => {
  rl.close();
  oauth2Client.getToken(code, (err, token) => {
    if (err) return console.error('Error retrieving access token', err);
    console.log('Refresh Token:', token.refresh_token);
  });
});
```

Run it:
```bash
node get-google-token.js
```

Follow the URL, authorize, and copy the refresh token.

**Save these:**
```
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REFRESH_TOKEN=your_refresh_token
GOOGLE_CALENDAR_ID=primary
```

## Razorpay Setup

### Step 1: Create Razorpay Account

1. Go to [Razorpay](https://razorpay.com/)
2. Sign up for an account
3. Complete KYC (required for live mode, but test mode works immediately)

### Step 2: Get API Keys

1. Log in to Razorpay Dashboard
2. Go to Settings > API Keys
3. Switch to Test Mode (toggle at top)
4. Generate Test Keys:
   - Click "Generate Test Keys"
   - **Save Key ID and Key Secret**

### Step 3: Set Up Webhook

This will be configured after deployment. Note:
- Webhook URL: `https://your-domain.com/api/webhooks/razorpay`
- Events to subscribe: `payment.captured`, `refund.processed`

1. Go to Settings > Webhooks
2. Add webhook URL (after deployment)
3. **Save webhook secret** shown after creation

**Save these:**
```
RAZORPAY_KEY_ID=your_test_key_id
RAZORPAY_KEY_SECRET=your_test_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
ONLINE_CONSULTATION_FEE=500
```

## Backend Configuration

### Step 1: Clone and Install

```bash
git clone <repository-url>
cd Doctor-Appointment-Automation-Telemedicine-Suite/backend
npm install
```

### Step 2: Create Database

```bash
# PostgreSQL
createdb doctor_appointment

# Or using psql
psql -U postgres
CREATE DATABASE doctor_appointment;
\q
```

### Step 3: Configure Environment

```bash
cp .env.example .env
nano .env
```

Fill in all the values you saved earlier:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=doctor_appointment
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# WhatsApp (from Step 1)
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_VERIFY_TOKEN=your_verify_token

# Google Calendar (from Step 2)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback
GOOGLE_REFRESH_TOKEN=your_refresh_token
GOOGLE_CALENDAR_ID=primary

# Razorpay (from Step 3)
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
ONLINE_CONSULTATION_FEE=500

# Public URL (update after deploying with Cloudflared)
PUBLIC_URL=http://localhost:3000

# Clinic Information
CLINIC_NAME=Your Clinic Name
DOCTOR_NAME=Dr. Your Name
CLINIC_ADDRESS=Your Address
CLINIC_PHONE=+91XXXXXXXXXX
CLINIC_EMAIL=clinic@example.com

# Timezone
TIMEZONE=Asia/Kolkata

# Appointment Settings
APPOINTMENT_DURATION_MINUTES=15
SLOT_HOLD_TIME_MINUTES=5
CANCELLATION_WINDOW_HOURS=1
```

### Step 4: Start Backend

```bash
npm run dev
```

You should see:
```
✅ Database connection established successfully.
✅ Database synchronized successfully.

Server running on: http://localhost:3000
```

### Step 5: Test Backend

Open another terminal:
```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "message": "Doctor Appointment System API is running",
  "timestamp": "..."
}
```

## Frontend Configuration

### Step 1: Install Dependencies

```bash
cd ../frontend/doctor-dashboard
npm install
```

### Step 2: Configure Environment

```bash
cp .env.example .env.local
nano .env.local
```

Add:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### Step 3: Start Frontend

```bash
npm run dev
```

You should see:
```
- ready started server on 0.0.0.0:3000, url: http://localhost:3000
```

### Step 4: Test Frontend

Open browser: `http://localhost:3001`

You should see the Doctor Dashboard.

## Testing

### Test 1: Database Connection

```bash
cd backend
node -e "import('./config/database.js').then(db => db.testConnection())"
```

### Test 2: Google Calendar API

Create a test script:
```bash
cd backend
nano test-calendar.js
```

Add:
```javascript
import calendarService from './services/google-calendar.service.js';
import moment from 'moment';

const testDate = moment().add(1, 'day').format('YYYY-MM-DD');

calendarService.getAvailableSlots(testDate)
  .then(slots => {
    console.log('Available slots:', slots.length);
    console.log('First 5 slots:', slots.slice(0, 5));
  })
  .catch(error => {
    console.error('Error:', error.message);
  });
```

Run:
```bash
node test-calendar.js
```

### Test 3: WhatsApp API (After Cloudflared Setup)

```bash
curl -X POST http://localhost:3000/api/webhooks/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "object": "whatsapp_business_account",
    "entry": [{
      "changes": [{
        "value": {
          "messages": [{
            "from": "919999999999",
            "id": "test123",
            "type": "text",
            "text": { "body": "hi" }
          }]
        }
      }]
    }]
  }'
```

### Test 4: Razorpay Payment Link

Create test script:
```bash
cd backend
nano test-razorpay.js
```

Add:
```javascript
import razorpayService from './services/razorpay.service.js';

const testAppointment = {
  id: 'test-123',
  patientName: 'Test Patient',
  patientPhone: '+919999999999',
  appointmentDate: '2024-01-15',
  appointmentTime: '10:00'
};

razorpayService.createPaymentLink(testAppointment)
  .then(result => {
    console.log('Payment Link Created:');
    console.log('URL:', result.paymentLinkUrl);
    console.log('ID:', result.paymentLinkId);
  })
  .catch(error => {
    console.error('Error:', error.message);
  });
```

Run:
```bash
node test-razorpay.js
```

## Next Steps

1. ✅ All services working locally
2. 📝 Set up Cloudflared tunnel (see CLOUDFLARED.md)
3. 🌐 Configure webhooks with public URL
4. 🚀 Deploy to production server (see DEPLOYMENT.md)
5. 🔒 Set up SSL certificates
6. 📊 Configure monitoring

## Troubleshooting

### Database Connection Failed
- Check PostgreSQL is running: `sudo systemctl status postgresql`
- Verify credentials in .env
- Test connection: `psql -h localhost -U postgres doctor_appointment`

### Google Calendar API Error
- Verify refresh token is correct
- Check Calendar API is enabled
- Ensure scopes are correct
- Token might have expired - regenerate

### WhatsApp Not Sending Messages
- Verify access token is valid and permanent
- Check phone number ID is correct
- Ensure number is not rate-limited
- Check if using correct API version (v18.0)

### Razorpay Test Mode Issues
- Switch to Test Mode in dashboard
- Use test key ID (starts with `rzp_test_`)
- Test webhooks using Razorpay's test events

## Support

If you encounter issues:

1. Check logs: `npm run dev` output
2. Review error messages carefully
3. Verify all environment variables
4. Test each service independently
5. Check service status pages:
   - [Meta for Developers Status](https://developers.facebook.com/status/)
   - [Google Cloud Status](https://status.cloud.google.com/)
   - [Razorpay Status](https://status.razorpay.com/)

## Security Notes

- Never commit `.env` files
- Use strong, unique passwords
- Rotate access tokens periodically
- Keep dependencies updated
- Enable 2FA on all accounts

---

**Congratulations!** You've completed the basic setup. Proceed to deployment guide for production setup.
