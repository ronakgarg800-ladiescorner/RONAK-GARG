# Ladies Corner — Production Architecture & Launch Handbook
#### Enterprise Deployment Guide for Real-World Scalable Launch
**Bootstrapped Account Operator:** `ronakgarg800@gmail.com`  
**Base Release version:** `1.0.0`  
**Production Platform Context:** Full-Stack Node.js Express Server + Vite SPA on Cloud Run & Firebase Firestore DB

---

## 1. Production Architecture Overview

The production deployment architecture utilizes a highly scalable, serverless container pattern with edge CDN distribution, guaranteeing high availability, low-latency, and safe offline operation.

```
                  ┌────────────────────────┐
                  │   Google DNS (GCP)     │
                  └───────────┬────────────┘
                              │ HTTPS
                  ┌───────────▼────────────┐
                  │ Cloud CDN (Asia-East1) │
                  └───────────┬────────────┘
                              │ Proxy / Routing
             ┌────────────────┴────────────────┐
             ▼ (Dynamic API Webhooks)          ▼ (Static Assets HTML/CSS)
    ┌─────────────────┐               ┌─────────────────┐
    │ Google Cloud Run│ http          │Firebase Hosting │
    │ (Express Engine)◄───────────────┤ (Client Assets) │
    └────────┬────────┘               └─────────────────┘
             │ Admin SDK
             ├────────────────────────┬────────────────────────┐
             ▼                        ▼                        ▼
    ┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
    │Firestore DB Prod│      │Firebase Storage │      │ Razorpay Secure │
    │ (Region-Multi)  │      │ (Boutique CDN)  │      │ (Live Payments) │
    └─────────────────┘      └─────────────────┘      └─────────────────┘
```

*   **Frontend Distribution**: Clients request static bundle file caches directly from **Firebase Hosting (Cloud CDN Edge)**. The index.html asset, stylesheet structures, and client application bundles reside globally distributed across Anycast nodes.
*   **Backend Dynamic Pipeline**: Dynamic API router requests (`/api/*`), inventory syncs, user authentications, and active AR Try-On mapping queries proxy directly to **Google Cloud Run container clusters**.
*   **Persistent Storage Engine**: Handled securely via **Firebase Firestore Production Database** multi-region nodes. No client machines possess write configurations on administrative indexes.

---

## 2. Environment Management & Secrets Policy

We run three distinctly isolated logical environments managed through GCP Secret Manager.

| Parameter | Development | Staging | Production |
| :--- | :--- | :--- | :--- |
| **GCP Project ID** | `ladies-corner-dev` | `ladies-corner-staging` | `ladies-corner-aura` |
| **Firestore Database Mode** | Native Test-rules | Native Staging-rules | Enterprise Secure-rules |
| **Razorpay endpoint Mode** | `rzp_test` accounts | `rzp_test` accounts | `rzp_live` credentials |
| **Scale Constraints** | `0 - 2` container nodes | `1 - 5` container nodes | `2 - 50` container nodes (min-warm) |
| **Backup Cadence** | Manual on-demand | Weekly automated | Daily automated (23:00 IST) |

### Hardening API Keys & Secrets Access
All third-party credentials (Razorpay Token Secrets, Client Admin secrets, Gemini Private key, Firebase private keys) are injected into the environment strictly at runtime using **Google Secret Manager** mount pathways, avoiding disk exposures:
```bash
# Mounting secrets dynamically inside Cloud Run
gcloud run services update ladies-corner-backend-production \
  --set-secrets="RAZORPAY_KEY_SECRET=RAZORPAY_PROD_SECRET:latest,GEMINI_API_KEY=GEMINI_PROD_KEY:latest"
```

---

## 3. High-Traffic & Flash Sales Scalability

Our systems are prepared to scale for heavy sales events (e.g., active Saffron promotions):
1.  **Warm-Instance Buffer**: A minimum of `2` container instances are kept continuously warm to bypass cold starts during sudden spike events.
2.  **Concurrency Optimization**: Each Cloud Run node handles up to `80` concurrent requests before triggering auto-scale.
3.  **Low-Latency Search Caching**: Inside our custom `/api/beauty/search` endpoint:
    *   Fresh catalog matching is stored in a micro in-memory Cache (`cachedSearchProducts`), bypassing expensive Firestore queries during intensive search volumes.
    *   Cache TTL of 10 seconds shields database reads during flash-traffic.
