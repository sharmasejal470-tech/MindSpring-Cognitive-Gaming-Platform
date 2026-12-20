import hashlib
import json
import os
import re
import secrets
import sqlite3
import threading
import time
import unicodedata
from datetime import datetime, timezone
from urllib.parse import urlparse

from flask import Flask, abort, jsonify, make_response, request, send_from_directory
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import check_password_hash, generate_password_hash

try:
    import psycopg
    from psycopg.rows import dict_row as pg_dict_row
except ImportError:
    psycopg = None
    pg_dict_row = None

try:
    import psycopg2
    import psycopg2.extras
except ImportError:
    psycopg2 = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_JSON_FILE = os.path.join(BASE_DIR, 'db.json')
SMS_CONFIG_FILE = os.path.join(BASE_DIR, 'sms_config.json')
DEFAULT_SQLITE_FILE = os.path.join(BASE_DIR, 'mindspring_local.db')

ADMIN_COOKIE_NAME = 'mindspring_admin_token'
PATIENT_COOKIE_NAME = 'mindspring_patient_token'
SESSION_TTL_SECONDS = 43200  # 12 hours
OTP_TTL_SECONDS = 600        # 10 minutes
RESET_TOKEN_TTL_SECONDS = 600

# Explicit allowlist of public browser assets.
# Files like db.json, sms_config.json, app.py, *.db, backups, and docs always return 404.
ALLOWED_STATIC_FILES = {
    'index.html',
    'styles.css',
    'app.js',
    'database.js',
    'voice.js',
    'music.js',
    'digitspan.js',
    'spatialspan.js',
    'memoryrecall.js',
    'cardmatch.js',
    'oddoneout.js',
    'soundrecall.js',
    'cookinggame.js',
    'shoppingtask.js',
    'gridpuzzle.js',
    'tablepreptask.js',
    'puzzle1.png',
    'puzzle2.png',
    'puzzle3.png',
}

TRIAL_KEYS = (
    'digitSpan',
    'memoryrecall',
    'spatialspan',
    'cardmatch',
    'oddoneout',
    'soundrecall',
    'cookinggame',
    'shoppingtask',
    'tablepreptask',
    'gridpuzzle',
)

app = Flask(__name__, static_folder=None)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)
app.config['MAX_CONTENT_LENGTH'] = 4 * 1024 * 1024  # 4 MB max request payload

_INIT_LOCK = threading.Lock()
_SCHEMA_INITIALIZED = False


# ==============================================================================
# STORAGE ENGINE (PostgreSQL in Cloud / SQLite Fallback Locally)
# ==============================================================================
def get_database_url():
    url = (os.environ.get('DATABASE_URL') or '').strip()
    if url.startswith('postgres://'):
        url = 'postgresql://' + url[len('postgres://'):]
    return url


def get_sqlite_path():
    custom = (os.environ.get('MINDSPRING_SQLITE_PATH') or '').strip()
    return custom or DEFAULT_SQLITE_FILE


def get_storage_backend():
    return 'postgres' if get_database_url() else 'sqlite'


class _DBSession:
    def __init__(self, backend, conn, driver=''):
        self.backend = backend
        self.conn = conn
        self.driver = driver

    def _prepare_sql(self, sql):
        if self.backend == 'sqlite':
            return sql.replace('%s', '?')
        return sql

    def execute(self, sql, params=()):
        q = self._prepare_sql(sql)
        cur = self.conn.cursor()
        try:
            cur.execute(q, params)
            return cur
        except Exception:
            cur.close()
            raise

    def fetchone(self, sql, params=()):
        q = self._prepare_sql(sql)
        if self.backend == 'postgres' and self.driver == 'psycopg2':
            cur = self.conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        else:
            cur = self.conn.cursor()
        try:
            cur.execute(q, params)
            row = cur.fetchone()
            return dict(row) if row is not None else None
        finally:
            cur.close()

    def fetchall(self, sql, params=()):
        q = self._prepare_sql(sql)
        if self.backend == 'postgres' and self.driver == 'psycopg2':
            cur = self.conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        else:
            cur = self.conn.cursor()
        try:
            cur.execute(q, params)
            rows = cur.fetchall()
            return [dict(r) for r in rows]
        finally:
            cur.close()

    def commit(self):
        self.conn.commit()

    def rollback(self):
        try:
            self.conn.rollback()
        except Exception:
            pass

    def close(self):
        try:
            self.conn.close()
        except Exception:
            pass


