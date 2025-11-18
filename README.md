# Doctor Appointment Automation & Telemedicine Suite

A comprehensive, self-hosted appointment management system for medical practices featuring WhatsApp Bot integration, Google Calendar synchronization, Razorpay payment processing, and a doctor's web dashboard.

## Features

### Patient Features (WhatsApp Bot)
- 📱 Book appointments via WhatsApp (Online/Offline consultations)
- 💳 Secure online payment integration (Razorpay)
- 🔗 Automatic Google Meet link generation for online consultations
- ❌ Cancel appointments with automatic refund processing
- 📄 Receive digital prescriptions via WhatsApp

### Doctor Features (Web Dashboard)
- 📅 Daily/weekly calendar view of appointments
- 🖥️ One-click join for Google Meet consultations
- 💊 Digital prescription generation with PDF delivery
- 👥 Patient management and appointment tracking
- 📊 Real-time statistics and insights

### System Features
- 🔄 Google Calendar synchronization
- 💰 Razorpay payment gateway integration
- 🤖 WhatsApp Business API integration
- 🔐 Secure webhook handling
- 📱 Self-hosted with Cloudflared tunnel support
- 🗄️ PostgreSQL database (SQLite supported)

## Tech Stack

### Backend
- Node.js + Express
- PostgreSQL (with Sequelize ORM)
- WhatsApp Business Cloud API
- Google Calendar API
- Razorpay Payment Gateway
- PDFKit for prescription generation

### Frontend
- Next.js 14
- React 18
- Tailwind CSS
- Axios for API calls

### Infrastructure
- Self-hosted on Linux (Ubuntu 22.04 LTS recommended)
- Cloudflared tunnel for public webhook exposure
- PM2 for process management (recommended)

## Project Structure

```
Doctor-Appointment-Automation-Telemedicine-Suite/
├── backend/                      # Node.js backend API
│   ├── config/                   # Database configuration
│   ├── controllers/              # API controllers
│   ├── models/                   # Sequelize models
│   ├── routes/                   # Express routes
│   ├── services/                 # Business logic services
│   ├── middlewares/              # Custom middlewares
│   ├── utils/                    # Utility functions
│   ├── generated_prescriptions/  # PDF storage
│   ├── .env.example             # Environment variables template
│   ├── package.json
│   └── server.js                # Entry point
│
├── frontend/                     # Doctor's dashboard
│   └── doctor-dashboard/         # Next.js application
│       ├── components/           # React components
│       ├── pages/                # Next.js pages
│       ├── lib/                  # API utilities
│       ├── styles/               # CSS files
│       └── package.json
│
├── docs/                         # Documentation
│   ├── SETUP.md                 # Setup guide
│   ├── DEPLOYMENT.md            # Deployment guide
│   ├── API.md                   # API documentation
│   └── CLOUDFLARED.md           # Cloudflared setup
│
└── README.md                     # This file
```

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 13+ (or SQLite for development)
- WhatsApp Business Account
- Google Cloud Project with Calendar API enabled
- Razorpay Account
- Linux server (for production deployment)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Doctor-Appointment-Automation-Telemedicine-Suite
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   npm run dev
   ```

3. **Frontend Setup**
   ```bash
   cd frontend/doctor-dashboard
   npm install
   cp .env.example .env.local
   # Edit .env.local with your configuration
   npm run dev
   ```

4. **Database Setup**
   ```bash
   # Create PostgreSQL database
   createdb doctor_appointment

   # Tables will be created automatically on first run
   ```

## Configuration

### Required Environment Variables

See `backend/.env.example` for all configuration options. Key variables include:

- **Database**: PostgreSQL connection details
- **WhatsApp**: Business API credentials
- **Google Calendar**: OAuth2 credentials
- **Razorpay**: API keys and webhook secret
- **Server**: Port and public URL

## Documentation

- [📖 Complete Setup Guide](docs/SETUP.md)
- [🚀 Deployment Guide](docs/DEPLOYMENT.md)
- [📡 API Documentation](docs/API.md)
- [🌐 Cloudflared Setup](docs/CLOUDFLARED.md)
- [🔧 WhatsApp Setup](docs/WHATSAPP_SETUP.md)
- [📅 Google Calendar Setup](docs/GOOGLE_CALENDAR_SETUP.md)
- [💳 Razorpay Setup](docs/RAZORPAY_SETUP.md)

## Development

### Running in Development Mode

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
cd frontend/doctor-dashboard
npm run dev
```