4.  **CDN Header Cache-Controls**: Media and asset routes use optimized HTTP response parameters:
    *   `Cache-Control: public, max-age=31536000, immutable` for static icons and images.

---

## 4. Comprehensive CI/CD Pipeline Setup

Our automated deploy pipeline is fully defined in `.github/workflows/deploy.yml` with the following automated lifecycle checks:

1.  **Lint & Types Validation Auditing**: Every push forces validation checks (`npm run lint` and `tsc --noEmit`). If any linter warning exists, the build halts.
2.  **Docker Compiling Trial**: Compiles the Express + Vite bundle into a production-grade container.
3.  **Secure Google Cloud Federated Deploy**: Authenticates safely without static GCP tokens via OIDC Identity Provider integrations.
4.  **Health Check Endpoint Ping**: After deployment finishes, the CI environment attempts to curl the dynamic service URL endpoint (`/api/health`). It asserts status code `200` with `status: "ok"`.
5.  **Fault-Tolerant Automated Rollbacks**: If the dynamic target check fails, a automatic rollback scripts immediately shifts traffic to the previous stable revision:
    ```bash
    gcloud run services update-traffic ladies-corner-backend-production --to-revisions=LATEST-1
    ```

---

## 5. Security & Protection Hardening

The web application contains structural filters protecting user data:

*   **API Security Protection (Helmet)**: Sets standard HTTP protection indicators:
    *   `Strict-Transport-Security` enforces dynamic SSL.
    *   `X-Content-Type-Options: nosniff` defends against MIME sniffing.
    *   `X-Frame-Options: SAMEORIGIN` prevents clickjacking exploits.
*   **Selective Content Security Policy (CSP)**: Curated to strictly execute authorized external sources:
    *   Scripts are white-listed to local domains and `https://checkout.razorpay.com`.
    *   Framing blocks arbitrary external domains.
*   **Custom API Rate Limiting**: Our in-memory sliding window rate limiter protects admin entry endpoints by restricting IPs to `200` requests/minute.
*   **Role-Based Firestore Governance**: Secured in `firestore.rules`.
    *   Write endpoints for products, custom coupons, transactional structures, and log tables are restricted strictly to authorized `/adminUsers` or designated operator `ronakgarg800@gmail.com`.
    *   Standard users can write specifically to their own sub-collections (`/users/{userId}/*` and support/wishlist assets).

---

## 6. Backup & Disaster Recovery Blueprint

Our production state is backed up daily to prevent data loss.

### Firestore Automated Backup Script
Firestore native backups run continuously via a daily Cloud Scheduler cron trigger.
*   **Cron Trigger schedule**: `0 23 * * *` (Daily at 11:00 PM IST)
*   **Backup Command Execution**:
    ```bash
    gcloud firestore export gs://ladies-corner-backups-bucket --project=ladies-corner-aura
    ```

### Disaster Recovery Rollback Workflow
In the event of database failure or corrupted state injection:
1.  **Lock administrative modifications**: Temporarily adjust Firestore rules to read-only.
2.  **Restore command application**:
    ```bash
    gcloud firestore import gs://ladies-corner-backups-bucket/firestore/[BACKUP_TIMESTAMP_ID]/ --project=ladies-corner-aura
    ```
3.  **Validate recovery**: Send custom automated test requests to `/api/health` and product retrieval routes.

---

## 7. App Store & Mobile Release Configuration

### Android Build Configuration
1.  **Product Release Signing Configuration** (`/android/app/build.gradle`):
    ```gradle
    signingConfigs {
        release {
            storeFile file("ladies-corner-release-key.jks")
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias "ladies-corner-prod-alias"
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
    ```
