# Cloudflared Tunnel Setup Guide

This guide explains how to set up Cloudflared to expose your local server to the internet for receiving webhooks from WhatsApp and Razorpay.

## Why Cloudflared?

Cloudflared creates a secure tunnel from Cloudflare's edge to your server without:
- Opening router ports
- Requiring a static IP address
- Exposing your server directly to the internet
- Manual SSL certificate management (Cloudflare provides SSL)

## Prerequisites

- Cloudflare account (free tier works)
- Domain name added to Cloudflare
- Server with internet access

## Installation

### Ubuntu/Debian
```bash
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb
```

### Other Linux
```bash
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
sudo mv cloudflared-linux-amd64 /usr/local/bin/cloudflared
sudo chmod +x /usr/local/bin/cloudflared
```

### Verify Installation
```bash
cloudflared --version
```

## Authentication

### Step 1: Login to Cloudflare
```bash
cloudflared tunnel login
```

This will:
1. Open a browser with Cloudflare login
2. Ask you to select a domain
3. Download a cert.pem file to `~/.cloudflared/`

If running on a headless server, copy the URL shown and open it on another device.

## Create Tunnel

### Step 1: Create Named Tunnel
```bash
cloudflared tunnel create doctor-appointment
```

Output will show:
```
Created tunnel doctor-appointment with id: <TUNNEL_ID>
```

**Save the Tunnel ID** - you'll need it for configuration.

The credentials file is saved at:
```
~/.cloudflared/<TUNNEL_ID>.json
```

### Step 2: List Tunnels (optional)
```bash
cloudflared tunnel list
```

## Configure Tunnel

### Step 1: Create Config Directory
```bash
sudo mkdir -p /etc/cloudflared
```

### Step 2: Create Configuration File
```bash
sudo nano /etc/cloudflared/config.yml
```

### Basic Configuration (Single Domain)
```yaml
tunnel: <YOUR_TUNNEL_ID>
credentials-file: /home/<username>/.cloudflared/<YOUR_TUNNEL_ID>.json

ingress:
  - hostname: doctor.yourdomain.com
    service: http://localhost:3000
  - service: http_status:404
```

### Advanced Configuration (Multiple Subdomains)
```yaml
tunnel: <YOUR_TUNNEL_ID>
credentials-file: /home/<username>/.cloudflared/<YOUR_TUNNEL_ID>.json

ingress:
  # API Backend
  - hostname: api.yourdomain.com
    service: http://localhost:3000
    originRequest:
      noTLSVerify: true

  # Doctor Dashboard
  - hostname: dashboard.yourdomain.com
    service: http://localhost:3001

  # Catch-all rule (required)
  - service: http_status:404
```

### Configuration with Path Routing
```yaml
tunnel: <YOUR_TUNNEL_ID>
credentials-file: /home/<username>/.cloudflared/<YOUR_TUNNEL_ID>.json

ingress:
  # Route /api/* to backend
  - hostname: yourdomain.com
    path: /api/*
    service: http://localhost:3000

  # Route everything else to frontend
  - hostname: yourdomain.com
    service: http://localhost:3001

  - service: http_status:404
```

## DNS Configuration

### Route DNS to Tunnel

#### Option 1: Automatic (Recommended)
```bash
cloudflared tunnel route dns doctor-appointment doctor.yourdomain.com
```

For multiple subdomains:
```bash
cloudflared tunnel route dns doctor-appointment api.yourdomain.com
cloudflared tunnel route dns doctor-appointment dashboard.yourdomain.com
```

#### Option 2: Manual
1. Log in to Cloudflare Dashboard
2. Go to DNS settings for your domain
3. Add CNAME records:
   - Name: `doctor` (or `api`, `dashboard`, etc.)
   - Content: `<TUNNEL_ID>.cfargotunnel.com`
   - Proxy status: Proxied (orange cloud)

### Verify DNS
```bash
nslookup doctor.yourdomain.com
# or
dig doctor.yourdomain.com
```

## Run Tunnel

### Test Tunnel First
```bash
cloudflared tunnel run doctor-appointment
```

If successful, you should see:
```
Connection registered
```

Test by visiting: `https://doctor.yourdomain.com/health`

### Install as System Service

#### Step 1: Stop Test Tunnel
Press `Ctrl+C` to stop the test tunnel.

#### Step 2: Install Service
```bash
sudo cloudflared service install
```

#### Step 3: Start Service
```bash
sudo systemctl start cloudflared
sudo systemctl enable cloudflared
```

#### Step 4: Check Status
```bash
sudo systemctl status cloudflared
```

### View Logs
```bash
# Real-time logs
sudo journalctl -u cloudflared -f

# Last 100 lines
sudo journalctl -u cloudflared -n 100

# Logs from today
sudo journalctl -u cloudflared --since today
```

## Tunnel Management

### Start/Stop/Restart Service
```bash
sudo systemctl start cloudflared
sudo systemctl stop cloudflared
sudo systemctl restart cloudflared
```