### Building for Production

**Backend:**
```bash
cd backend
npm start
```

**Frontend:**
```bash
cd frontend/doctor-dashboard
npm run build
npm start
```

## Architecture

```
┌─────────────┐
│  WhatsApp   │
│   Patient   │
└──────┬──────┘
       │
       ↓
┌──────────────────┐
│  Meta Cloud API  │
└──────┬───────────┘
       │
       ↓
┌──────────────────┐       ┌─────────────────┐
│   Cloudflared    │←──────│  Doctor's Web   │
│     Tunnel       │       │    Dashboard    │
└──────┬───────────┘       └─────────────────┘
       │
       ↓
┌──────────────────────────────────┐
│      Linux Server (Self-Hosted)  │
│  ┌────────────────────────────┐  │
│  │   Node.js Backend API      │  │
│  └────────────┬───────────────┘  │
│               │                   │
│    ┌──────────┼──────────┐       │
│    ↓          ↓          ↓       │
│  ┌────┐  ┌────────┐  ┌────────┐ │
│  │ DB │  │ Google │  │Razorpay│ │
│  └────┘  │Calendar│  │  API   │ │
│          └────────┘  └────────┘ │
└──────────────────────────────────┘
```

## Workflow

### Online Consultation Booking
1. Patient initiates chat on WhatsApp
2. Bot presents consultation type options
3. Patient selects "Online Consult"
4. Bot fetches available slots from Google Calendar
5. Patient selects date and time
6. Patient provides details (name, age, gender)
7. System creates draft appointment and generates payment link
8. Patient completes payment via Razorpay
9. Razorpay webhook confirms payment
10. System confirms appointment and creates Google Calendar event with Meet link
11. Meet link sent to patient via WhatsApp

### Cancellation & Refund
1. Patient requests cancellation via WhatsApp
2. System checks if cancellation window is valid (>1 hour before appointment)
3. If valid:
   - Deletes Google Calendar event
   - Initiates Razorpay refund (for online consultations)
   - Sends confirmation to patient
4. If invalid:
   - Notifies patient that cancellation window has passed

### Prescription Generation
1. Doctor completes consultation
2. Doctor opens prescription form in dashboard
3. Fills diagnosis, medications, advice, etc.
4. System generates PDF prescription
5. PDF automatically sent to patient via WhatsApp
6. PDF stored for future reference

## Security Considerations

- ✅ Webhook signature verification for Razorpay and WhatsApp
- ✅ HTTPS required for all webhook endpoints (Cloudflared provides this)
- ✅ Environment variables for sensitive credentials
- ✅ Rate limiting on API endpoints
- ✅ Helmet.js for security headers
- ✅ Input validation and sanitization

## Support & Troubleshooting

### Common Issues

1. **WhatsApp webhook not receiving messages**
   - Verify Cloudflared tunnel is running
   - Check webhook URL in Meta Developer Console
   - Verify webhook token matches .env configuration

2. **Google Calendar events not creating**
   - Ensure OAuth2 tokens are valid
   - Check Calendar API is enabled in Google Cloud Console
   - Verify refresh token is properly configured

3. **Payment webhook not triggering**
   - Verify Razorpay webhook URL is correct
   - Check webhook secret matches .env
   - Ensure endpoint is publicly accessible

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## License

MIT License - see LICENSE file for details

## Author

Product Team

## Version

1.0.0 - Initial Release

---

**Note**: This is a self-hosted solution. You are responsible for maintaining your own infrastructure, security, and compliance with healthcare regulations in your jurisdiction.