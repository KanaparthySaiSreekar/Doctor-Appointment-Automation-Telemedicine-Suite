# Clinic Telemedicine Suite

A WhatsApp booking bot and web dashboard for a single doctor's practice, built with Node.js.

> This was the first version. [docbot](https://github.com/KanaparthySaiSreekar/docbot) is a later rewrite in Python with a test suite, and is the one to look at.

## What it does

**Patients, on WhatsApp:** choose a slot, pay for online visits through Razorpay, get a Google Meet link, cancel, and receive prescriptions as PDF.

**The doctor, in the dashboard:** see today's appointments, mark them complete or no-show, write prescriptions and resend them.

**Behind the scenes:** slots are held while payment is pending, events are added to Google Calendar, and cancellations trigger refunds.

## Stack

Express, Sequelize, PostgreSQL, WhatsApp Cloud API, Razorpay, Google Calendar API, Next.js, Tailwind CSS.

## Run it

You need PostgreSQL plus WhatsApp Business, Razorpay and Google Cloud credentials.

```bash
createdb doctor_appointment

cd backend
npm install
cp .env.example .env            # add the credentials
npm run dev
```

```bash
cd frontend/doctor-dashboard
npm install
cp .env.example .env.local
npm run dev
```

Tables are created on first run. `docs/` has more detail on setup.

## Status

Prototype, no longer developed. It has no automated tests.

## License

MIT