### Update Configuration
```bash
# Edit config
sudo nano /etc/cloudflared/config.yml

# Restart to apply changes
sudo systemctl restart cloudflared
```

### Delete Tunnel
```bash
# Stop and disable service
sudo systemctl stop cloudflared
sudo systemctl disable cloudflared

# Uninstall service
sudo cloudflared service uninstall

# Delete tunnel
cloudflared tunnel delete doctor-appointment

# Remove DNS records
cloudflared tunnel route dns delete doctor-appointment doctor.yourdomain.com
```

## Cloudflare Dashboard Configuration

### Access Settings
1. Log in to Cloudflare Dashboard
2. Select your domain
3. Go to "Traffic" > "Cloudflare Tunnel"
4. You should see your tunnel listed

### Configure Tunnel in Dashboard (Alternative)
1. Click on tunnel name
2. Edit configuration
3. Add public hostnames
4. Set service URLs

## Security Best Practices

### 1. Use Cloudflare Access (Optional)
Protect your dashboard with Cloudflare Access:
```yaml
tunnel: <TUNNEL_ID>
credentials-file: /home/<username>/.cloudflared/<TUNNEL_ID>.json

ingress:
  - hostname: dashboard.yourdomain.com
    service: http://localhost:3001
    originRequest:
      access:
        required: true
        teamName: your-team-name
        audTag: <AUD_TAG>
```

### 2. IP Whitelisting (Cloudflare Dashboard)
1. Go to Security > WAF
2. Create firewall rule
3. Whitelist only required IPs for sensitive endpoints

### 3. Rate Limiting
Configure in Cloudflare Dashboard under Security > Rate Limiting

## Troubleshooting

### Issue: Tunnel Not Connecting
**Check:**
```bash
# Verify service is running
sudo systemctl status cloudflared

# Check logs
sudo journalctl -u cloudflared -n 50

# Test configuration
cloudflared tunnel ingress validate

# Test tunnel manually
cloudflared tunnel run doctor-appointment
```

### Issue: DNS Not Resolving
**Solutions:**
1. Wait 5-10 minutes for DNS propagation
2. Clear DNS cache: `sudo systemd-resolve --flush-caches`
3. Verify CNAME record in Cloudflare Dashboard
4. Check tunnel routing: `cloudflared tunnel route dns`

### Issue: 502 Bad Gateway
**Causes:**
- Backend not running on specified port
- Incorrect service URL in config
- Firewall blocking local connections

**Check:**
```bash
# Test if backend is running
curl http://localhost:3000/health

# Check if port is listening
sudo netstat -tulpn | grep 3000

# Review cloudflared logs
sudo journalctl -u cloudflared -f
```

### Issue: 403 Forbidden
**Causes:**
- Cloudflare security settings too strict
- Bot protection blocking requests

**Solutions:**
1. Go to Cloudflare Dashboard > Security
2. Adjust security level
3. Add webhook IPs to allowlist

### Issue: Webhooks Not Receiving
**Check:**
1. Cloudflared service running
2. Backend listening on correct port
3. Webhook URL matches domain
4. Cloudflare proxy enabled (orange cloud)

## Performance Optimization

### Connection Pooling
```yaml
tunnel: <TUNNEL_ID>
credentials-file: /home/<username>/.cloudflared/<TUNNEL_ID>.json

# Add these settings
originRequest:
  connectTimeout: 30s
  tcpKeepAlive: 30s
  noHappyEyeballs: false
  keepAliveTimeout: 90s
  keepAliveConnections: 100

ingress:
  - hostname: doctor.yourdomain.com
    service: http://localhost:3000
  - service: http_status:404
```

### Enable HTTP/2
```yaml
ingress:
  - hostname: doctor.yourdomain.com
    service: http://localhost:3000
    originRequest:
      httpVersion: "2"
```

## Monitoring

### Check Tunnel Status
```bash
# Via systemd
sudo systemctl status cloudflared

# Via Cloudflare CLI
cloudflared tunnel info doctor-appointment
```

### Metrics and Analytics
View in Cloudflare Dashboard:
1. Go to Analytics & Logs
2. Select your tunnel
3. View traffic, requests, and errors

## Cost

- Cloudflared: **FREE**
- Cloudflare Free Plan: **FREE**
  - Unlimited bandwidth
  - Basic DDoS protection
  - SSL certificates included
  - CDN included

## Alternative: Quick Tunnel (Development Only)

For quick testing without full setup:
```bash
cloudflared tunnel --url http://localhost:3000
```

This provides a temporary URL like: `https://random-name.trycloudflare.com`

**Note:** Do NOT use quick tunnels for production - URLs change on restart.

## Resources

- [Cloudflared Documentation](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)
- [Tunnel Configuration Reference](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/configuration/)
- [Cloudflare Community Forum](https://community.cloudflare.com/)

---

**Next Steps:**
1. Configure webhooks with your tunnel URL
2. Test webhook delivery
3. Monitor logs during testing
4. Set up monitoring and alerts
