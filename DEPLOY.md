# دليل النشر الكامل على cPanel — cPanel Deployment Guide (PC ZONE EGYPT)

This guide covers every step in **Arabic & English** to deploy **PC ZONE EGYPT** (Node.js + PostgreSQL + PWA) from GitHub to cPanel.

---

## Step 1: Create PostgreSQL Database & User in cPanel
### الخطوة ١: إنشاء قاعدة بيانات PostgreSQL ومستخدم في cPanel

1. Log in to **cPanel** and open **PostgreSQL Databases** (قواعد بيانات PostgreSQL).
2. Under **Create New Database**, enter `pczone_egypt` and click **Create Database**.
3. Under **PostgreSQL Users -> Add New User**, create a user (e.g., `cpaneluser_pczone`) with a strong password.
4. Under **Add User to Database**, select your user and database, and grant **ALL PRIVILEGES**.
5. Note your connection string:
   ```text
   postgresql://cpaneluser_pczone:STRONG_PASSWORD@localhost:5432/cpaneluser_pczone_egypt
   ```
6. Open **phpPgAdmin** (or cPanel Terminal) and run:
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   psql "$DATABASE_URL" -f database/seed.sql
   ```

---

## Step 2: Deploy from GitHub to cPanel
### الخطوة ٢: ربط ونشر المشروع من GitHub إلى cPanel

1. In cPanel, open **Git™ Version Control** -> Click **Create**.
2. Paste your GitHub repository URL (`https://github.com/YOUR_ORG/pc-zone-egypt.git`).
3. Set **Repository Path** to `/home/YOUR_CPANEL_USER/pczone-egypt`.
4. Click **Create**, then open **Manage -> Pull or Deploy -> Update from Remote**.

---

## Step 3: Configure `.env` in cPanel
### الخطوة ٣: إعداد ملف المتغيرات `.env`

1. In cPanel **File Manager**, navigate to `/home/YOUR_CPANEL_USER/pczone-egypt`.
2. Copy `.env.example` to `.env` (ensure hidden files are visible in File Manager Settings).
3. Edit `.env` with your production values:
   ```env
   PORT=3000
   NODE_ENV=production
   DATABASE_URL=postgresql://cpaneluser_pczone:STRONG_PASSWORD@localhost:5432/cpaneluser_pczone_egypt
   JWT_SECRET=GENERATE_A_RANDOM_64_CHARACTER_HEX_STRING
   CSRF_SECRET=GENERATE_ANOTHER_RANDOM_64_CHARACTER_HEX_STRING
   ADMIN_EMAIL=Youseftawfi454@gmail.com
   ADMIN_PASSWORD=CHANGE_THIS_TO_A_STRONG_ADMIN_PASSWORD
   INSTAPAY_NUMBER=010XXXXXXXX
   INSTAPAY_NAME=YOUR REAL NAME OR STORE NAME
   ```

---

## Step 4: Configure Node.js Application Selector & `.htaccess`
### الخطوة ٤: تشغيل تطبيق Node.js وإعداد `.htaccess`

1. In cPanel, open **Setup Node.js App** (إعداد تطبيق Node.js) -> Click **Create Application**.
2. Configure:
   - **Node.js version:** `20.x` (or `18.x+`)
   - **Application mode:** `Production`
   - **Application root:** `pczone-egypt/backend`
   - **Application URL:** your domain (e.g. `pczone-egypt.com`)
   - **Application startup file:** `server.js`
3. Click **Create**, then click **Run NPM Install** (or run `npm install --omit=dev` inside `pczone-egypt/backend` via Terminal).
4. Copy `/pczone-egypt/.htaccess` to `public_html/.htaccess` if your static root points to `public_html`, or let the Node.js Passenger app handle all traffic directly.
5. Click **Restart** in Setup Node.js App.

---

## Step 5: Automated GitHub -> cPanel Deployments
### الخطوة ٥: التحديث التلقائي من GitHub عند كل Push

1. Add the following **GitHub Repository Secrets** (`Settings -> Secrets and variables -> Actions`):
   - `CPANEL_HOST`: Your server IP or domain
   - `CPANEL_SSH_USER`: Your cPanel SSH username
   - `CPANEL_SSH_KEY`: Private SSH key authorized in cPanel **SSH Access**
   - `CPANEL_SSH_PORT`: `22` (or your host's custom SSH port)
2. Every push to `main` triggers `.github/workflows/deploy.yml`, pulls the latest code, installs production packages, and restarts Passenger (`touch tmp/restart.txt`).

---

## Mandatory Pre-Launch Security Checklist
### قائمة التحقق الأمني الإلزامية قبل الإطلاق

Before opening **PC ZONE EGYPT** to customers, verify every item below:

- [ ] **Set & Rotate `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`:** The server idempotently ensures the primary `full_admin` account exists in PostgreSQL on every startup without resetting other tables or staff users. Before public launch, set a strong custom `ADMIN_PASSWORD` in `.env` (and update `ADMIN_EMAIL` if desired), then restart the Node.js application so the new bcrypt hash is applied automatically.
- [ ] **Update `INSTAPAY_NUMBER` & `INSTAPAY_NAME`:** Set your real receiving InstaPay mobile number/IPA and registered recipient name inside `.env`.
- [ ] **Update `DATABASE_URL`:** Ensure PostgreSQL uses a dedicated least-privilege database user with a strong random password.
- [ ] **Regenerate `JWT_SECRET` & `CSRF_SECRET`:** Run `openssl rand -hex 32` twice and paste unique values into `.env`.
- [ ] **Verify SSL / HTTPS:** Ensure AutoSSL / Let's Encrypt is active on your domain so PWA installation and Service Workers operate properly.
- [ ] **Test InstaPay Upload & Order Flow:** Place a test order with a `.png` receipt and verify it loads inside `/admin` and can be approved/rejected.
