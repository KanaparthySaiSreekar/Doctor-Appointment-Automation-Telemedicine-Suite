# Deployment Guide

This guide will help you deploy the Doctor Appointment & Telemedicine Suite on a self-hosted Linux server using Cloudflared for webhook exposure.

## Prerequisites

- Ubuntu 22.04 LTS server (or similar Linux distribution)
- Root or sudo access
- Domain name (optional, but recommended)
- Minimum 2GB RAM, 2 CPU cores, 20GB disk space

## Step 1: Server Preparation

### Update System
```bash
sudo apt update && sudo apt upgrade -y
```

### Install Node.js 18+
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
node --version  # Should show v18.x or higher
```

### Install PostgreSQL
```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Install Git
```bash
sudo apt install -y git
```

### Install PM2 (Process Manager)
```bash
sudo npm install -g pm2
```

## Step 2: Database Setup

### Create Database and User
```bash
sudo -u postgres psql

# In PostgreSQL shell:
CREATE DATABASE doctor_appointment;
CREATE USER doctor_app WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE doctor_appointment TO doctor_app;
\q
```

### Configure PostgreSQL for Local Connections
```bash
sudo nano /etc/postgresql/14/main/pg_hba.conf

# Add this line:
local   doctor_appointment   doctor_app   md5

# Restart PostgreSQL
sudo systemctl restart postgresql
```

## Step 3: Application Deployment

### Clone Repository
```bash
cd /opt
sudo git clone <repository-url> doctor-appointment
cd doctor-appointment
sudo chown -R $USER:$USER /opt/doctor-appointment
```

### Backend Setup
```bash
cd /opt/doctor-appointment/backend
npm install --production

# Copy and configure environment
cp .env.example .env
nano .env
# Edit all required variables (see Configuration section below)
```

### Frontend Setup
```bash
cd /opt/doctor-appointment/frontend/doctor-dashboard
npm install
npm run build

# Copy environment file
cp .env.example .env.local
nano .env.local
# Set NEXT_PUBLIC_API_URL to your backend URL
```

## Step 4: Cloudflared Tunnel Setup

Cloudflared creates a secure tunnel to expose your local server to the internet, which is required for webhooks.

### Install Cloudflared
```bash
# Download the latest version
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb
cloudflared --version
```

### Authenticate Cloudflared
```bash
cloudflared tunnel login
# This will open a browser - log in to your Cloudflare account
# If browser doesn't open, copy the URL shown and open it manually
```

### Create Tunnel
```bash
# Create a tunnel
cloudflared tunnel create doctor-appointment

# Note the Tunnel ID shown in output
```

### Configure Tunnel
```bash
# Create config directory
sudo mkdir -p /etc/cloudflared

# Create config file
sudo nano /etc/cloudflared/config.yml
```

Add this configuration:
```yaml
tunnel: <YOUR_TUNNEL_ID>
credentials-file: /root/.cloudflared/<YOUR_TUNNEL_ID>.json

ingress:
  - hostname: your-domain.com
    service: http://localhost:3000
  - service: http_status:404
```

### Route DNS
```bash
cloudflared tunnel route dns doctor-appointment your-domain.com
```

### Install as Service
```bash
sudo cloudflared service install
sudo systemctl start cloudflared
sudo systemctl enable cloudflared
sudo systemctl status cloudflared
```

## Step 5: Configure PM2 for Application

### Create PM2 Ecosystem File
```bash
cd /opt/doctor-appointment
nano ecosystem.config.js
```

Add this configuration:
```javascript
module.exports = {
  apps: [
    {
      name: 'doctor-appointment-backend',
      cwd: '/opt/doctor-appointment/backend',
      script: 'server.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production'
      },
      error_file: '/var/log/pm2/backend-error.log',
      out_file: '/var/log/pm2/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    },
    {
      name: 'doctor-dashboard',
      cwd: '/opt/doctor-appointment/frontend/doctor-dashboard',
      script: 'npm',
      args: 'start',
      instances: 1,
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      error_file: '/var/log/pm2/frontend-error.log',
      out_file: '/var/log/pm2/frontend-out.log'
    }
  ]
};
```

### Create Log Directory
```bash
sudo mkdir -p /var/log/pm2
sudo chown -R $USER:$USER /var/log/pm2
```

### Start Applications
```bash
cd /opt/doctor-appointment
pm2 start ecosystem.config.js
pm2 save
pm2 startup
# Follow the instructions shown to enable PM2 on system boot
```

## Step 6: Configure Nginx (Optional but Recommended)

If you want to use Nginx as a reverse proxy:

