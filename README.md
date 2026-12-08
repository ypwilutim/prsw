# Persawi 2026 - Media Center (Standalone)

Aplikasi dokumentasi Photos & Video untuk Persawi 2026 (YPWI Luwu Timur) - Versi Standalone dengan MariaDB & Local Storage.

## Perubahan dari Versi GAS

| Fitur | Versi GAS (Lama) | Versi Standalone (Baru) |
|-------|------------------|------------------------|
| Database | Google Sheets | MariaDB |
| Penyimpanan File | Google Drive + Cloudflare R2 | Local Filesystem (folder `uploads/`) |
| Autentikasi | Custom token di Script Properties | JWT (JSON Web Token) |
| Backend | Google Apps Script | Node.js + Express |
| Deploy | Apps Script + Shared Hosting | Docker / Node.js langsung |
| Batas Upload | 25MB (Drive), 2GB (R2) | **Tidak ada batas** (default 5GB/file) |

## Stack Teknologi

- **Backend**: Node.js 20 + Express
- **Database**: MariaDB 11.4
- **Storage**: Local filesystem (organized by unit/date)
- **Auth**: JWT dengan bcrypt password hashing
- **Frontend**: HTML + Tailwind CSS (tidak berubah)
- **Container**: Docker + Docker Compose

## Quick Start dengan Docker (Rekomendasi)

### Prasyarat
- Docker & Docker Compose terinstall

### Jalankan
```bash
# Clone/download project
cd persawi2026-main

# Jalankan dengan Docker Compose
docker-compose up -d

# Inisialisasi database (hanya sekali di awal)
docker-compose exec app npm run db:init

# Cek logs
docker-compose logs -f app
```

Aplikasi akan berjalan di: **http://localhost:3000**

### Akun Default
| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin2026` |
| Media | `malili1` | `media2026` |

> **Penting**: Ganti password default setelah login pertama!

---

## Manual Install (Tanpa Docker)

### Prasyarat
- Node.js 18+
- MariaDB/MySQL 10.6+

### Setup Database
```bash
# Buat database & user
mysql -u root -p <<EOF
CREATE DATABASE persawi_media CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'persawi_user'@'localhost' IDENTIFIED BY 'persawi_pass_2026';
GRANT ALL PRIVILEGES ON persawi_media.* TO 'persawi_user'@'localhost';
FLUSH PRIVILEGES;
EOF
```

### Setup Aplikasi
```bash
cd persawi2026-main

# Install dependencies
npm install

# Copy dan edit environment
cp .env.example .env  # Edit sesuai kebutuhan

# Inisialisasi database
npm run db:init

# Jalankan development server
npm run dev

# Atau production
npm start
```

### Environment Variables (.env)
```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=persawi_media
DB_USER=persawi_user
DB_PASSWORD=persawi_pass_2026

# JWT (GANTI DI PRODUCTION!)
JWT_SECRET=persawi_2026_super_secret_key_change_in_production
JWT_EXPIRES_IN=12h

# File Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880000

# Event Config
EVENT_NAME=PERSAWI 2026
EVENT_SUBTITLE=Perkemahan Santri Wahdah Islamiyah
EVENT_SLOGAN=Tunas Muda Berjiwa Rabbani Menuju Luwu Timur Juara
SEKOLAH=SDIT Insan Rabbani Malili
MAX_FILE_MB=25
MAX_R2_MB=2048
```

---

## Struktur Project

```
persawi2026-main/
├── src/
│   ├── server.js           # Entry point Express app
│   ├── config/
│   │   └── db.js           # MariaDB connection pool
│   ├── routes/
│   │   ├── auth.js         # Login, register, verify, change-password
│   │   ├── media.js        # Upload, get media, delete media
│   │   ├── rundown.js      # CRUD rundown, task progress
│   │   └── admin.js        # Users, config, sekolah list
│   ├── middleware/
│   ├── utils/
│   │   ├── auth.js         # JWT generate/verify, auth middleware
│   │   ├── storage.js      # Local file storage helpers
│   │   └── config.js       # Config key-value helpers
│   └── db/
│       └── init.js         # Database schema initialization
├── uploads/                # File storage (auto-created)
│   └── {unit_slug}/
│       └── {year}/{month}/{day}/
│           └── {timestamp}-{random}-{filename}
├── public.html             # Galeri publik
├── login.html              # Halaman login
├── register.html           # Registrasi media
├── media.html              # Panel upload media
├── admin.html              # Dashboard admin
├── index.html              # Redirect ke public.html
├── config.js               # Frontend config & API helpers
├── package.json
├── Dockerfile
├── docker-compose.yml
├── .env                    # Environment config
└── README.md
```

---

## API Endpoints

### Auth (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/login` | Login user |
| POST | `/api/register` | Registrasi media baru |
| GET | `/api/verify` | Verifikasi token (butuh auth) |
| POST | `/api/change-password` | Ganti password (butuh auth) |
| GET | `/api/config` | Ambil konfigurasi sistem |
| GET | `/api/sekolah` | Daftar sekolah untuk registrasi |
| GET | `/api/ping` | Health check |