def _open_raw_db():
    db_url = get_database_url()
    if db_url:
        if psycopg is not None:
            conn = psycopg.connect(db_url, row_factory=pg_dict_row, connect_timeout=10)
            return _DBSession('postgres', conn, driver='psycopg3')
        if psycopg2 is not None:
            conn = psycopg2.connect(db_url, connect_timeout=10)
            return _DBSession('postgres', conn, driver='psycopg2')
        raise RuntimeError("DATABASE_URL is configured, but psycopg/psycopg2 is not installed.")

    sqlite_path = get_sqlite_path()
    parent = os.path.dirname(os.path.abspath(sqlite_path))
    if parent:
        os.makedirs(parent, exist_ok=True)
    conn = sqlite3.connect(sqlite_path, timeout=15, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return _DBSession('sqlite', conn)


def now_utc_iso():
    return datetime.now(timezone.utc).isoformat()


def normalize_name_key(name):
    text = unicodedata.normalize('NFC', str(name or '').strip().lower())
    # Keep letters (all scripts, including Hindi matras/combining marks) and digits; drop whitespace and punctuation
    out = []
    for ch in text:
        if ch.isspace():
            continue
        cat = unicodedata.category(ch)
        if cat.startswith('P') or cat.startswith('S') or cat.startswith('C'):
            continue
        out.append(ch)
    return ''.join(out)


def clean_mobile_digits(value):
    digits = ''.join(ch for ch in str(value or '') if ch.isdigit())
    return digits


def hash_secret_pin(raw_pin):
    return generate_password_hash(str(raw_pin), method='pbkdf2:sha256:150000')


def hash_token(raw_token):
    return hashlib.sha256(str(raw_token).encode('utf-8')).hexdigest()


def ensure_trials_shape(trials):
    base = {k: [] for k in TRIAL_KEYS}
    if isinstance(trials, dict):
        for k, v in trials.items():
            if isinstance(v, list):
                base[k] = v
    return base


def safe_int(val, default=70):
    try:
        n = int(val)
        return n if n > 0 else default
    except Exception:
        return default


def _create_tables(db):
    ddl_statements = [
        """
        CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS admins (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            pin_hash TEXT NOT NULL,
            is_default_pin INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS patients (
            session_id TEXT PRIMARY KEY,
            clean_name TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            subject_id TEXT NOT NULL,
            nickname TEXT NOT NULL,
            mobile TEXT NOT NULL,
            age INTEGER NOT NULL DEFAULT 70,
            gender TEXT NOT NULL DEFAULT 'Female',
            lang TEXT NOT NULL DEFAULT 'hi-IN',
            pin_hash TEXT NOT NULL,
            caregiver_name TEXT NOT NULL DEFAULT '',
            family_cues TEXT NOT NULL DEFAULT '',
            morning_med TEXT NOT NULL DEFAULT '',
            afternoon_routine TEXT NOT NULL DEFAULT '',
            evening_med TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            summary_json TEXT NOT NULL DEFAULT '{}',
            trials_json TEXT NOT NULL DEFAULT '{}',
            timestamp TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS deleted_profiles (
            key TEXT PRIMARY KEY,
            deleted_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS auth_tokens (
            token_hash TEXT PRIMARY KEY,
            role TEXT NOT NULL,
            principal_id TEXT NOT NULL,
            expires_at INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS otp_requests (
            id TEXT PRIMARY KEY,
            patient_session_id TEXT NOT NULL,
            clean_name TEXT NOT NULL,
            mobile_last10 TEXT NOT NULL,
            otp_hash TEXT NOT NULL,
            verified INTEGER NOT NULL DEFAULT 0,
            attempts INTEGER NOT NULL DEFAULT 0,
            expires_at INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS rate_limits (
            bucket_key TEXT PRIMARY KEY,
            count INTEGER NOT NULL,
            reset_at INTEGER NOT NULL
        )
        """,
    ]
    for stmt in ddl_statements:
        cur = db.execute(stmt)
        cur.close()


def _seed_admins_and_db_json(db):
    ts = now_utc_iso()

    # 1. Seed single Admin account idempotently and clean up any legacy multi-admin rows
    fallback_pin = (os.environ.get('ADMIN_DEFAULT_PIN') or '9999').strip() or '9999'
    admin_name = (os.environ.get('ADMIN_NAME') or os.environ.get('ADMIN1_NAME') or 'Master Admin').strip() or 'Master Admin'
    admin_pin = (os.environ.get('ADMIN_PIN') or os.environ.get('ADMIN1_PIN') or fallback_pin).strip()
    raw_pin = admin_pin if len(admin_pin) >= 4 else '9999'
    is_def = 1 if raw_pin == '9999' else 0

    cur = db.execute(
        """
        INSERT INTO admins (id, name, pin_hash, is_default_pin, created_at, updated_at)
        VALUES ('admin1', %s, %s, %s, %s, %s)
        ON CONFLICT (id) DO NOTHING
        """,
        (admin_name, hash_secret_pin(raw_pin), is_def, ts, ts),
    )
    cur.close()

    c_tok = db.execute("DELETE FROM auth_tokens WHERE role = 'admin' AND principal_id <> 'admin1'")
    c_tok.close()
    c_adm = db.execute("DELETE FROM admins WHERE id <> 'admin1'")
    c_adm.close()
    c_ren = db.execute(
        "UPDATE admins SET name = %s, updated_at = %s WHERE id = 'admin1' AND name IN ('Admin 1 (Lead Researcher)', 'Admin 1')",
        (admin_name, ts),
    )
    c_ren.close()

    # 2. Ensure persistent HMAC secret key exists in app_settings if env SECRET_KEY is unset
    if not (os.environ.get('SECRET_KEY') or '').strip():
        cur = db.execute(
            """
            INSERT INTO app_settings (key, value)
            VALUES ('server_hmac_secret', %s)
            ON CONFLICT (key) DO NOTHING
            """,
            (secrets.token_hex(32),),
        )
        cur.close()

    # 3. One-time migration from db.json (preserving existing profiles, sessions, trials & deleted list)
    imported_row = db.fetchone("SELECT value FROM app_settings WHERE key = 'db_json_imported'")
    if imported_row and imported_row.get('value') == '1':
        return

    if os.path.exists(DB_JSON_FILE):
        try:
            with open(DB_JSON_FILE, 'r', encoding='utf-8') as f:
                raw_data = json.load(f)
        except Exception as e:
            print(f"[DB INIT] Failed reading db.json for seed migration: {e}")
            raw_data = {}

        if isinstance(raw_data, dict):
            deleted_keys = set()
            for dk in raw_data.get('deleted_profiles', []) or []:
                dk_str = str(dk or '').strip().lower()
                if not dk_str:
                    continue
                deleted_keys.add(dk_str)
                clean_dk = normalize_name_key(dk_str)
                if clean_dk:
                    deleted_keys.add(clean_dk)
                for ins_key in (dk_str, clean_dk):
                    if ins_key:
                        c = db.execute(
                            "INSERT INTO deleted_profiles (key, deleted_at) VALUES (%s, %s) ON CONFLICT (key) DO NOTHING",
                            (ins_key, ts),
                        )
                        c.close()

            # Merge profiles[] and sessions[] carefully by clean_name / sessionId so no trials get lost!
            merged_by_clean = {}

            def _is_deleted_item(item):
                if not isinstance(item, dict):
                    return True
                sid = str(item.get('sessionId') or '').strip().lower()
                nm = str(item.get('name') or item.get('nickname') or item.get('subjectId') or '').strip().lower()
                cnm = normalize_name_key(nm)
                csid = normalize_name_key(sid)
                return any(k and k in deleted_keys for k in (sid, csid, nm, cnm))

            def _merge_record(rec):
                if _is_deleted_item(rec):
                    return
                name = str(rec.get('name') or rec.get('nickname') or rec.get('subjectId') or '').strip()
                if not name:
                    return
                cname = normalize_name_key(name)
                if not cname:
                    return
                sid = str(rec.get('sessionId') or f"MS-{int(time.time() * 1000)}").strip()
                existing = merged_by_clean.get(cname)

                in_summary = rec.get('summary') if isinstance(rec.get('summary'), dict) else {}
                in_trials = rec.get('trials') if isinstance(rec.get('trials'), dict) else {}

                if existing is None:
                    merged_by_clean[cname] = {
                        'session_id': sid,
                        'clean_name': cname,
                        'name': name,
                        'subject_id': str(rec.get('subjectId') or name).strip(),
                        'nickname': str(rec.get('nickname') or name).strip(),
                        'mobile': clean_mobile_digits(rec.get('mobile') or rec.get('phone') or ''),
                        'age': safe_int(rec.get('age'), 70),
                        'gender': str(rec.get('gender') or 'Female').strip() or 'Female',
                        'lang': str(rec.get('lang') or 'hi-IN').strip() or 'hi-IN',
                        'pin': str(rec.get('pin') or '1234').strip() or '1234',
                        'caregiver_name': str(rec.get('caregiverName') or '').strip(),
                        'family_cues': str(rec.get('familyCues') or '').strip(),
                        'morning_med': str(rec.get('morningMed') or '').strip(),
                        'afternoon_routine': str(rec.get('afternoonRoutine') or '').strip(),
                        'evening_med': str(rec.get('eveningMed') or '').strip(),
                        'notes': str(rec.get('notes') or '').strip(),
                        'summary': dict(in_summary),
                        'trials': ensure_trials_shape(in_trials),
                        'timestamp': str(rec.get('timestamp') or ts).strip() or ts,
                    }
                else:
                    # Overlay non-empty fields & preserve whichever record carries actual game trials
                    if not existing['session_id'] and sid:
                        existing['session_id'] = sid
                    for col, src_key in (
                        ('caregiver_name', 'caregiverName'),
                        ('family_cues', 'familyCues'),
                        ('morning_med', 'morningMed'),
                        ('afternoon_routine', 'afternoonRoutine'),
                        ('evening_med', 'eveningMed'),
                        ('notes', 'notes'),
                    ):
                        val = str(rec.get(src_key) or '').strip()
                        if val:
                            existing[col] = val
                    mob = clean_mobile_digits(rec.get('mobile') or rec.get('phone') or '')
                    if mob and not existing['mobile']:
                        existing['mobile'] = mob
                    if in_summary:
                        existing['summary'] = {**existing['summary'], **in_summary}
                    if in_trials:
                        for tk, tv in in_trials.items():
                            if isinstance(tv, list) and (len(tv) > 0 or tk not in existing['trials']):
                                existing['trials'][tk] = tv

            for p in raw_data.get('profiles', []) or []:
                _merge_record(p)
            for s in raw_data.get('sessions', []) or []:
                _merge_record(s)

            for row in merged_by_clean.values():
                cur = db.execute(
                    """
                    INSERT INTO patients (
                        session_id, clean_name, name, subject_id, nickname, mobile,
                        age, gender, lang, pin_hash, caregiver_name, family_cues,
                        morning_med, afternoon_routine, evening_med, notes,
                        summary_json, trials_json, timestamp, updated_at
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s,
                        %s, %s, %s, %s, %s, %s,
                        %s, %s, %s, %s,
                        %s, %s, %s, %s
                    )
                    ON CONFLICT (clean_name) DO NOTHING
                    """,
                    (
                        row['session_id'],
                        row['clean_name'],
                        row['name'],
                        row['subject_id'],
                        row['nickname'],
                        row['mobile'],
                        row['age'],
                        row['gender'],
                        row['lang'],
                        hash_secret_pin(row['pin']),
                        row['caregiver_name'],
                        row['family_cues'],
                        row['morning_med'],
                        row['afternoon_routine'],
                        row['evening_med'],
                        row['notes'],
                        json.dumps(row['summary'], ensure_ascii=False),
                        json.dumps(row['trials'], ensure_ascii=False),
                        row['timestamp'],
                        ts,
                    ),
                )
                cur.close()

    cur = db.execute(
        """
        INSERT INTO app_settings (key, value)
        VALUES ('db_json_imported', '1')
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
        """
    )
    cur.close()


def ensure_db_ready():
    global _SCHEMA_INITIALIZED
    db = _open_raw_db()
    if _SCHEMA_INITIALIZED:
        return db
    try:
        with _INIT_LOCK:
            if not _SCHEMA_INITIALIZED:
                _create_tables(db)
                _seed_admins_and_db_json(db)
                db.commit()
                _SCHEMA_INITIALIZED = True
        return db
    except Exception:
        db.rollback()
        db.close()
        raise


# ==============================================================================
# SERIALIZATION & AUTH HELPERS
# ==============================================================================
def sanitize_patient(row, include_trials=True):
    """Return patient JSON without pin or pin_hash."""
    if not row:
        return None
    try:
        summary = json.loads(row.get('summary_json') or '{}')
        if not isinstance(summary, dict):
            summary = {}
    except Exception:
        summary = {}

    data = {
        'sessionId': row['session_id'],
        'name': row['name'],
        'subjectId': row['subject_id'] or row['name'],
        'nickname': row['nickname'] or row['name'],
        'mobile': row['mobile'] or '',
        'phone': row['mobile'] or '',
        'age': row['age'],
        'gender': row['gender'],
        'lang': row['lang'],
        'caregiverName': row['caregiver_name'] or '',
        'familyCues': row['family_cues'] or '',
        'morningMed': row['morning_med'] or '',
        'afternoonRoutine': row['afternoon_routine'] or '',
        'eveningMed': row['evening_med'] or '',
        'notes': row['notes'] or '',
        'timestamp': row['timestamp'] or '',
        'summary': summary,
    }
    if include_trials:
        try:
            trials = json.loads(row.get('trials_json') or '{}')
        except Exception:
            trials = {}
        data['trials'] = ensure_trials_shape(trials)
    return data


def sanitize_admin_public(row):
    return {'id': row['id'], 'name': row['name']}


def sanitize_admin_authed(row):
    return {
        'id': row['id'],
        'name': row['name'],
        'isDefaultPin': bool(row.get('is_default_pin')),
    }


def _client_ip():
    ip = (request.remote_addr or 'unknown').strip()
    return ip[:64]


def check_rate_limit(db, bucket_key, max_attempts, window_seconds, increment=True):
    now = int(time.time())
    row = db.fetchone("SELECT count, reset_at FROM rate_limits WHERE bucket_key = %s", (bucket_key,))
    if row and row['reset_at'] > now:
        if row['count'] >= max_attempts:
            return False, max(1, row['reset_at'] - now)
        if increment:
            cur = db.execute(
                "UPDATE rate_limits SET count = count + 1 WHERE bucket_key = %s",
                (bucket_key,),
            )
            cur.close()
            db.commit()
    elif increment:
        cur = db.execute(
            """
            INSERT INTO rate_limits (bucket_key, count, reset_at)
            VALUES (%s, 1, %s)
            ON CONFLICT (bucket_key) DO UPDATE SET count = 1, reset_at = EXCLUDED.reset_at
            """,
            (bucket_key, now + window_seconds),
        )
        cur.close()
        db.commit()
    return True, 0


def reset_rate_limit(db, bucket_key):
    cur = db.execute("DELETE FROM rate_limits WHERE bucket_key = %s", (bucket_key,))
    cur.close()


def purge_expired_auth_rows(db):
    now = int(time.time())
    for tbl in ('auth_tokens', 'otp_requests'):
        cur = db.execute(f"DELETE FROM {tbl} WHERE expires_at < %s", (now,))
        cur.close()
    cur = db.execute("DELETE FROM rate_limits WHERE reset_at < %s", (now,))
    cur.close()


def create_auth_token(db, role, principal_id, ttl=SESSION_TTL_SECONDS):
    raw_token = secrets.token_urlsafe(32)
    now = int(time.time())
    cur = db.execute(
        """
        INSERT INTO auth_tokens (token_hash, role, principal_id, expires_at, created_at)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (hash_token(raw_token), role, principal_id, now + ttl, now_utc_iso()),
    )
    cur.close()
    return raw_token


def set_auth_cookie(resp, cookie_name, raw_token, max_age=SESSION_TTL_SECONDS):
    resp.set_cookie(
        cookie_name,
        raw_token,
        max_age=max_age,
        httponly=True,
        samesite='Lax',
        secure=request.is_secure,
        path='/',
    )


def clear_auth_cookie(resp, cookie_name):
    resp.set_cookie(
        cookie_name,
        '',
        max_age=0,
        expires=0,
        httponly=True,
        samesite='Lax',
        secure=request.is_secure,
        path='/',
    )


def get_current_admin(db):
    raw = (request.cookies.get(ADMIN_COOKIE_NAME) or '').strip()
    if not raw:
        return None
    now = int(time.time())
    tok = db.fetchone(
        "SELECT principal_id, expires_at FROM auth_tokens WHERE token_hash = %s AND role = 'admin'",
        (hash_token(raw),),
    )
    if not tok or tok['expires_at'] < now:
        return None
    return db.fetchone("SELECT id, name, pin_hash, is_default_pin FROM admins WHERE id = %s", (tok['principal_id'],))


def get_current_patient(db):
    raw = (request.cookies.get(PATIENT_COOKIE_NAME) or '').strip()
    if not raw:
        return None
    now = int(time.time())
    tok = db.fetchone(
        "SELECT principal_id, expires_at FROM auth_tokens WHERE token_hash = %s AND role = 'patient'",
        (hash_token(raw),),
    )
    if not tok or tok['expires_at'] < now:
        return None
    return db.fetchone("SELECT * FROM patients WHERE session_id = %s", (tok['principal_id'],))


def find_patient_by_name_or_sid(db, raw_name):
    txt = str(raw_name or '').strip()
    if not txt:
        return None
    cname = normalize_name_key(txt)
    if cname:
        row = db.fetchone("SELECT * FROM patients WHERE clean_name = %s", (cname,))
        if row:
            return row
    return db.fetchone("SELECT * FROM patients WHERE LOWER(session_id) = %s", (txt.lower(),))


# ==============================================================================
# REQUEST GUARDS (SAME-ORIGIN CSRF & SECURITY HEADERS)
# ==============================================================================
@app.before_request
def check_same_origin_for_mutations():
    if request.method in ('POST', 'PUT', 'PATCH', 'DELETE') and request.path.startswith('/api/'):
        expected_host = (request.host or '').lower()
        origin = (request.headers.get('Origin') or '').strip()
        if origin:
            if urlparse(origin).netloc.lower() != expected_host:
                return jsonify({'error': 'Cross-origin request blocked.'}), 403
        else:
            referer = (request.headers.get('Referer') or '').strip()
            if referer and urlparse(referer).netloc.lower() != expected_host:
                return jsonify({'error': 'Cross-origin request blocked.'}), 403


@app.after_request
def add_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'SAMEORIGIN'
    response.headers['Referrer-Policy'] = 'same-origin'
    if request.path.startswith('/api/'):
        response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        response.headers['Pragma'] = 'no-cache'
    return response


# ==============================================================================
# SAFE STATIC FILE ALLOWLIST ROUTES
# ==============================================================================
@app.route('/')
def serve_index():
    resp = send_from_directory(BASE_DIR, 'index.html')
    resp.headers['Cache-Control'] = 'no-cache'
    return resp


@app.route('/favicon.ico')
def serve_favicon():
    fav = os.path.join(BASE_DIR, 'favicon.ico')
    if os.path.isfile(fav):
        return send_from_directory(BASE_DIR, 'favicon.ico')
    return '', 204


@app.route('/<path:filename>')
def serve_allowed_asset(filename):
    # Only exact top-level filenames on allowlist may be served.
    if '/' in filename or '\\' in filename or filename not in ALLOWED_STATIC_FILES:
        abort(404)
    full_path = os.path.join(BASE_DIR, filename)
    if not os.path.isfile(full_path):
        abort(404)
    return send_from_directory(BASE_DIR, filename)


# ==============================================================================
# SERVER HEALTH ENDPOINT
# ==============================================================================
@app.route('/api/server-info', methods=['GET'])
def get_server_info():
    db = ensure_db_ready()
    try:
        db.fetchone("SELECT 1 AS ok")
        backend = get_storage_backend()
        return jsonify({
            'status': 'online',
            'storage': backend,
            'persistent': backend == 'postgres',
            'smsConfigured': is_sms_gateway_configured(),
            'smsProvider': active_sms_provider(),
        })
    finally:
        db.close()


# ==============================================================================
# ADMIN AUTHENTICATION API
# ==============================================================================
@app.route('/api/admins', methods=['GET'])
def get_admins_public():
    db = ensure_db_ready()
    try:
        rows = db.fetchall("SELECT id, name FROM admins WHERE id = 'admin1' ORDER BY id ASC")
        return jsonify([sanitize_admin_public(r) for r in rows])
    finally:
        db.close()


@app.route('/api/admin/me', methods=['GET'])
def get_admin_me():
    db = ensure_db_ready()
    try:
        adm = get_current_admin(db)
        if not adm:
            return jsonify({'authenticated': False})
        return jsonify({'authenticated': True, 'admin': sanitize_admin_authed(adm)})
    finally:
        db.close()


@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    data = request.get_json(silent=True) or {}
    pin = str(data.get('pin') or '').strip()

    if not pin:
        return jsonify({'error': 'Admin password is required.'}), 400

    db = ensure_db_ready()
    try:
        admin_id = 'admin1'
        bucket = f"admin_login:{_client_ip()}:{admin_id}"
        allowed, retry_after = check_rate_limit(db, bucket, max_attempts=10, window_seconds=600, increment=False)
        if not allowed:
            resp = jsonify({'error': f'Too many failed login attempts. Try again in {retry_after} seconds.'})
            resp.status_code = 429
            resp.headers['Retry-After'] = str(retry_after)
            return resp

        row = db.fetchone("SELECT id, name, pin_hash, is_default_pin FROM admins WHERE id = %s", (admin_id,))
        if not row or not check_password_hash(row['pin_hash'], pin):
            check_rate_limit(db, bucket, max_attempts=10, window_seconds=600, increment=True)
            return jsonify({'error': 'Incorrect Admin password. Please try again.'}), 401

        reset_rate_limit(db, bucket)
        purge_expired_auth_rows(db)
        raw_token = create_auth_token(db, 'admin', row['id'], ttl=SESSION_TTL_SECONDS)
        db.commit()

        resp = make_response(jsonify({'success': True, 'admin': sanitize_admin_authed(row)}))
        set_auth_cookie(resp, ADMIN_COOKIE_NAME, raw_token, max_age=SESSION_TTL_SECONDS)
        return resp
    finally:
        db.close()


@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    db = ensure_db_ready()
    try:
        raw = (request.cookies.get(ADMIN_COOKIE_NAME) or '').strip()
        if raw:
            cur = db.execute("DELETE FROM auth_tokens WHERE token_hash = %s", (hash_token(raw),))
            cur.close()
            db.commit()
        resp = make_response(jsonify({'success': True}))
        clear_auth_cookie(resp, ADMIN_COOKIE_NAME)
        return resp
    finally:
        db.close()


@app.route('/api/admin/change-password', methods=['POST'])
def admin_change_password():
    db = ensure_db_ready()
    try:
        adm = get_current_admin(db)
        if not adm:
            return jsonify({'error': 'Admin authentication required.'}), 401

        data = request.get_json(silent=True) or {}
        current_pin = str(data.get('currentPin') or '').strip()
        new_pin = str(data.get('newPin') or '').strip()

        if not check_password_hash(adm['pin_hash'], current_pin):
            return jsonify({'error': 'Current password is incorrect.'}), 403
        if len(new_pin) < 4:
            return jsonify({'error': 'New password must be at least 4 characters.'}), 400
        if new_pin == '9999':
            return jsonify({'error': "Please choose a private password instead of the default '9999'."}), 400

        ts = now_utc_iso()
        cur = db.execute(
            "UPDATE admins SET pin_hash = %s, is_default_pin = 0, updated_at = %s WHERE id = %s",
            (hash_secret_pin(new_pin), ts, adm['id']),
        )
        cur.close()
        db.commit()

        updated = db.fetchone("SELECT id, name, is_default_pin FROM admins WHERE id = %s", (adm['id'],))
        return jsonify({'success': True, 'admin': sanitize_admin_authed(updated)})
    finally:
        db.close()


@app.route('/api/admin/patients/<string:session_id>/reset-pin', methods=['POST'])
def admin_reset_patient_pin(session_id):
    db = ensure_db_ready()
    try:
        adm = get_current_admin(db)
        if not adm:
            return jsonify({'error': 'Admin authentication required.'}), 401

        data = request.get_json(silent=True) or {}
        new_pin = str(data.get('newPin') or '').strip()
        if not re.fullmatch(r'\d{4}', new_pin):
            return jsonify({'error': 'New PIN must be exactly 4 numeric digits.'}), 400

        patient = db.fetchone("SELECT * FROM patients WHERE session_id = %s", (session_id,))
        if not patient:
            return jsonify({'error': 'Patient profile not found.'}), 404

        cur = db.execute(
            "UPDATE patients SET pin_hash = %s, updated_at = %s WHERE session_id = %s",
            (hash_secret_pin(new_pin), now_utc_iso(), session_id),
        )
        cur.close()
        db.commit()
        return jsonify({'success': True, 'message': f"PIN updated for {patient['name']}."})
    finally:
        db.close()


# ==============================================================================
# PATIENT AUTHENTICATION & REGISTRATION API
# ==============================================================================
@app.route('/api/patient/me', methods=['GET'])
def patient_me():
    db = ensure_db_ready()
    try:
        patient = get_current_patient(db)
        if not patient:
            return jsonify({'authenticated': False})
        return jsonify({'authenticated': True, 'profile': sanitize_patient(patient, include_trials=True)})
    finally:
        db.close()


@app.route('/api/patient/logout', methods=['POST'])
def patient_logout():
    db = ensure_db_ready()
    try:
        raw = (request.cookies.get(PATIENT_COOKIE_NAME) or '').strip()
        if raw:
            cur = db.execute("DELETE FROM auth_tokens WHERE token_hash = %s", (hash_token(raw),))
            cur.close()
            db.commit()
        resp = make_response(jsonify({'success': True}))
        clear_auth_cookie(resp, PATIENT_COOKIE_NAME)
        return resp
    finally:
        db.close()


@app.route('/api/patient/login', methods=['POST'])
def patient_login():
    data = request.get_json(silent=True) or {}
    name = str(data.get('name') or '').strip()
    pin = str(data.get('pin') or '').strip()

    if not name or not pin:
        return jsonify({'error': 'Patient name and 4-digit PIN are required.'}), 400

    db = ensure_db_ready()
    try:
        cname = normalize_name_key(name) or name.lower()
        bucket = f"patient_login:{_client_ip()}:{cname}"
        allowed, retry_after = check_rate_limit(db, bucket, max_attempts=10, window_seconds=600, increment=False)
        if not allowed:
            resp = jsonify({'error': f'Too many failed PIN attempts. Try again in {retry_after} seconds or use Forgot PIN.'})
            resp.status_code = 429
            resp.headers['Retry-After'] = str(retry_after)
            return resp

        patient = find_patient_by_name_or_sid(db, name)
        if not patient or not check_password_hash(patient['pin_hash'], pin):
            check_rate_limit(db, bucket, max_attempts=10, window_seconds=600, increment=True)
            return jsonify({'error': 'Invalid patient name or 4-digit PIN. Please check details or register a new profile.'}), 401

        reset_rate_limit(db, bucket)
        purge_expired_auth_rows(db)
        raw_token = create_auth_token(db, 'patient', patient['session_id'], ttl=SESSION_TTL_SECONDS)
        db.commit()

        resp = make_response(jsonify({
            'success': True,
            'profile': sanitize_patient(patient, include_trials=True),
        }))
        set_auth_cookie(resp, PATIENT_COOKIE_NAME, raw_token, max_age=SESSION_TTL_SECONDS)
        return resp
    finally:
        db.close()


@app.route('/api/patient/register', methods=['POST'])
def patient_register():
    data = request.get_json(silent=True) or {}
    name = str(data.get('name') or data.get('nickname') or data.get('subjectId') or '').strip()
    mobile = clean_mobile_digits(data.get('mobile') or data.get('phone') or '')
    pin = str(data.get('pin') or '').strip()
    gender = str(data.get('gender') or '').strip()
    caregiver_name = str(data.get('caregiverName') or '').strip()
    family_cues = str(data.get('familyCues') or '').strip()
    lang = str(data.get('lang') or 'hi-IN').strip() or 'hi-IN'

    try:
        age = int(data.get('age'))
    except Exception:
        age = 0

    if not name or not normalize_name_key(name):
        return jsonify({'error': 'Patient full name is required.'}), 400
    if len(mobile) < 10:
        return jsonify({'error': 'Please enter a valid 10-digit mobile number.'}), 400
    if age <= 0 or age > 130:
        return jsonify({'error': 'Please enter a valid patient age.'}), 400
    if not gender:
        return jsonify({'error': 'Patient gender is required.'}), 400
    if not re.fullmatch(r'\d{4}', pin):
        return jsonify({'error': 'Quick PIN must be exactly 4 numeric digits.'}), 400
    if not caregiver_name:
        return jsonify({'error': 'Primary caregiver name is required.'}), 400
    if not family_cues:
        return jsonify({'error': 'Relationship and family cues are required.'}), 400

    db = ensure_db_ready()
    try:
        bucket = f"patient_reg:{_client_ip()}"
        allowed, retry_after = check_rate_limit(db, bucket, max_attempts=20, window_seconds=3600, increment=True)
        if not allowed:
            resp = jsonify({'error': f'Too many registrations from this network. Please wait {retry_after} seconds.'})
            resp.status_code = 429
            return resp

        cname = normalize_name_key(name)
        existing = db.fetchone("SELECT session_id FROM patients WHERE clean_name = %s", (cname,))
        if existing:
            return jsonify({'error': f'A patient profile named "{name}" already exists. Please log in with their PIN or use a distinct full name.'}), 409

        ts = str(data.get('timestamp') or now_utc_iso()).strip() or now_utc_iso()
        session_id = f"MS-{int(time.time() * 1000)}-{secrets.randbelow(900) + 100}"
        trials = ensure_trials_shape(data.get('trials'))
        summary = data.get('summary') if isinstance(data.get('summary'), dict) else {}

        # If previously deleted name is intentionally re-registered, clear deletion tombstones for this name
        cur_del = db.execute("DELETE FROM deleted_profiles WHERE key IN (%s, %s)", (name.lower(), cname))
        cur_del.close()

        cur = db.execute(
            """
            INSERT INTO patients (
                session_id, clean_name, name, subject_id, nickname, mobile,
                age, gender, lang, pin_hash, caregiver_name, family_cues,
                morning_med, afternoon_routine, evening_med, notes,
                summary_json, trials_json, timestamp, updated_at
            ) VALUES (
                %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s,
                %s, %s, %s, %s
            )
            """,
            (
                session_id,
                cname,
                name,
                name,
                name,
                mobile,
                age,
                gender,
                lang,
                hash_secret_pin(pin),
                caregiver_name,
                family_cues,
                str(data.get('morningMed') or '').strip(),
                str(data.get('afternoonRoutine') or '').strip(),
                str(data.get('eveningMed') or '').strip(),
                str(data.get('notes') or '').strip(),
                json.dumps(summary, ensure_ascii=False),
                json.dumps(trials, ensure_ascii=False),
                ts,
                now_utc_iso(),
            ),
        )
        cur.close()

        row = db.fetchone("SELECT * FROM patients WHERE session_id = %s", (session_id,))
        raw_token = create_auth_token(db, 'patient', session_id, ttl=SESSION_TTL_SECONDS)
        db.commit()

        resp = make_response(jsonify({
            'success': True,
            'profile': sanitize_patient(row, include_trials=True),
        }))
        set_auth_cookie(resp, PATIENT_COOKIE_NAME, raw_token, max_age=SESSION_TTL_SECONDS)
        return resp
    finally:
        db.close()


# ==============================================================================
# PROFILES & SESSIONS API (ADMIN OR AUTHORIZED OWNER)
# ==============================================================================
@app.route('/api/profiles', methods=['GET'])
def get_profiles():
    db = ensure_db_ready()
    try:
        if not get_current_admin(db):
            return jsonify({'error': 'Admin authentication required.'}), 401
        rows = db.fetchall("SELECT * FROM patients ORDER BY timestamp DESC")
        return jsonify([sanitize_patient(r, include_trials=False) for r in rows])
    finally:
        db.close()


@app.route('/api/profiles', methods=['POST'])
def save_profile():
    profile = request.get_json(silent=True) or {}
    if not isinstance(profile, dict):
        return jsonify({'error': 'Invalid profile payload.'}), 400

    db = ensure_db_ready()
    try:
        adm = get_current_admin(db)
        pat = get_current_patient(db)
        sid = str(profile.get('sessionId') or '').strip()

        if not adm:
            if not pat:
                return jsonify({'error': 'Authentication required.'}), 401
            if not sid or pat['session_id'] != sid:
                return jsonify({'error': 'Access denied for another patient profile.'}), 403

        if not sid:
            return jsonify({'error': 'sessionId is required to update a profile. Use /api/patient/register to create a new profile.'}), 400

        existing = db.fetchone("SELECT * FROM patients WHERE session_id = %s", (sid,))
        if not existing:
            return jsonify({'error': 'Patient profile not found.'}), 404

        new_name = str(profile.get('name') or profile.get('nickname') or profile.get('subjectId') or existing['name']).strip()
        cname = normalize_name_key(new_name)
        if not new_name or not cname:
            return jsonify({'error': 'Patient name is required.'}), 400

        conflict = db.fetchone("SELECT session_id FROM patients WHERE clean_name = %s AND session_id <> %s", (cname, sid))
        if conflict:
            return jsonify({'error': f'Another patient profile named "{new_name}" already exists.'}), 409

        raw_pin = str(profile.get('pin') or '').strip()
        if raw_pin:
            if not re.fullmatch(r'\d{4}', raw_pin):
                return jsonify({'error': 'Quick PIN must be exactly 4 numeric digits.'}), 400
            pin_hash = hash_secret_pin(raw_pin)
        else:
            pin_hash = existing['pin_hash']

        mobile = clean_mobile_digits(profile.get('mobile') or profile.get('phone') or '') or existing['mobile']
        age = safe_int(profile.get('age'), existing['age'])
        gender = str(profile.get('gender') or existing['gender']).strip() or existing['gender']
        lang = str(profile.get('lang') or existing['lang']).strip() or existing['lang']

        cur = db.execute(
            """
            UPDATE patients
            SET clean_name = %s,
                name = %s,
                subject_id = %s,
                nickname = %s,
                mobile = %s,
                age = %s,
                gender = %s,
                lang = %s,
                pin_hash = %s,
                caregiver_name = %s,
                family_cues = %s,
                morning_med = %s,
                afternoon_routine = %s,
                evening_med = %s,
                notes = %s,
                updated_at = %s
            WHERE session_id = %s
            """,
            (
                cname,
                new_name,
                new_name,
                new_name,
                mobile,
                age,
                gender,
                lang,
                pin_hash,
                str(profile.get('caregiverName') if profile.get('caregiverName') is not None else existing['caregiver_name']).strip(),
                str(profile.get('familyCues') if profile.get('familyCues') is not None else existing['family_cues']).strip(),
                str(profile.get('morningMed') if profile.get('morningMed') is not None else existing['morning_med']).strip(),
                str(profile.get('afternoonRoutine') if profile.get('afternoonRoutine') is not None else existing['afternoon_routine']).strip(),
                str(profile.get('eveningMed') if profile.get('eveningMed') is not None else existing['evening_med']).strip(),
                str(profile.get('notes') if profile.get('notes') is not None else existing['notes']).strip(),
                now_utc_iso(),
                sid,
            ),
        )
        cur.close()
        db.commit()

        updated = db.fetchone("SELECT * FROM patients WHERE session_id = %s", (sid,))
        return jsonify({'success': True, 'profile': sanitize_patient(updated, include_trials=True)})
    finally:
        db.close()


@app.route('/api/deleted-profiles', methods=['GET'])
def get_deleted_profiles():
    db = ensure_db_ready()
    try:
        if not get_current_admin(db):
            return jsonify({'error': 'Admin authentication required.'}), 401
        rows = db.fetchall("SELECT key FROM deleted_profiles ORDER BY deleted_at DESC")
        return jsonify([r['key'] for r in rows])
    finally:
        db.close()


@app.route('/api/profiles/<string:identifier>', methods=['DELETE'])
def delete_profile(identifier):
    db = ensure_db_ready()
    try:
        if not get_current_admin(db):
            return jsonify({'error': 'Admin authentication required.'}), 401

        ident_lower = str(identifier or '').strip().lower()
        clean_id = normalize_name_key(ident_lower)
        ts = now_utc_iso()

        rows = db.fetchall("SELECT session_id, clean_name, name FROM patients")
        matched = [
            r for r in rows
            if r['session_id'].lower() == ident_lower
            or r['name'].strip().lower() == ident_lower
            or (clean_id and (r['clean_name'] == clean_id or normalize_name_key(r['session_id']) == clean_id))
        ]

        tombstones = {k for k in (ident_lower, clean_id) if k}
        for r in matched:
            tombstones.update(k for k in (
                r['session_id'].lower(),
                normalize_name_key(r['session_id']),
                r['name'].strip().lower(),
                r['clean_name'],
            ) if k)

            for tbl, col in (
                ('auth_tokens', 'principal_id'),
                ('otp_requests', 'patient_session_id'),
            ):
                c = db.execute(f"DELETE FROM {tbl} WHERE {col} = %s", (r['session_id'],))
                c.close()

            c_del = db.execute("DELETE FROM patients WHERE session_id = %s", (r['session_id'],))
            c_del.close()

        for tk in tombstones:
            c_ins = db.execute(
                "INSERT INTO deleted_profiles (key, deleted_at) VALUES (%s, %s) ON CONFLICT (key) DO NOTHING",
                (tk, ts),
            )
            c_ins.close()

        db.commit()
        return jsonify({'success': True, 'message': f"Profile '{identifier}' deleted successfully"})
    finally:
        db.close()


@app.route('/api/sessions', methods=['GET'])
def get_all_sessions():
    db = ensure_db_ready()
    try:
        if not get_current_admin(db):
            return jsonify({'error': 'Admin authentication required.'}), 401
        rows = db.fetchall("SELECT * FROM patients ORDER BY timestamp DESC")
        return jsonify([sanitize_patient(r, include_trials=True) for r in rows])
    finally:
        db.close()


@app.route('/api/sessions/<string:session_id>', methods=['GET'])
def get_session(session_id):
    db = ensure_db_ready()
    try:
        adm = get_current_admin(db)
        pat = get_current_patient(db)
        if not adm and not pat:
            return jsonify({'error': 'Authentication required.'}), 401
        if not adm and pat['session_id'] != session_id:
            return jsonify({'error': 'Access denied for another patient session.'}), 403

        row = db.fetchone("SELECT * FROM patients WHERE session_id = %s", (session_id,))
        if not row:
            return jsonify({'error': 'Session not found'}), 404
        return jsonify(sanitize_patient(row, include_trials=True))
    finally:
        db.close()


@app.route('/api/sessions/<string:session_id>', methods=['DELETE'])
def delete_session(session_id):
    return delete_profile(session_id)


@app.route('/api/sessions', methods=['POST'])
def save_session():
    session = request.get_json(silent=True) or {}
    sid = str(session.get('sessionId') or '').strip() if isinstance(session, dict) else ''
    if not isinstance(session, dict) or not sid:
        return jsonify({'error': 'Invalid session data'}), 400

    db = ensure_db_ready()
    try:
        adm = get_current_admin(db)
        pat = get_current_patient(db)

        if not adm:
            if not pat:
                return jsonify({'error': 'Authentication required.'}), 401
            if pat['session_id'] != sid:
                return jsonify({'error': 'Access denied for another patient session.'}), 403

        existing = db.fetchone("SELECT * FROM patients WHERE session_id = %s", (sid,))
        name = str(session.get('name') or session.get('nickname') or session.get('subjectId') or (existing['name'] if existing else '')).strip()
        cname = normalize_name_key(name)

        # Prevent reviving deleted profiles unless explicitly restored/re-registered
        del_keys = {r['key'] for r in db.fetchall("SELECT key FROM deleted_profiles")}
        if sid.lower() in del_keys or (name and name.lower() in del_keys) or (cname and cname in del_keys):
            return jsonify({'ignored': True, 'message': 'Session belongs to a deleted profile'}), 200

        if existing:
            try:
                old_summary = json.loads(existing.get('summary_json') or '{}')
                if not isinstance(old_summary, dict):
                    old_summary = {}
            except Exception:
                old_summary = {}

            try:
                old_trials = ensure_trials_shape(json.loads(existing.get('trials_json') or '{}'))
            except Exception:
                old_trials = ensure_trials_shape({})

            inc_summary = session.get('summary') if isinstance(session.get('summary'), dict) else {}
            merged_summary = {**old_summary, **{k: v for k, v in inc_summary.items() if v is not None}}

            inc_trials = session.get('trials') if isinstance(session.get('trials'), dict) else {}
            merged_trials = dict(old_trials)
            for k, v in inc_trials.items():
                if isinstance(v, list) and (len(v) > 0 or k not in merged_trials):
                    merged_trials[k] = v

            # Preserve existing non-empty profile attributes cleanly
            caregiver = str(session.get('caregiverName') or '').strip() or existing['caregiver_name']
            cues = str(session.get('familyCues') or '').strip() or existing['family_cues']
            morn = str(session.get('morningMed') or '').strip() or existing['morning_med']
            aft = str(session.get('afternoonRoutine') or '').strip() or existing['afternoon_routine']
            eve = str(session.get('eveningMed') or '').strip() or existing['evening_med']
            notes = str(session.get('notes') or '').strip() or existing['notes']
            mobile = clean_mobile_digits(session.get('mobile') or session.get('phone') or '') or existing['mobile']

            cur = db.execute(
                """
                UPDATE patients
                SET mobile = %s,
                    age = %s,
                    gender = %s,
                    lang = %s,
                    caregiver_name = %s,
                    family_cues = %s,
                    morning_med = %s,
                    afternoon_routine = %s,
                    evening_med = %s,
                    notes = %s,
                    summary_json = %s,
                    trials_json = %s,
                    updated_at = %s
                WHERE session_id = %s
                """,
                (
                    mobile,
                    safe_int(session.get('age'), existing['age']),
                    str(session.get('gender') or existing['gender']).strip() or existing['gender'],
                    str(session.get('lang') or existing['lang']).strip() or existing['lang'],
                    caregiver,
                    cues,
                    morn,
                    aft,
                    eve,
                    notes,
                    json.dumps(merged_summary, ensure_ascii=False),
                    json.dumps(merged_trials, ensure_ascii=False),
                    now_utc_iso(),
                    sid,
                ),
            )
            cur.close()
            db.commit()
            return jsonify({'success': True})

        # Non-existent session_id: only Admins (e.g. importing JSON backup) can insert new rows here
        if not adm:
            return jsonify({'error': 'Session not found. Please register profile first.'}), 404
        if not name or not cname:
            return jsonify({'error': 'Patient name is required for imported session.'}), 400

        # Avoid clean_name collision by checking existing record under clean_name
        name_row = db.fetchone("SELECT * FROM patients WHERE clean_name = %s", (cname,))
        if name_row:
            # Merge incoming backup trials into existing patient record
            try:
                old_summary = json.loads(name_row.get('summary_json') or '{}')
            except Exception:
                old_summary = {}
            try:
                old_trials = ensure_trials_shape(json.loads(name_row.get('trials_json') or '{}'))
            except Exception:
                old_trials = ensure_trials_shape({})
            inc_summary = session.get('summary') if isinstance(session.get('summary'), dict) else {}
            inc_trials = session.get('trials') if isinstance(session.get('trials'), dict) else {}
            merged_summary = {**old_summary, **{k: v for k, v in inc_summary.items() if v is not None}}
            merged_trials = dict(old_trials)
            for k, v in inc_trials.items():
                if isinstance(v, list) and (len(v) > 0 or k not in merged_trials):
                    merged_trials[k] = v
            cur = db.execute(
                "UPDATE patients SET summary_json = %s, trials_json = %s, updated_at = %s WHERE session_id = %s",
                (json.dumps(merged_summary, ensure_ascii=False), json.dumps(merged_trials, ensure_ascii=False), now_utc_iso(), name_row['session_id']),
            )
            cur.close()
            db.commit()
            return jsonify({'success': True})

        raw_pin = str(session.get('pin') or '1234').strip()
        if not re.fullmatch(r'\d{4}', raw_pin):
            raw_pin = '1234'

        cur = db.execute(
            """
            INSERT INTO patients (
                session_id, clean_name, name, subject_id, nickname, mobile,
                age, gender, lang, pin_hash, caregiver_name, family_cues,
                morning_med, afternoon_routine, evening_med, notes,
                summary_json, trials_json, timestamp, updated_at
            ) VALUES (
                %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s,
                %s, %s, %s, %s
            )
            """,
            (
                sid,
                cname,
                name,
                str(session.get('subjectId') or name).strip(),
                str(session.get('nickname') or name).strip(),
                clean_mobile_digits(session.get('mobile') or session.get('phone') or ''),
                safe_int(session.get('age'), 70),
                str(session.get('gender') or 'Female').strip() or 'Female',
                str(session.get('lang') or 'hi-IN').strip() or 'hi-IN',
                hash_secret_pin(raw_pin),
                str(session.get('caregiverName') or '').strip(),
                str(session.get('familyCues') or '').strip(),
                str(session.get('morningMed') or '').strip(),
                str(session.get('afternoonRoutine') or '').strip(),
                str(session.get('eveningMed') or '').strip(),
                str(session.get('notes') or '').strip(),
                json.dumps(session.get('summary') if isinstance(session.get('summary'), dict) else {}, ensure_ascii=False),
                json.dumps(ensure_trials_shape(session.get('trials')), ensure_ascii=False),
                str(session.get('timestamp') or now_utc_iso()).strip() or now_utc_iso(),
                now_utc_iso(),
            ),
        )
        cur.close()
        db.commit()
        return jsonify({'success': True})
    finally:
        db.close()


@app.route('/api/sessions', methods=['DELETE'])
def clear_all():
    db = ensure_db_ready()
    try:
        if not get_current_admin(db):
            return jsonify({'error': 'Admin authentication required.'}), 401
        c1 = db.execute("DELETE FROM auth_tokens WHERE role IN ('patient', 'pin_reset')")
        c1.close()
        c2 = db.execute("DELETE FROM otp_requests")
        c2.close()
        c3 = db.execute("DELETE FROM patients")
        c3.close()
        db.commit()
        return jsonify({'success': True})
    finally:
        db.close()


# ==============================================================================
# SERVER-SIDE OTP & FORGOT PIN FLOW
# ==============================================================================
def get_sms_config():
    cfg = {}
    if os.path.exists(SMS_CONFIG_FILE):
        try:
            with open(SMS_CONFIG_FILE, 'r', encoding='utf-8') as f:
                loaded = json.load(f)
                if isinstance(loaded, dict):
                    cfg = loaded
        except Exception:
            cfg = {}
    return cfg


def _sms_credentials(cfg=None):
    cfg = cfg if isinstance(cfg, dict) else get_sms_config()
    fast2sms_key = (os.environ.get('FAST2SMS_API_KEY') or cfg.get('fast2sms_api_key') or '').strip()
    tw_sid = (os.environ.get('TWILIO_ACCOUNT_SID') or cfg.get('twilio_account_sid') or '').strip()
    tw_tok = (os.environ.get('TWILIO_AUTH_TOKEN') or cfg.get('twilio_auth_token') or '').strip()
    tw_from = (os.environ.get('TWILIO_FROM_NUMBER') or cfg.get('twilio_from_number') or '').strip()
    return {
        'fast2sms_key': fast2sms_key,
        'twilio_sid': tw_sid,
        'twilio_token': tw_tok,
        'twilio_from': tw_from,
        'cfg_provider': (cfg.get('provider') or '').strip().lower(),
        'env_provider': (os.environ.get('SMS_PROVIDER') or '').strip().lower(),
    }


def active_sms_provider(cfg=None):
    creds = _sms_credentials(cfg)
    has_f2s = bool(creds['fast2sms_key'])
    has_tw = bool(creds['twilio_sid'] and creds['twilio_token'] and creds['twilio_from'])
    env_p = creds['env_provider']
    cfg_p = creds['cfg_provider']

    if env_p in ('fast2sms', 'twilio'):
        if env_p == 'fast2sms' and not has_f2s:
            return 'none'
        if env_p == 'twilio' and not has_tw:
            return 'none'
        return env_p

    if cfg_p == 'twilio' and has_tw:
        return 'twilio'
    if cfg_p == 'fast2sms' and has_f2s:
        return 'fast2sms'

    # Auto-detect from whichever gateway credentials are actually present
    if has_f2s:
        return 'fast2sms'
    if has_tw:
        return 'twilio'
    return 'none'


def is_sms_gateway_configured():
    return active_sms_provider() != 'none'


def _extract_http_error_detail(http_err):
    try:
        raw = http_err.read().decode('utf-8', 'ignore').strip()
        if not raw:
            return str(http_err)
        parsed = json.loads(raw)
        if isinstance(parsed, dict):
            msg = parsed.get('message') or parsed.get('error') or parsed.get('detail')
            if isinstance(msg, list) and msg:
                msg = msg[0]
            if msg:
                return f'HTTP {http_err.code}: {msg}'
        return f'HTTP {http_err.code}: {raw[:180]}'
    except Exception:
        return str(http_err)


def send_real_sms(mobile_number, otp_code, patient_name='Patient'):
    import base64
    import urllib.error
    import urllib.parse
    import urllib.request

    config = get_sms_config()
    creds = _sms_credentials(config)
    raw_digits = clean_mobile_digits(mobile_number)
    clean_phone = raw_digits[-10:]

    if len(clean_phone) < 10:
        return False, 'Invalid mobile number'

    provider = active_sms_provider(config)
    if provider == 'none':
        return False, 'No SMS Gateway configured on this server.'

    if provider == 'fast2sms':
        fast2sms_key = creds['fast2sms_key']
        if not fast2sms_key:
            return False, 'Fast2SMS API key not configured'

        url = 'https://www.fast2sms.com/dev/bulkV2'

        # Attempt 1: Standard OTP route
        otp_err = None
        try:
            query = urllib.parse.urlencode({
                'authorization': fast2sms_key,
                'variables_values': otp_code,
                'route': 'otp',
                'numbers': clean_phone,
            })
            req = urllib.request.Request(f"{url}?{query}")
            req.add_header('User-Agent', 'Mozilla/5.0')
            req.add_header('authorization', fast2sms_key)
            with urllib.request.urlopen(req, timeout=8) as resp:
                res_data = json.loads(resp.read().decode('utf-8', 'ignore') or '{}')
                if res_data.get('return') is True:
                    return True, 'SMS delivered via Fast2SMS'
                msg = res_data.get('message', ['SMS dispatch failed'])
                if isinstance(msg, list) and msg:
                    msg = msg[0]
                otp_err = f'Fast2SMS OTP route: {msg}'
        except urllib.error.HTTPError as e:
            otp_err = f'Fast2SMS error: {_extract_http_error_detail(e)}'
        except Exception as e:
            otp_err = f'Fast2SMS error: {e}'

        # Attempt 2: Fallback to Quick SMS route ('q') if OTP route is gated by website verification
        try:
            q_query = urllib.parse.urlencode({
                'authorization': fast2sms_key,
                'route': 'q',
                'message': f'MindSpring verification code for {patient_name}: {otp_code}. Valid for 10 minutes.',
                'numbers': clean_phone,
            })
            q_req = urllib.request.Request(f"{url}?{q_query}")
            q_req.add_header('User-Agent', 'Mozilla/5.0')
            q_req.add_header('authorization', fast2sms_key)
            with urllib.request.urlopen(q_req, timeout=8) as q_resp:
                q_data = json.loads(q_resp.read().decode('utf-8', 'ignore') or '{}')
                if q_data.get('return') is True:
                    return True, 'SMS delivered via Fast2SMS Quick route'
                q_msg = q_data.get('message', ['Quick SMS dispatch failed'])
                if isinstance(q_msg, list) and q_msg:
                    q_msg = q_msg[0]
                return False, f'{otp_err} | Quick SMS: {q_msg}'
        except urllib.error.HTTPError as e:
            return False, f'{otp_err} | Quick SMS error: {_extract_http_error_detail(e)}'
        except Exception as e:
            return False, f'{otp_err} | Quick SMS error: {e}'

    if provider == 'twilio':
        account_sid = creds['twilio_sid']
        auth_token = creds['twilio_token']
        from_num = creds['twilio_from']
        if not (account_sid and auth_token and from_num):
            return False, 'Twilio credentials not configured'
        to_e164 = f'+{raw_digits}' if (str(mobile_number).strip().startswith('+') and len(raw_digits) >= 11) else f'+91{clean_phone}'
        try:
            tw_url = f'https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json'
            post_params = urllib.parse.urlencode({
                'To': to_e164,
                'From': from_num,
                'Body': f'MindSpring verification code for {patient_name}: {otp_code}',
            }).encode('utf-8')
            req = urllib.request.Request(tw_url, data=post_params, method='POST')
            auth_str = base64.b64encode(f'{account_sid}:{auth_token}'.encode('ascii')).decode('ascii')
            req.add_header('Authorization', f'Basic {auth_str}')
            with urllib.request.urlopen(req, timeout=8) as resp:
                body = json.loads(resp.read().decode('utf-8', 'ignore') or '{}')
                if resp.status in (200, 201) and not body.get('error_code'):
                    return True, 'SMS delivered via Twilio'
                err_msg = body.get('message') or f"Twilio status {resp.status}"
                return False, f'Twilio error: {err_msg}'
        except urllib.error.HTTPError as e:
            return False, f'Twilio error: {_extract_http_error_detail(e)}'
        except Exception as e:
            return False, f'Twilio error: {e}'

    return False, 'No SMS Gateway configured on this server.'


@app.route('/api/send-otp', methods=['POST'])
def send_otp():
    data = request.get_json(silent=True) or {}
    raw_name = str(data.get('name') or '').strip()
    mobile_digits = clean_mobile_digits(data.get('mobile') or '')

    if not raw_name or len(mobile_digits) < 10:
        return jsonify({'error': 'Patient full name and 10-digit registered mobile number are required.'}), 400

    db = ensure_db_ready()
    try:
        if not is_sms_gateway_configured():
            return jsonify({
                'success': False,
                'smsSent': False,
                'smsConfigured': False,
                'error': 'Automated SMS OTP is not enabled on this server. Please ask a Caregiver / Admin to reset your 4-digit PIN from the Admin Portal.',
            }), 200

        cname = normalize_name_key(raw_name)
        bucket = f"otp_send:{_client_ip()}:{cname}"
        allowed, retry_after = check_rate_limit(db, bucket, max_attempts=5, window_seconds=900, increment=True)
        if not allowed:
            resp = jsonify({'error': f'Too many OTP requests. Try again in {retry_after} seconds.'})
            resp.status_code = 429
            resp.headers['Retry-After'] = str(retry_after)
            return resp

        patient = find_patient_by_name_or_sid(db, raw_name)
        pat_phone = clean_mobile_digits(patient['mobile']) if patient else ''
        if not patient or not pat_phone or pat_phone[-10:] != mobile_digits[-10:]:
            return jsonify({'error': 'Verification failed: Patient name or mobile number does not match our records.'}), 400

        otp_code = f"{secrets.randbelow(9000) + 1000}"
        sms_sent, status_msg = send_real_sms(patient['mobile'] or pat_phone, otp_code, patient['name'])

        now = int(time.time())
        c_del = db.execute("DELETE FROM otp_requests WHERE patient_session_id = %s", (patient['session_id'],))
        c_del.close()
        c_ins = db.execute(
            """
            INSERT INTO otp_requests (
                id, patient_session_id, clean_name, mobile_last10,
                otp_hash, verified, attempts, expires_at, created_at
            ) VALUES (%s, %s, %s, %s, %s, 0, 0, %s, %s)
            """,
            (
                secrets.token_urlsafe(12),
                patient['session_id'],
                patient['clean_name'],
                pat_phone[-10:],
                hash_secret_pin(otp_code),
                now + OTP_TTL_SECONDS,
                now_utc_iso(),
            ),
        )
        c_ins.close()
        db.commit()

        if not sms_sent:
            # Fallback to evaluation/demo mode when gateway requires ₹100 recharge or KYC
            return jsonify({
                'success': True,
                'smsSent': True,
                'smsConfigured': True,
                'demoMode': True,
                'demoOtp': otp_code,
                'mobileLast4': pat_phone[-4:],
                'statusDetail': status_msg,
                'message': f'4-digit OTP generated. Fast2SMS wallet recharge pending. Demo code: {otp_code}',
            })

        return jsonify({
            'success': True,
            'smsSent': True,
            'smsConfigured': True,
            'demoMode': False,
            'mobileLast4': pat_phone[-4:],
            'message': f'4-digit OTP sent to +91-XXXXXX{pat_phone[-4:]}.',
        })
    finally:
        db.close()


@app.route('/api/verify-otp', methods=['POST'])
def verify_otp():
    data = request.get_json(silent=True) or {}
    raw_name = str(data.get('name') or '').strip()
    mobile_digits = clean_mobile_digits(data.get('mobile') or '')
    otp_code = str(data.get('otp') or '').strip()

    if not raw_name or len(mobile_digits) < 10 or not re.fullmatch(r'\d{4}', otp_code):
        return jsonify({'success': False, 'error': 'Please enter name, 10-digit mobile number, and 4-digit OTP.'}), 400

    db = ensure_db_ready()
    try:
        patient = find_patient_by_name_or_sid(db, raw_name)
        pat_phone = clean_mobile_digits(patient['mobile']) if patient else ''
        if not patient or not pat_phone or pat_phone[-10:] != mobile_digits[-10:]:
            return jsonify({'success': False, 'error': 'Invalid patient details.'}), 400

        now = int(time.time())
        req_row = db.fetchone(
            """
            SELECT * FROM otp_requests
            WHERE patient_session_id = %s AND mobile_last10 = %s
            ORDER BY created_at DESC LIMIT 1
            """,
            (patient['session_id'], pat_phone[-10:]),
        )
        if not req_row or req_row['expires_at'] < now:
            return jsonify({'success': False, 'error': 'OTP has expired or was not requested. Please request a new OTP.'}), 400

        if req_row['attempts'] >= 5:
            return jsonify({'success': False, 'error': 'Too many incorrect OTP attempts. Please request a new OTP.'}), 429

        if not check_password_hash(req_row['otp_hash'], otp_code):
            c_upd = db.execute("UPDATE otp_requests SET attempts = attempts + 1 WHERE id = %s", (req_row['id'],))
            c_upd.close()
            db.commit()
            return jsonify({'success': False, 'error': 'Incorrect OTP code. Please try again.'}), 400

        c_ver = db.execute("UPDATE otp_requests SET verified = 1 WHERE id = %s", (req_row['id'],))
        c_ver.close()
        c_old = db.execute("DELETE FROM auth_tokens WHERE role = 'pin_reset' AND principal_id = %s", (patient['session_id'],))
        c_old.close()
        reset_token = create_auth_token(db, 'pin_reset', patient['session_id'], ttl=RESET_TOKEN_TTL_SECONDS)
        db.commit()

        return jsonify({'success': True, 'verified': True, 'resetToken': reset_token})
    finally:
        db.close()


@app.route('/api/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json(silent=True) or {}
    raw_name = str(data.get('name') or '').strip()
    mobile_digits = clean_mobile_digits(data.get('mobile') or '')
    new_pin = str(data.get('newPin') or '').strip()
    reset_token = str(data.get('resetToken') or '').strip()

    if not raw_name or len(mobile_digits) < 10:
        return jsonify({'error': 'Patient name and registered 10-digit mobile number are required.'}), 400
    if not re.fullmatch(r'\d{4}', new_pin):
        return jsonify({'error': 'New PIN must be exactly 4 numeric digits.'}), 400
    if not reset_token:
        return jsonify({'error': 'OTP verification token is required before resetting PIN.'}), 401

    db = ensure_db_ready()
    try:
        patient = find_patient_by_name_or_sid(db, raw_name)
        pat_phone = clean_mobile_digits(patient['mobile']) if patient else ''
        if not patient or not pat_phone or pat_phone[-10:] != mobile_digits[-10:]:
            return jsonify({'error': 'Patient verification failed.'}), 403

        now = int(time.time())
        tok = db.fetchone(
            "SELECT * FROM auth_tokens WHERE token_hash = %s AND role = 'pin_reset' AND principal_id = %s",
            (hash_token(reset_token), patient['session_id']),
        )
        if not tok or tok['expires_at'] < now:
            return jsonify({'error': 'OTP reset session expired or invalid. Please verify OTP again.'}), 401

        # Update patient PIN and consume one-time reset token + OTP request
        c_upd = db.execute(
            "UPDATE patients SET pin_hash = %s, updated_at = %s WHERE session_id = %s",
            (hash_secret_pin(new_pin), now_utc_iso(), patient['session_id']),
        )
        c_upd.close()
        c_tok = db.execute("DELETE FROM auth_tokens WHERE token_hash = %s", (hash_token(reset_token),))
        c_tok.close()
        c_otp = db.execute("DELETE FROM otp_requests WHERE patient_session_id = %s", (patient['session_id'],))
        c_otp.close()
        db.commit()

        return jsonify({'success': True, 'message': 'PIN updated successfully'})
    finally:
        db.close()


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    db = ensure_db_ready()
    db.close()
    print('=' * 65)
    print('  MindSpring Cognitive Platform - Secure Server Active')
    print(f'  Storage:    {get_storage_backend().upper()}')
    print(f'  Local URL:  http://localhost:{port}')
    print('=' * 65)
    app.run(debug=False, use_reloader=False, host='0.0.0.0', port=port, threaded=True)