### Install Nginx
```bash
sudo apt install -y nginx
```

### Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/doctor-appointment
```

Add this configuration:
```nginx
# Backend API
server {
    listen 80;
    server_name api.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Frontend Dashboard
server {
    listen 80;
    server_name dashboard.your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Enable Site
```bash
sudo ln -s /etc/nginx/sites-available/doctor-appointment /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Step 7: SSL Certificate (Optional but Recommended)

### Install Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### Obtain Certificates
```bash
sudo certbot --nginx -d api.your-domain.com -d dashboard.your-domain.com
```

## Step 8: Configure Webhooks

### Update WhatsApp Webhook URL
1. Go to Meta Developer Console
2. Navigate to WhatsApp > Configuration
3. Set Webhook URL: `https://your-domain.com/api/webhooks/whatsapp`
4. Set Verify Token: (same as WHATSAPP_VERIFY_TOKEN in .env)
5. Subscribe to messages webhook

### Update Razorpay Webhook URL
1. Log in to Razorpay Dashboard
2. Go to Settings > Webhooks
3. Add webhook URL: `https://your-domain.com/api/webhooks/razorpay`
4. Copy webhook secret to .env file
5. Subscribe to: payment.captured, refund.processed

## Step 9: Monitoring and Logs

### View PM2 Logs
```bash
# View all logs
pm2 logs

# View specific app logs
pm2 logs doctor-appointment-backend
pm2 logs doctor-dashboard

# Monitor status
pm2 monit
```

### View System Logs
```bash
# PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Cloudflared logs
sudo journalctl -u cloudflared -f
```

## Step 10: Backup Strategy

### Database Backup Script
```bash
sudo nano /opt/scripts/backup-db.sh
```

Add:
```bash
#!/bin/bash
BACKUP_DIR="/opt/backups/database"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
PGPASSWORD='your_password' pg_dump -h localhost -U doctor_app doctor_appointment > $BACKUP_DIR/backup_$DATE.sql

# Keep only last 7 days of backups
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete

echo "Database backup completed: backup_$DATE.sql"
```

### Make Executable and Schedule
```bash
sudo chmod +x /opt/scripts/backup-db.sh

# Add to crontab (daily backup at 2 AM)
crontab -e
# Add line:
0 2 * * * /opt/scripts/backup-db.sh >> /var/log/backup.log 2>&1
```

## Step 11: Firewall Configuration

### Configure UFW
```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
sudo ufw status
```

## Step 12: Health Checks

### Test Backend API
```bash
curl http://localhost:3000/health
# Should return: {"status":"ok","message":"Doctor Appointment System API is running"}
```

### Test Frontend
```bash
curl http://localhost:3001
# Should return HTML content
```

### Test Public URL
```bash
curl https://your-domain.com/health
```

## Maintenance

### Update Application
```bash
cd /opt/doctor-appointment
git pull origin main

# Backend
cd backend
npm install --production
pm2 restart doctor-appointment-backend

# Frontend
cd ../frontend/doctor-dashboard
npm install
npm run build
pm2 restart doctor-dashboard
```

### Restart Services
```bash
# Restart backend
pm2 restart doctor-appointment-backend

# Restart frontend
pm2 restart doctor-dashboard

# Restart all
pm2 restart all

# Restart database
sudo systemctl restart postgresql

# Restart nginx
sudo systemctl restart nginx
```

## Troubleshooting

### Backend Not Starting
1. Check logs: `pm2 logs doctor-appointment-backend`
2. Verify database connection
3. Check .env file configuration
4. Ensure port 3000 is not in use

### Webhooks Not Working
1. Verify Cloudflared is running: `sudo systemctl status cloudflared`
2. Check webhook URLs are correct
3. Verify webhook secrets match
4. Check firewall rules

### Database Connection Issues
1. Verify PostgreSQL is running: `sudo systemctl status postgresql`
2. Test connection: `psql -h localhost -U doctor_app -d doctor_appointment`
3. Check pg_hba.conf configuration

## Production Checklist

- [ ] All environment variables configured
- [ ] Database created and accessible
- [ ] Cloudflared tunnel running
- [ ] PM2 applications running
- [ ] SSL certificates installed
- [ ] Webhooks configured and tested
- [ ] Backup script scheduled
- [ ] Firewall configured
- [ ] Monitoring set up
- [ ] Health endpoints responding

## Support

For issues or questions:
- Check logs first
- Review troubleshooting section
- Consult main README.md
- Check service status: `pm2 status`, `sudo systemctl status cloudflared`

---

**Security Note**: Always use strong passwords, keep system updated, and regularly backup your data.