### Media (Butuh Auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/media` | List media (filter: unit, kategori) |
| POST | `/api/media/upload` | Upload file(s) multipart/form-data |
| DELETE | `/api/media/:id` | Hapus media (admin only) |

### Rundown (Butuh Auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/rundown` | List rundown |
| POST | `/api/rundown` | Tambah rundown (admin) |
| DELETE | `/api/rundown/:id` | Hapus rundown (admin) |
| GET | `/api/my-progress` | Progress tugas user media |
| GET | `/api/task-progress` | Progress semua unit (admin) |

### Admin (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List users |
| POST | `/api/users` | Tambah user |
| PUT | `/api/config` | Update konfigurasi |

---

## Format Upload File

File disimpan di lokal dengan struktur:
```
uploads/
└── {unit_slug}/
    └── {YYYY}/{MM}/{DD}/
        └── {timestamp}-{random}-{filename}
```

Contoh: `uploads/sdit_insan_rabbani_malili/2026/12/08/1702034567-a1b2c3d4-foto.jpg`

URL akses: `http://localhost:3000/uploads/sdit_insan_rabbani_malili/2026/12/08/1702034567-a1b2c3d4-foto.jpg`

---

## Migrasi dari Versi GAS

Jika ingin memigrasikan data dari Google Sheets:

1. Export sheet `Users`, `Media`, `Rundown`, `TaskProgress`, `Config` ke CSV
2. Import ke MariaDB menggunakan script custom atau tool seperti `csvsql`
3. File di Google Drive/R2 perlu di-download dan di-upload ulang (atau simpan URL lama di database)

---

## Production Checklist

- [ ] Ganti `JWT_SECRET` di `.env` dengan string random 64+ karakter
- [ ] Ganti password default admin & media
- [ ] Set `NODE_ENV=production`
- [ ] Setup reverse proxy (Nginx/Traefik) dengan SSL
- [ ] Konfigurasi firewall: hanya port 80/443 & 3306 (internal)
- [ ] Setup backup otomatis database & folder `uploads/`
- [ ] Monitor disk space (folder `uploads/` bisa membesar)
- [ ] Set `MAX_FILE_SIZE` sesuai kebutuhan (default 5GB)

---

## Backup & Restore

### Database
```bash
# Backup
docker-compose exec mariadb mysqldump -u persawi_user -p persawi_media > backup_$(date +%F).sql

# Restore
docker-compose exec -T mariadb mysql -u persawi_user -p persawi_media < backup_2026-12-08.sql
```

### Files
```bash
# Backup folder uploads
tar -czf uploads_backup_$(date +%F).tar.gz uploads/
```

---

## Troubleshooting

### Database connection failed
- Pastikan MariaDB running: `docker-compose ps`
- Cek credentials di `.env` sama dengan `docker-compose.yml`
- Cek log: `docker-compose logs mariadb`

### Upload gagal / file tidak muncul
- Cek permission folder `uploads/`: `chmod -R 755 uploads/`
- Cek disk space: `df -h`
- Cek log aplikasi: `docker-compose logs app`

### Login gagal
- Pastikan `JWT_SECRET` sama antara restart
- Cek apakah user ada di database: `docker-compose exec mariadb mysql -u persawi_user -p -e "SELECT * FROM persawi_media.users"`

---

## License

Internal use - YPWI Luwu Timur