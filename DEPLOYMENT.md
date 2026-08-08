# PADOG.com Production Deployment Guide

## Prerequisites

- Docker & Docker Compose installed
- SSL certificates (self-signed or from Let's Encrypt)
- Domain configured (padog.com)
- VPS or cloud server (recommended: AWS EC2, DigitalOcean, Linode)
- 2GB RAM minimum, 2 CPU cores

## 1. Pre-Deployment Checklist

- [ ] All secrets in `.env` file (never commit)
- [ ] SSL certificates ready (`ssl/cert.pem`, `ssl/key.pem`)
- [ ] Database backups of production data
- [ ] Stripe keys verified (live keys for production)
- [ ] Email SMTP configured
- [ ] DNS records pointing to server
- [ ] CDN setup for images (AWS S3, Cloudflare)

## 2. Server Setup

### SSH to Server
```bash
ssh -i ~/.ssh/padog-deploy.pem ubuntu@your-server-ip
```

### Install Docker & Docker Compose
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### Clone Repository
```bash
mkdir -p /app && cd /app
git clone https://github.com/yourusername/padog.git
cd padog
```

## 3. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit with production values
nano .env
```

### Required `.env` Values
```
NODE_ENV=production
STRIPE_SECRET_KEY=sk_live_YOUR_PRODUCTION_KEY
STRIPE_PUBLISHABLE_KEY=pk_live_YOUR_PRODUCTION_KEY
ADMIN_PASSWORD=STRONG_PASSWORD_HERE
CJ_SANDBOX_MODE=false
DOMAIN=padog.com
```

## 4. SSL Certificates

### Option A: Let's Encrypt (Recommended)
```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot certonly --standalone -d padog.com -d www.padog.com

# Copy certificates
sudo mkdir -p ssl
sudo cp /etc/letsencrypt/live/padog.com/fullchain.pem ssl/cert.pem
sudo cp /etc/letsencrypt/live/padog.com/privkey.pem ssl/key.pem
sudo chown $USER:$USER ssl/*
```

### Option B: Self-Signed (For Testing)
```bash
mkdir -p ssl
openssl req -x509 -newkey rsa:4096 -nodes -out ssl/cert.pem -keyout ssl/key.pem -days 365
```

### Auto-Renewal (Let's Encrypt)
```bash
sudo crontab -e
# Add: 0 0 * * * certbot renew --quiet && systemctl reload docker
```

## 5. Database Preparation

### Migrate from JSON (Recommended)
```bash
# PostgreSQL
docker run -d \
  --name padog-postgres \
  -e POSTGRES_DB=padog \
  -e POSTGRES_PASSWORD=strong_password \
  -p 5432:5432 \
  postgres:15-alpine

# MySQL
docker run -d \
  --name padog-mysql \
  -e MYSQL_DATABASE=padog \
  -e MYSQL_ROOT_PASSWORD=strong_password \
  -p 3306:3306 \
  mysql:8
```

### Import JSON data to database
```bash
# Use migration script (to be created)
node scripts/migrate-json-to-db.js
```

## 6. Start Services

```bash
# Build and start all services
docker-compose up -d

# Verify containers are running
docker-compose ps

# Check logs
docker-compose logs -f padog-app
```

## 7. Verify Deployment

```bash
# Health check
curl https://padog.com/health

# Admin panel
curl -u admin:PASSWORD https://padog.com/admin.html

# API test
curl https://padog.com/api/admin/dashboard
```

## 8. Monitoring & Maintenance

### View Logs
```bash
# Application logs
docker-compose logs -f padog-app

# Nginx logs
docker-compose logs -f nginx

# Redis logs
docker-compose logs -f redis
```

### Database Backups
```bash
# PostgreSQL backup
docker exec padog-postgres pg_dump -U postgres padog > backup-$(date +%Y%m%d).sql

# MySQL backup
docker exec padog-mysql mysqldump -u root -p padog > backup-$(date +%Y%m%d).sql
```

### Monitor Resources
```bash
# CPU, Memory, Network
docker stats

# Disk usage
df -h
```

## 9. Scaling for Production

### Reverse Proxy Load Balancing
```yaml
upstream padog_backend {
  least_conn;
  server padog-app1:8990;
  server padog-app2:8990;
  server padog-app3:8990;
  keepalive 32;
}
```

### Database Replication
- Set up PostgreSQL or MySQL replication
- Configure read replicas for analytics queries
- Use database connection pooling (PgBouncer, ProxySQL)

### Caching Strategy
- Redis for session storage
- Cloudflare for static assets
- Browser caching (Cache-Control headers)

## 10. Security Hardening

### Firewall Rules
```bash
# UFW (Ubuntu)
sudo ufw default deny incoming
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### Fail2ban (IP Blocking)
```bash
sudo apt install fail2ban
sudo systemctl start fail2ban
```

### Update Dependencies
```bash
# Daily
docker pull node:18-alpine
docker-compose up -d
```

### Regular Audits
```bash
# Check for vulnerabilities
npm audit
npm audit fix

# Keep Docker images updated
docker system prune -a
```

## 11. Disaster Recovery

### Automated Backups
```bash
# Cron job for daily backups
0 2 * * * /app/padog/scripts/backup.sh
```

### Restore from Backup
```bash
# Stop services
docker-compose down

# Restore database
psql -U postgres padog < backup-20240101.sql

# Restart
docker-compose up -d
```

## 12. Performance Optimization

### Nginx Caching
- Static assets: 30 days
- API responses: configurable per endpoint
- Gzip compression enabled

### Database Indexing
```sql
CREATE INDEX idx_orders_date ON orders(createdAt);
CREATE INDEX idx_orders_customer ON orders(customer_email);
CREATE INDEX idx_cart_user ON carts(user_id);
```

### CDN Configuration
- Point image URLs to Cloudflare or AWS CloudFront
- Enable automatic optimization and WebP format

## Troubleshooting

### Port 8990 already in use
```bash
sudo lsof -i :8990
kill -9 <PID>
```

### Nginx 502 Bad Gateway
```bash
# Check if app is running
docker-compose ps padog-app

# Restart app
docker-compose restart padog-app
```

### SSL Certificate expired
```bash
# Check expiration
sudo certbot certificates

# Renew manually
sudo certbot renew --force-renewal
```

### Database connection errors
```bash
# Test connection
docker-compose exec padog-app npm run test:db

# Check database logs
docker-compose logs -f postgres
```

## Support & Monitoring

- **Uptime Monitoring**: Setup UptimeRobot or Pingdom
- **Error Tracking**: Configure Sentry integration
- **Performance**: Use New Relic or Datadog
- **Logs**: CloudWatch or ELK Stack

## Deployment Checklist

- [ ] Server security configured
- [ ] SSL certificates installed
- [ ] Environment variables set
- [ ] Database migrated and backed up
- [ ] Docker containers running
- [ ] Health checks passing
- [ ] Admin panel accessible
- [ ] API endpoints responding
- [ ] Monitoring tools active
- [ ] Backups scheduled
- [ ] Team trained on procedures

---

**Deployed to Production:** [DATE]
**Deployed by:** [NAME]
**Version:** [COMMIT HASH]
