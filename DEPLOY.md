# MindSpring Cloud Deployment Guide (Shared Team Access)

Follow these steps once so all **Clinician / Admin** and **Patient Devices** share one live website and one shared PostgreSQL database. After this setup, patients registered or logged in on any laptop or tablet appear automatically on all connected laptops.

> **Important:** Make your GitHub repository **Private** because `db.json` contains initial patient seed records (which are imported into PostgreSQL once on first boot and blocked from public web downloads on the deployed site).

---

## Option 1: 1-Click Blueprint Deploy on Render (Recommended)

This repository includes [render.yaml](render.yaml), which creates both the **free PostgreSQL database** and the **Web Service** automatically.

1. **Upload the project folder to a Private GitHub repository**
   - Create a new **Private** repository on GitHub (for example, `mindspring-platform`).
   - Upload all files from this project folder (or run `git init`, `git add .`, `git commit -m "Initial commit"`, `git push`).
   - Do **not** include any local `*.db` files (`.gitignore` already excludes them).

2. **Deploy with Render Blueprint**
   - Sign in at [render.com](https://render.com) with GitHub.
   - Click **New +** -> **Blueprint**.
   - Select your private `mindspring-platform` repository and click **Apply**.
   - Render automatically creates:
     - `mindspring-db` (PostgreSQL)
     - `mindspring-platform` (Python/Gunicorn Web Service) with `DATABASE_URL` and `SECRET_KEY` wired automatically.

3. **Open the live website**
   - Wait 2-3 minutes for the build and initial startup to finish.
   - Open your Render URL (for example, `https://mindspring-platform.onrender.com`).
   - Confirm the green status dot in the top-right bar shows **"Cloud Sync Active (PostgreSQL)"** on hover.
   - Share that exact `https://...onrender.com` URL with your team or caregivers. Everyone opens this same URL instead of running `app.py` locally.

---

## Option 2: Manual Setup on Render

If you prefer creating services manually on Render:

1. Click **New +** -> **PostgreSQL** -> Plan **Free** -> Create Database.
2. Copy the database's **Internal Database URL**.
3. Click **New +** -> **Web Service** -> connect your Private GitHub repository:
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --threads 8 --timeout 120 --log-file -`
4. Under **Environment Variables**, add:
   - `DATABASE_URL` = *(paste the Internal Database URL)*
   - `SECRET_KEY` = *(any long random string)*
   - `PYTHON_VERSION` = `3.11.11`
5. Click **Deploy Web Service**.

---

## Admin Account (Single Master Login)

On first startup, the database seeds a single Master Admin account starting with default PIN `9999`:

| Account ID | Default Display Name | Initial PIN |
|---|---|---|
| `admin1` | Master Admin | `9999` |

### First-Time Setup

1. Open the hosted website -> **Dashboard** -> **Admin Portal**.
2. Log in with the default PIN `9999`.
3. On first login with `9999`, the portal prompts you to set your own **private password** right away.
4. You can change this password anytime from the **⚙️ Password** button in the Admin banner.

---

## Patient Access & PIN Recovery

- **Patient Login:** Enter Patient Name + 4-digit Quick PIN -> redirects to Activities.
- **Cross-Device Sync:** Profiles and game trials save directly to PostgreSQL. Click **Sync** in the Admin Dashboard (or wait up to 20 seconds while open) to see updates from any laptop.
- **Resetting a Forgotten Patient PIN (Built-in Admin Tool):** Inside **Admin Portal -> select patient -> Reset PIN**, any Admin can set a new 4-digit PIN for that patient without needing SMS credits.
- **Optional SMS OTP:** To enable automated SMS OTP delivery for patient self-reset, set either:
  - `FAST2SMS_API_KEY` (for Fast2SMS), **or**
  - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (for Twilio)
  in Render's Environment Variables.

---

## Local Development Note

Running `app.py` or `run_platform.bat` on a laptop without `DATABASE_URL` uses a local `mindspring_local.db` SQLite file on that computer only. For shared sync across devices, always use your deployed Render URL (or point `DATABASE_URL` to the hosted PostgreSQL database).
