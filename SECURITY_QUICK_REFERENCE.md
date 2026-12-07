# Security Fixes - Quick Reference Guide

## 🚀 For Developers

### Input Validation (Findings 1 & 2)
**When adding new API endpoints with IDs in URLs:**

```javascript
// ❌ DON'T - Unsanitized input
const response = await api.get(`/products/${productId}/details`);

// ✅ DO - Validate first
const validateId = (id, paramName = 'ID') => {
  const numericId = parseInt(id, 10);
  if (!Number.isInteger(numericId) || numericId <= 0 || numericId.toString() !== id.toString()) {
    throw new Error(`Invalid ${paramName}: must be a positive integer`);
  }
  return numericId;
};

const validProductId = validateId(productId, 'productId');
const response = await api.get(`/products/${validProductId}/details`);
```

**What it blocks:**
- Path traversal: `../admin`, `../../secret`
- SQL injection attempts: `1; DROP TABLE`
- Hex/octal: `0x1234`, `0o777`
- Negative numbers: `-1`
- Floats: `1.5`

---

## 🐳 For DevOps

### Docker Build
**Container now runs as non-root user `nodejs` (UID 1001)**

**Verify after deployment:**
```bash
# Check container user
docker exec <container-id> whoami
# Expected output: nodejs

# Check UID
docker exec <container-id> id
# Expected output: uid=1001(nodejs) gid=1001(nodejs)

# Verify file permissions
docker exec <container-id> ls -la /app
# App files should be owned by nodejs:nodejs
```

**Troubleshooting:**
- If file permissions fail, container won't start
- Check logs: `docker logs <container-id>`
- Uploads/logs directories must be writable by UID 1001

---

## 🌐 For System Administrators

### CORS Configuration
**REQUIRED: Set CORS_ORIGIN environment variable in production**

**Single origin:**
```env
CORS_ORIGIN=https://amazon.yourdomain.com
```

**Multiple origins (comma-separated):**
```env
CORS_ORIGIN=https://amazon.yourdomain.com,https://admin.yourdomain.com,https://mobile.yourdomain.com
```

**What happens if not set:**
- Warning logged: "CORS_ORIGIN not configured. CORS will reject all cross-origin requests."
- All cross-origin requests will be blocked (fail-secure)
- Same-origin requests still work

**Testing CORS:**
```bash
# Should succeed (if origin in allowlist)
curl -H "Origin: https://amazon.yourdomain.com" \
     -H "Access-Control-Request-Method: GET" \
     -X OPTIONS \
     https://api.yourdomain.com/api/v1/health

# Should fail (403)
curl -H "Origin: https://malicious-site.com" \
     -X OPTIONS \
     https://api.yourdomain.com/api/v1/health
```

---

## 📦 For CI/CD Pipeline

### Docker Build Changes
**npm install now uses `--ignore-scripts` flag**

**What changed:**
```dockerfile
# Before
RUN npm ci --omit=dev

# After
RUN npm ci --omit=dev --ignore-scripts
```

**Impact:**
- ✅ Prevents arbitrary code execution during install
- ✅ All current dependencies work without scripts
- ⚠️ If adding NEW dependencies that require lifecycle scripts, review carefully

**New dependencies checklist:**
1. Check if package has `install`, `preinstall`, or `postinstall` scripts
2. If yes, verify scripts are legitimate (not malicious)
3. Document exception and why it's needed
4. Consider alternatives that don't require scripts

---

## 🔐 Security Checklist

### Pre-Deployment
- [ ] `CORS_ORIGIN` set in production `.env`
- [ ] `.env` file excluded from source control
- [ ] `.dockerignore` includes sensitive files
- [ ] Docker image built with new Dockerfile
- [ ] Container runs as `nodejs` user (verify with `whoami`)

### Post-Deployment
- [ ] Test valid API requests work
- [ ] Test invalid IDs are rejected (check logs)
- [ ] Test unauthorized CORS origins rejected
- [ ] Monitor error logs for validation failures
- [ ] Security scan Docker image (`trivy`, `snyk`)

---

## 🚨 Common Issues

### Issue: Container fails to start
**Symptom:** Container exits immediately
**Cause:** File permissions incorrect for `nodejs` user
**Fix:** 
```dockerfile
# Ensure this runs BEFORE USER nodejs
RUN chown -R nodejs:nodejs /app
```

### Issue: CORS errors in production
**Symptom:** Browser shows "CORS policy blocked"
**Cause:** `CORS_ORIGIN` not set or incorrect
**Fix:**
1. Check server logs for: "CORS_ORIGIN not configured"
2. Set environment variable with correct origin
3. Restart server
4. Origins must match EXACTLY (including https://)

### Issue: API validation errors
**Symptom:** "Invalid productId: must be a positive integer"
**Cause:** Frontend passing non-integer ID
**Fix:**
1. Check where ID comes from (URL param, state, etc.)
2. Ensure ID is converted to number before API call
3. Valid: `validateId(123)` or `validateId("123")`
4. Invalid: `validateId("abc")`, `validateId(undefined)`

### Issue: Uploads not persisting
**Symptom:** Uploaded files disappear after container restart
**Cause:** Need volume mount for uploads directory
**Fix:**
```bash
docker run -v /host/uploads:/app/uploads cccp-amazon-server
```

---

## 📊 Monitoring

### What to Monitor
1. **Validation Errors:** Spike in "Invalid ID" errors may indicate attack
2. **CORS Rejections:** Log unauthorized origin attempts
3. **Container Restarts:** May indicate permission issues
4. **npm Audit:** Run regularly for new vulnerabilities

### Log Patterns
```bash
# Watch for validation errors
docker logs -f <container> | grep "Invalid"

# Watch for CORS warnings
docker logs -f <container> | grep "CORS_ORIGIN"

# Check container user
docker logs <container> | head -20
```

---

## 🔄 Rollback Plan

If issues occur:

1. **Frontend validation causing issues:**
   ```bash
   git revert <commit-hash>  # Revert questionApi.js changes
   npm run build
   ```

2. **Docker issues:**
   ```bash
   # Use previous image
   docker pull cccp-amazon-server:<previous-tag>
   docker run cccp-amazon-server:<previous-tag>
   ```

3. **CORS issues:**
   ```env
   # Temporarily allow all (NOT for production long-term)
   CORS_ORIGIN=*
   ```

---

## 📞 Support

**Security Issues:** Contact DevSecOps team immediately  
**Deployment Issues:** Check CI/CD pipeline logs  
**Documentation:** See `SECURITY_FIX_VERIFICATION.md` for detailed report

---

**Last Updated:** December 7, 2026  
**Version:** 1.0
