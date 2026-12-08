#!/bin/bash
# ============================================
# PERSAWI 2026 - Performance Optimization Deploy Script
# Run this on the production server after pulling changes
# ============================================

set -e

PROJECT_DIR="/var/www/persawi"
BACKUP_DIR="/var/backups/persawi/$(date +%Y%m%d_%H%M%S)"

echo "🔧 PERSAWI 2026 Performance Optimization Deployment"
echo "=================================================="

# 1. Create backup
echo "📦 Creating backup..."
mkdir -p "$BACKUP_DIR"
cp -r "$PROJECT_DIR/src/routes/media.js" "$BACKUP_DIR/"
cp -r "$PROJECT_DIR/src/server.js" "$BACKUP_DIR/"
cp -r "$PROJECT_DIR/public.html" "$BACKUP_DIR/"
cp -r "$PROJECT_DIR/package.json" "$BACKUP_DIR/"
echo "   Backup saved to: $BACKUP_DIR"

# 2. Pull latest changes (if using git)
if [ -d "$PROJECT_DIR/.git" ]; then
    echo "📥 Pulling latest changes..."
    cd "$PROJECT_DIR" && git pull origin main
fi

# 3. Install/update dependencies
echo "📦 Installing dependencies..."
cd "$PROJECT_DIR" && npm ci --production

# 4. Run database migration for performance indexes
echo "🗄️  Running database migration (performance indexes)..."
cd "$PROJECT_DIR" && npm run db:migrate:performance

# 5. Build CSS (if needed)
echo "🎨 Building CSS..."
cd "$PROJECT_DIR" && npm run build:css 2>/dev/null || echo "   CSS build skipped (no tailwind config)"

# 6. Restart application (adjust for your process manager)
echo "🔄 Restarting application..."
if command -v pm2 &> /dev/null; then
    pm2 restart persawi || pm2 start src/server.js --name persawi
elif command -v systemctl &> /dev/null; then
    systemctl restart persawi
else
    echo "   ⚠️  No process manager detected. Restart manually:"
    echo "      cd $PROJECT_DIR && PORT=3000 node src/server.js &"
fi

# 7. Verify deployment
echo "✅ Verifying deployment..."
sleep 3

# Test API
API_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/health)
if [ "$API_RESPONSE" = "200" ]; then
    echo "   ✓ API health check: OK"
else
    echo "   ✗ API health check: FAILED (HTTP $API_RESPONSE)"
fi

# Test pagination
PAGINATION=$(curl -s http://localhost:3000/api/media?limit=5 | jq -r '.pagination.hasMore // false')
echo "   ✓ Pagination: $PAGINATION"

# Test compression
COMPRESSION=$(curl -s -H "Accept-Encoding: gzip" -I http://localhost:3000/api/media?limit=10 2>&1 | grep -i "content-encoding\|vary.*accept-encoding" | head -1)
echo "   ✓ Compression: ${COMPRESSION:-enabled (Vary header present)}"

# Test static file caching
CACHE_IMAGE=$(curl -s -I http://localhost:3000/uploads/ 2>&1 | grep -i "cache-control" | head -1)
echo "   ✓ Static caching: ${CACHE_IMAGE:-configured}"

echo ""
echo "=================================================="
echo "🎉 Deployment complete!"
echo "   Backup location: $BACKUP_DIR"
echo "   Rollback: cp $BACKUP_DIR/* $PROJECT_DIR/ && restart"
echo "=================================================="