2.  **Deep-Linking App Association** (Deep Android app interactions configured inside `/android/app/src/main/AndroidManifest.xml`):
    ```xml
    <intent-filter android:autoVerify="true">
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data android:scheme="https" android:host="ladies-corner.com" android:pathPrefix="/products" />
    </intent-filter>
    ```

### Production Assets
*   **Icons Requirements**: Multi-dpi icons extracted from our SVG master asset:
    *   `mipmap-hdpi` (72x72) | `mipmap-xhdpi` (96x96) | `mipmap-xxhdpi` (144x144) | `mipmap-xxxhdpi` (192x192).
*   **Splash Screen**: Styled with dark cosmic backgrounds matching our design theme for immediate screen presentation.

---

## 8. Client Performance & Logging Telemetry

Our production monitoring pipeline is integrated directly into the dashboard console:
1.  **Vitals Report Endpoint**: Dynamic endpoint `/api/monitor/report` receives CPU, crash dumps, and local render latency logs immediately from client components.
2.  **Unified Logger**: Client-facing errors publish events directly into the `systemLogs` Firestore collection (visible instantly on the admin dashboard's operations tab).
3.  **Active Error Level Alerts**: Errors of level `error` notify administrators instantaneously when high operational thresholds occur.

---

## 9. Legal & Compliance Structures

To guarantee immediate legal readiness for real-world consumer operations:
*   **GST Invoice Support**: Invoices are deterministically computed on checkout:
    ```js
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const gstAmount = Math.round(subtotal * 0.18); // 18% standard GST rate in India
    const invoiceTotal = subtotal + gstAmount;
    ```
*   **Direct Refund Policies**: Standard return timelines are capped at 7 days from successful delivery. Returns must be logged by verified users and processed on the `/admin/returns` dashboard.
*   **Legal Documents**:
    *   `/privacy-policy` documents SSL practices, user data retention scopes, and encryption levels.
    *   `/terms-and-conditions` states intellectual rights of the AR Try-On beauty mirror and payment policies via Razorpay.

---

## 10. QA & Pre-Launch Validation Checklist

Before removing the pre-launch banner, QA personnel must perform and log these verification steps:

*   [ ] **Validation of checkout flow**: Log in as a test user, request shade recommendation, add to cart, and assert successful mock transaction.
*   [ ] **Verification of webhook state**: Assert that Razorpay webhooks successfully transition order status from `payment_pending` to `Paid` on live payloads.
*   [ ] **Security penetration checks**: Send oversized description payloads to product creation paths and confirm strict server denial.
*   [ ] **Rate-limit confirmations**: Attempt 250 requests under 40 seconds to `/api/admin/*` paths and assert receipt of `HTTP 429 Limit Exceeded` block. This confirms protection against malicious attacks.
*   [ ] **Offline support checking**: Turn on airplane mode on user device, and check that cached boutique images load seamlessly.

---

## 11. Maintenance & Operations Playbook

```
                  ┌───────────────────────────────┐
                  │ Operations Team Routine (Daily)│
                  └───────────────┬───────────────┘
                                  ▼
         ┌─────────────────────────────────────────────────┐
         │ Check Admin Automations console (System Alerts) │
         └────────────────────────┬────────────────────────┘
                                  ▼
         ┌─────────────────────────────────────────────────┐
         │ Scan Automated Logs for low stock alerts         │
         └────────────────────────┬────────────────────────┘
                                  ▼
     ┌────────────────────────────────────────────────────────┐
     │ Verify Daily Cloud Backup and telemetry log integrity │
     └────────────────────────────────────────────────────────┘
```

1.  **Daily Checking Procedures**:
    *   Log into the administrator console at `/admin/automations`.
    *   Verify there are zero level-error inputs inside the Telemetry logs section.
    *   Inspect latest dispatched automated campaign actions.
2.  **Regular Inventory Upkeep**:
    *   Run `Trigger Scan` for Low Stock Alerts weekly to verify warehouse replenishment.
3.  **Manual Cloud Backup Execution**:
    *   In the event of critical server updates, click `Firestore Backup` in the Automations interface first to store a manual rollback coordinate database image.

---
*End of release parameters manifest. Ready for immediate deployment.*
