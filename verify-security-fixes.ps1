#!/usr/bin/env pwsh
# Security Fixes Verification Script
# Run this to verify all 7 SonarQube findings have been fixed

$ErrorActionPreference = "Continue"
$passCount = 0
$failCount = 0

function Test-Result {
    param([string]$Name, [bool]$Pass)
    if ($Pass) {
        Write-Host "[PASS] $Name" -ForegroundColor Green
        $script:passCount++
    } else {
        Write-Host "[FAIL] $Name" -ForegroundColor Red
        $script:failCount++
    }
}

Write-Host "`n=== SECURITY FIX VERIFICATION ===" -ForegroundColor Cyan

# Test 1-2: Input Validation
Write-Host "`nTesting Input Validation..." -ForegroundColor Yellow
$content = Get-Content "client\src\services\questionApi.js" -Raw
Test-Result "validateId function exists" ($content -match "validateId")
Test-Result "Integer validation present" ($content -match "Number.isInteger")
Test-Result "Positive check present" ($content -match "numericId <= 0")

# Test 3: .dockerignore
Write-Host "`nTesting .dockerignore..." -ForegroundColor Yellow
$content = Get-Content "server\.dockerignore" -Raw
Test-Result "Not corrupted" (-not ($content -match "Set-Content"))
Test-Result "Excludes node_modules" ($content -match "node_modules")
Test-Result "Excludes .env" ($content -match "\.env")
Test-Result "Excludes .git" ($content -match "\.git")

# Test 4: npm --ignore-scripts
Write-Host "`nTesting npm --ignore-scripts..." -ForegroundColor Yellow
$content = Get-Content "server\Dockerfile" -Raw
Test-Result "--ignore-scripts flag present" ($content -match "--ignore-scripts")

# Test 5: CORS
Write-Host "`nTesting CORS configuration..." -ForegroundColor Yellow
$content = Get-Content "server\server.js" -Raw
Test-Result "Wildcard removed" (-not ($content -match "origin: '\*'"))
Test-Result "CORS_ORIGIN used" ($content -match "CORS_ORIGIN")
Test-Result "Split for multiple origins" ($content -match "split")

$content = Get-Content "server\config\env.js" -Raw
Test-Result "CORS_ORIGIN in env schema" ($content -match "CORS_ORIGIN")

# Test 6: Non-root user
Write-Host "`nTesting Docker non-root user..." -ForegroundColor Yellow
$content = Get-Content "server\Dockerfile" -Raw
Test-Result "Creates nodejs user" ($content -match "adduser.*nodejs")
Test-Result "USER directive present" ($content -match "USER nodejs")
Test-Result "chown present" ($content -match "chown.*nodejs")

# Test 7: Build verification
Write-Host "`nTesting builds..." -ForegroundColor Yellow
Write-Host "Running frontend lint..."
Push-Location client
npm run lint 2>&1 | Out-Null
Test-Result "Frontend lint passed" ($LASTEXITCODE -eq 0)
Pop-Location

Write-Host "Running frontend build..."
Push-Location client
npm run build 2>&1 | Out-Null
Test-Result "Frontend build passed" ($LASTEXITCODE -eq 0)
Pop-Location

# Summary
Write-Host "`n=== SUMMARY ===" -ForegroundColor Cyan
Write-Host "Passed: $passCount" -ForegroundColor Green
Write-Host "Failed: $failCount" -ForegroundColor Red

if ($failCount -eq 0) {
    Write-Host "`nALL TESTS PASSED!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "`nSOME TESTS FAILED" -ForegroundColor Red
    exit 1
}
