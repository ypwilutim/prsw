/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19-11.8.6-MariaDB, for debian-linux-gnu (x86_64)
--
-- Host: localhost    Database: persawi_db
-- ------------------------------------------------------
-- Server version	11.8.6-MariaDB-5ubuntu0.1 from Ubuntu

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

--
-- Table structure for table `album_stats`
--

DROP TABLE IF EXISTS `album_stats`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `album_stats` (
  `batch_id` varchar(64) NOT NULL,
  `likes` int(10) unsigned NOT NULL DEFAULT 0,
  `comments` int(10) unsigned NOT NULL DEFAULT 0,
  `views` int(10) unsigned NOT NULL DEFAULT 0,
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`batch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `album_stats`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `album_stats` WRITE;
/*!40000 ALTER TABLE `album_stats` DISABLE KEYS */;
INSERT INTO `album_stats` VALUES
('BATCH-1794505956483-3922',1,0,11,'2026-12-07 11:48:53'),
('single-MED-1794469902688-434',1,0,7,'2026-11-16 10:08:03'),
('single-MED-1794475431611-167',1,0,3,'2026-11-13 11:38:25');
/*!40000 ALTER TABLE `album_stats` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `comments`
--

DROP TABLE IF EXISTS `comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `comments` (
  `id` varchar(64) NOT NULL,
  `batch_id` varchar(64) NOT NULL,
  `item_id` varchar(64) DEFAULT '',
  `visitor_id` varchar(64) NOT NULL,
  `name` varchar(40) NOT NULL,
  `text` text NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `status` enum('published','rejected') NOT NULL DEFAULT 'published',
  PRIMARY KEY (`id`),
  KEY `idx_batch` (`batch_id`),
  KEY `idx_visitor` (`visitor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `comments`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `comments` WRITE;
/*!40000 ALTER TABLE `comments` DISABLE KEYS */;
/*!40000 ALTER TABLE `comments` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `competition_schedule`
--

DROP TABLE IF EXISTS `competition_schedule`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `competition_schedule` (
  `id` varchar(64) NOT NULL,
  `competition_id` varchar(64) NOT NULL,
  `tanggal` date NOT NULL,
  `jam` time NOT NULL,
  `lokasi` varchar(200) NOT NULL DEFAULT '',
  `keterangan` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_competition` (`competition_id`),
  KEY `idx_tanggal` (`tanggal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `competition_schedule`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `competition_schedule` WRITE;
/*!40000 ALTER TABLE `competition_schedule` DISABLE KEYS */;
/*!40000 ALTER TABLE `competition_schedule` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `competitions`
--

DROP TABLE IF EXISTS `competitions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `competitions` (
  `id` varchar(64) NOT NULL,
  `nama` varchar(128) NOT NULL,
  `kategori` varchar(64) NOT NULL DEFAULT 'Kegiatan_Lomba',
  `criteria` text DEFAULT NULL COMMENT 'JSON array: [{name, max_score}]',
  `description` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_kategori` (`kategori`),
  KEY `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `competitions`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `competitions` WRITE;
/*!40000 ALTER TABLE `competitions` DISABLE KEYS */;
INSERT INTO `competitions` VALUES
('COMP-ADZAN','Adzan','Kegiatan_Lomba','[{\"name\":\"Tajwid\",\"max_score\":40},{\"name\":\"Makhraj\",\"max_score\":30},{\"name\":\"Nada\",\"max_score\":30}]','Dinilai per siswa',0,'2026-11-18 09:37:51','2026-11-18 12:50:47'),
('COMP-CCI','Cerdas Cermat Islam (CCI)','Kegiatan_Lomba','[{\"name\":\"Kecepatan\",\"max_score\":30},{\"name\":\"Ketepatan Jawaban\",\"max_score\":50},{\"name\":\"Kedisiplinan\",\"max_score\":20}]','Dinilai per tim/kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:49'),
('COMP-JELAJAH','Penjelajahan / Tadabbur Alam','Kegiatan_Lomba','[{\"name\":\"Kerjasama Tim\",\"max_score\":40},{\"name\":\"Ketepatan Rute\",\"max_score\":30},{\"name\":\"Kreativitas\",\"max_score\":30}]','Dinilai per regu/kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:54'),
('COMP-LKBB','Lomba Ketangkasan Baris Berbaris (LKBB)','Kegiatan_Lomba','[{\"name\":\"Kerapian Baris\",\"max_score\":30},{\"name\":\"Kekompakan\",\"max_score\":30},{\"name\":\"Kreativitas Yel\",\"max_score\":20},{\"name\":\"Timing/Waktu\",\"max_score\":20}]','Dinilai per regu/kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:51'),
('COMP-MASAK','Memasak / Tata Boga Rimba','Makan_Bersama','[{\"name\":\"Rasa\",\"max_score\":40},{\"name\":\"Tampilan\",\"max_score\":30},{\"name\":\"Kreativitas\",\"max_score\":30}]','Dinilai per tim/kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:58'),
('COMP-MHQ','Musabaqah Hifdzil Qur\'an (MHQ)','Kegiatan_Lomba','[{\"name\":\"Tajwid\",\"max_score\":40},{\"name\":\"Makhraj\",\"max_score\":30},{\"name\":\"Nada/Ikhfa\",\"max_score\":30}]','Dinilai per siswa',0,'2026-11-18 09:37:51','2026-11-18 12:50:52'),
('COMP-OPERASI','Operasi Semut (Bakti Sosial)','Candid_Lainnya','[{\"name\":\"Kepedulian\",\"max_score\":40},{\"name\":\"Kerjasama\",\"max_score\":30},{\"name\":\"Kreativitas\",\"max_score\":30}]','Dinilai per kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:41'),
('COMP-PENTAS','Pentas Seni','Kegiatan_Lomba','[{\"name\":\"Konsep/Rasa\",\"max_score\":40},{\"name\":\"Ekspresi\",\"max_score\":30},{\"name\":\"Kreativitas\",\"max_score\":30}]','Dinilai per regu/kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:55'),
('COMP-PIONERING','Pionering','Kegiatan_Lomba','[{\"name\":\"Konstruksi\",\"max_score\":40},{\"name\":\"Kerapian\",\"max_score\":30},{\"name\":\"Kreativitas\",\"max_score\":30}]','Dinilai per regu/kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:57'),
('COMP-TESTIMONI','Testimoni Perjalanan','Keberangkatan_Kedatangan','[{\"name\":\"Kreativitas\",\"max_score\":50},{\"name\":\"Konten\",\"max_score\":50}]','Dinilai per kontingen',0,'2026-11-18 09:37:51','2026-11-18 12:50:44');
/*!40000 ALTER TABLE `competitions` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `config`
--

DROP TABLE IF EXISTS `config`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `config` (
  `config_key` varchar(64) NOT NULL,
  `config_value` text DEFAULT NULL,
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `config`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `config` WRITE;
/*!40000 ALTER TABLE `config` DISABLE KEYS */;
INSERT INTO `config` VALUES
('AUTH_ITERATIONS','5000','2026-12-08 07:40:10'),
('AUTH_LOCK_MINUTES','15','2026-12-08 07:40:10'),
('AUTH_MAX_ATTEMPTS','5','2026-12-08 07:40:10'),
('DEFAULT_MEDIA_STATUS','published','2026-12-08 07:40:10'),
('ENABLE_MODERATION','false','2026-12-08 07:40:10'),
('ENABLE_PWA','true','2026-12-08 07:40:10'),
('EVENT_NAME','PERSAWI 2026','2026-12-08 07:40:10'),
('EVENT_SLOGAN','Tunas Muda Berjiwa Rabbani Menuju Luwu Timur Juara','2026-11-17 21:28:54'),
('EVENT_SUBTITLE','Perkemahan Santri Wahdah Islamiyah','2026-11-17 21:28:54'),
('FOLDER_ID','TEMPEL_FOLDER_ID_DISINI','2026-12-08 07:40:10'),
('FORCE_R2_ALL','true','2026-12-08 07:40:10'),
('GALLERY_PAGE_SIZE','24','2026-11-17 21:28:54'),
('MAX_FILE_MB','25','2026-12-08 07:40:10'),
('MAX_FILE_MB_PENDAFTARAN','5','2026-11-18 09:37:51'),
('MAX_R2_MB','2048','2026-12-08 07:40:10'),
('MAX_SISWA_PER_KONTINGEN','50','2026-11-18 09:37:51'),
('PENDAFTARAN_DEADLINE','2026-12-10','2026-11-18 09:37:51'),
('PENDAFTARAN_ENABLED','true','2026-11-18 09:37:51'),
('PENDDAFTARAN_USER_COUNTER','3','2026-11-18 11:46:12'),
('REMINDER_ENABLED','true','2026-12-08 07:40:10'),
('REMINDER_HOURS_BEFORE','12','2026-12-08 07:40:10'),
('SEKOLAH','SDIT Insan Rabbani Malili','2026-12-08 07:40:10'),
('STORAGE_QUOTA_MB_PER_UNIT','0','2026-12-08 07:40:10'),
('UPLOAD_DIR','/var/www/persawi/uploads','2026-11-18 09:37:51'),
('USER_COUNTER','0','2026-11-17 22:29:30');
/*!40000 ALTER TABLE `config` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `juri_assignments`
--

DROP TABLE IF EXISTS `juri_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `juri_assignments` (
  `juri_id` int(10) unsigned NOT NULL,
  `competition_id` varchar(64) NOT NULL,
  `assigned_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`juri_id`,`competition_id`),
  KEY `idx_competition` (`competition_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `juri_assignments`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `juri_assignments` WRITE;
/*!40000 ALTER TABLE `juri_assignments` DISABLE KEYS */;
INSERT INTO `juri_assignments` VALUES
(49,'COMP-LKBB','2026-11-18 11:40:22');
/*!40000 ALTER TABLE `juri_assignments` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `likes`
--

DROP TABLE IF EXISTS `likes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `likes` (
  `batch_id` varchar(64) NOT NULL,
  `visitor_id` varchar(64) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`batch_id`,`visitor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `likes`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `likes` WRITE;
/*!40000 ALTER TABLE `likes` DISABLE KEYS */;
INSERT INTO `likes` VALUES
('BATCH-1794505956483-3922','V-mwe4ar23-jaymzt6r','2026-11-13 06:27:32'),
('single-MED-1794469902688-434','V-mwe4ar23-jaymzt6r','2026-11-13 06:27:28'),
('single-MED-1794475431611-167','V-mwe4ar23-jaymzt6r','2026-11-13 06:27:31');
/*!40000 ALTER TABLE `likes` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `media`
--

DROP TABLE IF EXISTS `media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `media` (
  `id` varchar(64) NOT NULL,
  `timestamp` datetime DEFAULT NULL,
  `unit` varchar(128) DEFAULT '',
  `uploader` varchar(128) DEFAULT '',
  `kategori` varchar(128) DEFAULT '',
  `filename` varchar(255) DEFAULT '',
  `filetype` enum('image','video') NOT NULL DEFAULT 'image',
  `drive_url` text DEFAULT NULL,
  `file_id` varchar(255) DEFAULT '' COMMENT 'Tidak dipakai lagi (R2-only), tetap ada untuk migrasi',
  `keterangan` text DEFAULT NULL,
  `task_id` varchar(64) DEFAULT NULL,
  `storage_type` varchar(20) NOT NULL DEFAULT 'r2',
  `batch_id` varchar(64) DEFAULT '',
  `size_bytes` bigint(20) unsigned NOT NULL DEFAULT 0,
  `status` enum('published','pending','rejected','draft') NOT NULL DEFAULT 'published',
  `review_note` text DEFAULT NULL,
  `reviewed_by` varchar(64) DEFAULT '',
  `reviewed_at` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` varchar(64) DEFAULT '',
  `updated_at` datetime DEFAULT NULL,
  `poster_url` text DEFAULT NULL,
  `checksum` varchar(255) DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_unit` (`unit`),
  KEY `idx_task` (`task_id`),
  KEY `idx_batch` (`batch_id`),
  KEY `idx_status` (`status`),
  KEY `idx_deleted` (`deleted_at`),
  KEY `idx_timestamp` (`timestamp`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `media`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `media` WRITE;
/*!40000 ALTER TABLE `media` DISABLE KEYS */;
INSERT INTO `media` VALUES
('MED-1794469902688-434','2026-11-12 15:51:42','YPWI LUWU TIMUR','Akbar Irwansya','Candid_Lainnya','YPWILUWUTIMUR_Candid_1794469831065.mov','video','https://drive.google.com/file/d/1oCZxBDmy7JN9UYNPjRMsoIHcp0DXEH2E/view','1oCZxBDmy7JN9UYNPjRMsoIHcp0DXEH2E','Testing','','r2','',0,'published','','',NULL,'2026-12-07 03:45:44','admin','2026-12-07 03:45:44','',''),
('MED-1794475431611-167','2026-11-12 17:23:51','YPWI LUWU TIMUR','Akbar Irwansya','Candid_Lainnya','YPWILUWUTIMUR_Candid_1794475423250_1.jpeg','image','https://pub-6f9614c3dba24c9e99943d678a420428.r2.dev/ypwi_luwu_timur/2026/11/12/1794475425537-1f9tgfsx-YPWILUWUTIMUR_Candid_1794475423250_1.jpeg','ypwi_luwu_timur/2026/11/12/1794475425537-1f9tgfsx-YPWILUWUTIMUR_Candid_1794475423250_1.jpeg','testy','','r2','',0,'published','','',NULL,'2026-12-07 03:45:46','admin','2026-12-07 03:45:46','',''),
('MED-1794505965233-504','2026-11-13 01:52:45','YPWI LUWU TIMUR','Akbar Irwansya','Makan_Bersama','payment-52e475b6-dca3-44ca-a876-80ee0c3b07a0.png','image','https://drive.google.com/file/d/10h-c37a44wYsyfb5oJ4B4QYMR-XU1bUy/view','10h-c37a44wYsyfb5oJ4B4QYMR-XU1bUy','testy','RND-008','r2','BATCH-1794505956483-3922',101874,'published','','',NULL,NULL,'','2026-11-13 01:52:45','',''),
('MED-1794505983250-631','2026-11-13 01:53:03','YPWI LUWU TIMUR','Akbar Irwansya','Makan_Bersama','Logo_YPWI_LUTIM_tulisan_Hitam-removebg-preview.png','image','https://drive.google.com/file/d/1CB2HZGekZiu5Sal62esmyXTih33MUlZT/view','1CB2HZGekZiu5Sal62esmyXTih33MUlZT','testy','RND-008','r2','BATCH-1794505956483-3922',259414,'published','','',NULL,NULL,'','2026-11-13 01:53:03','',''),
('MED-1794505999849-506','2026-11-13 01:53:19','YPWI LUWU TIMUR','Akbar Irwansya','Makan_Bersama','Gemini_Generated_Image_syv3fisyv3fisyv3.jpeg','image','https://drive.google.com/file/d/1rEzJCGnRsqg-4zU6KOfuSUylMUB_qnAg/view','1rEzJCGnRsqg-4zU6KOfuSUylMUB_qnAg','testy','RND-008','r2','BATCH-1794505956483-3922',1368616,'published','','',NULL,NULL,'','2026-11-13 01:53:19','',''),
('MED-1794506031045-27','2026-11-13 01:53:51','YPWI LUWU TIMUR','Akbar Irwansya','Makan_Bersama','gemini_generated_video_96cd7989.mp4','video','https://drive.google.com/file/d/12aLY9OGJ4PrYCIHz5R5s-GDx15d7NLKi/view','12aLY9OGJ4PrYCIHz5R5s-GDx15d7NLKi','testy','RND-008','r2','BATCH-1794505956483-3922',5493827,'published','','',NULL,NULL,'','2026-11-13 01:53:51','https://pub-6f9614c3dba24c9e99943d678a420428.r2.dev/ypwi_luwu_timur/2026/11/12/1794506007406-a5oft0c4-poster-1794506001611-188.jpg',''),
('MED-1796687644-351','2026-12-08 07:54:04','SDIT Insan Rabbani Malili','Tim Media 1','Persiapan_Latihan','Desain Tanpa Judul.png','image','/uploads/media/sdit_insan_rabbani_malili/2026/12/07/05562d396dd499dc.png','sdit_insan_rabbani_malili/2026/12/07/05562d396dd499dc.png','','','local','BATCH-1796687640151-7965',2141363,'published','','',NULL,NULL,'','2026-12-07 23:54:04','','');
/*!40000 ALTER TABLE `media` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `filename` varchar(255) NOT NULL,
  `applied_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`filename`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES
('001_init.sql','2026-12-08 06:39:17'),
('002_pendaftaran_penilaian.sql','2026-12-08 06:43:04');
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `participant_lomba`
--

DROP TABLE IF EXISTS `participant_lomba`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `participant_lomba` (
  `participant_id` varchar(64) NOT NULL,
  `competition_id` varchar(64) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`participant_id`,`competition_id`),
  KEY `idx_competition` (`competition_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `participant_lomba`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `participant_lomba` WRITE;
/*!40000 ALTER TABLE `participant_lomba` DISABLE KEYS */;
INSERT INTO `participant_lomba` VALUES
('SIS-1794973602-9438','COMP-CCI','2026-11-18 11:46:42'),
('SIS-1794973602-9438','COMP-OPERASI','2026-11-18 11:46:42'),
('SIS-1794973602-9438','COMP-TESTIMONI','2026-11-18 11:46:42');
/*!40000 ALTER TABLE `participant_lomba` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `participants`
--

DROP TABLE IF EXISTS `participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `participants` (
  `id` varchar(64) NOT NULL,
  `registration_id` varchar(64) NOT NULL,
  `nama` varchar(128) NOT NULL,
  `kelas` varchar(32) NOT NULL,
  `ukuran_baju` varchar(16) NOT NULL DEFAULT '',
  `foto_url` varchar(500) DEFAULT NULL,
  `surat_izin_url` varchar(500) DEFAULT NULL,
  `kartu_keluarga_url` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_registration` (`registration_id`),
  KEY `idx_nama` (`nama`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `participants`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `participants` WRITE;
/*!40000 ALTER TABLE `participants` DISABLE KEYS */;
INSERT INTO `participants` VALUES
('SIS-1794973602-9438','REG-1794973572-747','test','tets','L','/uploads/p_SIS-1794973602-9438/6b40feb661354a42.png',NULL,NULL,'2026-11-18 11:46:42','2026-11-18 11:46:42');
/*!40000 ALTER TABLE `participants` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `registrations`
--

DROP TABLE IF EXISTS `registrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `registrations` (
  `id` varchar(64) NOT NULL,
  `sekolah` varchar(200) NOT NULL,
  `pendamping_nama` varchar(128) NOT NULL,
  `pendamping_telepon` varchar(32) NOT NULL,
  `user_id` int(10) unsigned DEFAULT NULL COMMENT 'FK ke users.id (role pendamping)',
  `status` enum('draft','submitted','verified','rejected') NOT NULL DEFAULT 'draft',
  `notes` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_sekolah` (`sekolah`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `registrations`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `registrations` WRITE;
/*!40000 ALTER TABLE `registrations` DISABLE KEYS */;
INSERT INTO `registrations` VALUES
('REG-1794973154-639','TEST SEKOLAH','Test Pendamping','+6281234567890',47,'draft',NULL,'2026-11-18 11:39:14',NULL),
('REG-1794973308-164','test','kjjsdf','+62823244781817',50,'draft',NULL,'2026-11-18 11:41:48',NULL),
('REG-1794973572-747','test1','Test','+62823244781811',51,'submitted',NULL,'2026-11-18 11:46:12','2026-11-18 11:46:42');
/*!40000 ALTER TABLE `registrations` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `reminder_log`
--

DROP TABLE IF EXISTS `reminder_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `reminder_log` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `task_id` varchar(64) NOT NULL,
  `unit` varchar(128) NOT NULL,
  `email` varchar(128) DEFAULT '',
  `sent_at` datetime DEFAULT current_timestamp(),
  `status` varchar(16) DEFAULT 'sent',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_task_unit` (`task_id`,`unit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reminder_log`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `reminder_log` WRITE;
/*!40000 ALTER TABLE `reminder_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `reminder_log` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `rundown`
--

DROP TABLE IF EXISTS `rundown`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `rundown` (
  `id` varchar(64) NOT NULL,
  `tanggal` date NOT NULL,
  `jam` time NOT NULL,
  `judul` varchar(255) NOT NULL,
  `kategori` varchar(128) DEFAULT '',
  `lokasi` varchar(255) DEFAULT '',
  `keterangan` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  `assigned_units` text DEFAULT NULL COMMENT 'Comma-separated unit names; kosong = semua unit',
  PRIMARY KEY (`id`),
  KEY `idx_tanggal` (`tanggal`),
  KEY `idx_kategori` (`kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rundown`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `rundown` WRITE;
/*!40000 ALTER TABLE `rundown` DISABLE KEYS */;
INSERT INTO `rundown` VALUES
('RUN-1796290120-377','2026-12-04','08:00:00','Semarak PERSAWI','Persiapan mengahadi PERSAWI','Unit masing masing','Silahkan mengabadikan kegiatan peserta untuk mempersiapkan diri mengikuti PERSAWI 2026','2026-12-03 09:28:40',NULL,'PESANTREN WAHDAH ISLAMIYAH MALILI, PPTQ SALMAN ALFARISI PUTRI, SDIT INSAN RABBANI, SDIT Insan Rabbani Malili, SDIT QURANI WAHDAH ISLAMIYAH 03 SOROWAKO, SDIT WAHDAH ISLAMIYAH 02 TOMONI, SDIT WAHDAH ISLAMIYAH 04 BURAU, SDIT WAHDAH ISLAMIYAH 05 KALAENA, SDIT WAHDAH ISLAMIYAH 07 WOTU, SMPIT WAHDAH ISLAMIYAH 01 MALILI');
/*!40000 ALTER TABLE `rundown` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `scores`
--

DROP TABLE IF EXISTS `scores`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `scores` (
  `id` varchar(64) NOT NULL,
  `competition_id` varchar(64) NOT NULL,
  `scope` enum('siswa','team','kontingen') NOT NULL DEFAULT 'siswa',
  `participant_id` varchar(64) DEFAULT NULL,
  `team_id` varchar(64) DEFAULT NULL,
  `registration_id` varchar(64) DEFAULT NULL,
  `juri_id` int(10) unsigned DEFAULT NULL COMMENT 'FK ke users.id (role juri)',
  `criteria_scores` text DEFAULT NULL COMMENT 'JSON: {"Kriteria A": 85, "Kriteria B": 90}',
  `total` decimal(6,2) NOT NULL DEFAULT 0.00,
  `is_published` tinyint(1) NOT NULL DEFAULT 0,
  `notes` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_competition` (`competition_id`),
  KEY `idx_scope` (`scope`),
  KEY `idx_participant` (`participant_id`),
  KEY `idx_team` (`team_id`),
  KEY `idx_registration` (`registration_id`),
  KEY `idx_juri` (`juri_id`),
  KEY `idx_published` (`is_published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `scores`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `scores` WRITE;
/*!40000 ALTER TABLE `scores` DISABLE KEYS */;
INSERT INTO `scores` VALUES
('SCR-1794973229-275','COMP-LKBB','kontingen',NULL,NULL,'REG-1794973154-639',49,'{\"Kerapian Baris\":25,\"Kekompakan\":28,\"Kreativitas Yel\":18,\"Timing\\/Waktu\":17}',88.00,1,'Test score','2026-11-18 11:40:29','2026-11-18 11:40:35');
/*!40000 ALTER TABLE `scores` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `session_id` varchar(64) NOT NULL,
  `user_id` int(10) unsigned DEFAULT NULL,
  `data` text DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL,
  PRIMARY KEY (`session_id`),
  KEY `idx_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `task_progress`
--

DROP TABLE IF EXISTS `task_progress`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `task_progress` (
  `task_id` varchar(64) NOT NULL,
  `unit` varchar(128) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'Belum',
  `completed_at` datetime DEFAULT NULL,
  `completed_by` varchar(64) DEFAULT '',
  `media_id` varchar(64) DEFAULT '',
  `keterangan` text DEFAULT NULL,
  PRIMARY KEY (`task_id`,`unit`),
  KEY `idx_unit` (`unit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `task_progress`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `task_progress` WRITE;
/*!40000 ALTER TABLE `task_progress` DISABLE KEYS */;
/*!40000 ALTER TABLE `task_progress` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `team_members`
--

DROP TABLE IF EXISTS `team_members`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `team_members` (
  `team_id` varchar(64) NOT NULL,
  `participant_id` varchar(64) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`team_id`,`participant_id`),
  KEY `idx_participant` (`participant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `team_members`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `team_members` WRITE;
/*!40000 ALTER TABLE `team_members` DISABLE KEYS */;
/*!40000 ALTER TABLE `team_members` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `teams`
--

DROP TABLE IF EXISTS `teams`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `teams` (
  `id` varchar(64) NOT NULL,
  `registration_id` varchar(64) NOT NULL,
  `competition_id` varchar(64) NOT NULL,
  `nama` varchar(128) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_registration` (`registration_id`),
  KEY `idx_competition` (`competition_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teams`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `teams` WRITE;
/*!40000 ALTER TABLE `teams` DISABLE KEYS */;
/*!40000 ALTER TABLE `teams` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `username` varchar(64) NOT NULL,
  `password` varchar(255) DEFAULT '' COMMENT 'Legacy plaintext, dikosongkan setelah PBKDF2 hash',
  `role` enum('admin','media','pendamping','juri') NOT NULL DEFAULT 'media',
  `unit` varchar(128) DEFAULT '',
  `nama` varchar(128) DEFAULT '',
  `telepon` varchar(32) DEFAULT '',
  `email` varchar(128) DEFAULT '',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `password_salt` varchar(64) DEFAULT '',
  `password_hash` varchar(128) DEFAULT '',
  `password_algo` varchar(32) DEFAULT '',
  `must_change_password` tinyint(1) NOT NULL DEFAULT 0,
  `failed_attempts` int(10) unsigned NOT NULL DEFAULT 0,
  `locked_until` datetime DEFAULT NULL,
  `last_login_at` datetime DEFAULT NULL,
  `token_version` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_username` (`username`),
  KEY `idx_role` (`role`),
  KEY `idx_unit` (`unit`)
) ENGINE=InnoDB AUTO_INCREMENT=54 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES
(1,'admin','','admin','Koordinator YPWI','Akbar Irwansya','','',1,'49da37a10e51a05c718a4c0544a0b4cd','6590c34f48ab4e6daa06f3cb384a37c3fbc50e047ce1b69e09bd5f0cbb0213c2','pbkdf2-sha256:5000',0,0,NULL,'2026-12-08 07:57:00',0,'2026-11-17 21:28:54'),
(2,'malili1','','media','SDIT Insan Rabbani Malili','Tim Media 1','','',1,'f28e490e46c38d8208b52a5fa9f1e73f','9b2b17cd69e70ae4b30d4493d0f22788b42c1238990629009a54bcbde86e9f19','pbkdf2-sha256:5000',1,0,NULL,'2026-12-08 07:42:53',3,'2026-11-17 21:28:54'),
(4,'DAHLIMA_1','persawi2026','media','SMPIT WAHDAH ISLAMIYAH 01 MALILI','Dahlima jufri','6285255405420','',1,'','','',1,0,NULL,NULL,0,'2026-11-17 22:00:53'),
(5,'IRMA_1','persawi2026','media','PESANTREN WAHDAH ISLAMIYAH MALILI','IRMA MUH. SENI','6285340515461','',1,'','','',1,0,NULL,NULL,0,'2026-11-17 22:00:53'),
(6,'AKBAR_1','','media','YPWI LUWU TIMUR','Akbar Irwansya','6282396859771','',1,'19933b58eb2396c93cf5593e56b3a2ca','775dda67c9dfa4f4a6f28f116b3061451ea5c03ed7afcc6e7d74e08057b1fb59','pbkdf2-sha256:5000',1,0,NULL,'2026-11-18 07:19:26',0,'2026-11-17 22:00:53'),
(7,'NUR_1','','media','SDIT WAHDAH ISLAMIYAH 04 BURAU','Nur Mutmainnah','62822385128','',1,'e304494ee1ea1e0a3b28fa031de86c95','09fbde0d1e6923fe6d672712dbf971b77278a3cf275c2ab7130a4051b459256c','pbkdf2-sha256:5000',1,0,NULL,'2026-12-07 18:06:22',1,'2026-11-17 22:00:53'),
(8,'HARMIYANTI_1','persawi2026','media','SDIT WAHDAH ISLAMIYAH 07 WOTU','Harmiyanti, S.P','628135445429','',1,'','','',1,0,NULL,NULL,0,'2026-11-17 22:00:53'),
(9,'INDAH_1','persawi2026','media','SDIT QURANI WAHDAH ISLAMIYAH 03 SOROWAKO','Indah Dara Ayu Gita Sari AR','6285394219124','',1,'','','',1,0,NULL,NULL,0,'2026-11-17 22:00:53'),
(10,'NURFADILLAH_1','persawi2026','media','SDIT WAHDAH ISLAMIYAH 02 TOMONI','Nurfadillah','6285143746601','',1,'','','',1,0,NULL,NULL,0,'2026-11-17 22:00:53'),
(11,'PUTRILIA_1','persawi2026','media','SDIT WAHDAH ISLAMIYAH 05 KALAENA','Putrilia Ismawati','6282345744032','sditwahdahislamiyahkalaena@gmail.com',1,'212871abb1c6499ea7d8351e4ecd75fa','0015782cc14506966ed6c8ce02c1be6bc39a2c29960901670e345cdacacf2489','pbkdf2-sha256:5000',1,0,NULL,'2026-11-13 07:16:26',0,'2026-11-13 07:13:20'),
(12,'AZ_1','persawi2026','media','PPTQ SALMAN ALFARISI PUTRI','Az zarqa Salsabila','6282346477256','azzarqasalsabila493@gmail.com',1,'f1a3cd391b3049c0ab7bc94ae754d1a1','c4db44b889e71654ed6b1ea3579c463b78affaf36d536aa927fb1ec6bc0d6026','pbkdf2-sha256:5000',0,0,NULL,'2026-11-14 17:19:32',1,'2026-11-13 21:23:22'),
(13,'HIDAYATUNNISA_1','persawi2026','media','SDIT INSAN RABBANI','Hidayatunnisa','6281242451581','sditinsanrabbani01@gmail.com',1,'01baa029cd38451bb4554c20388a22f7','0f6c8cae269bc042303eda169f5c138e36d096a4392c2aa6a1a83971d659f010','pbkdf2-sha256:5000',1,0,NULL,'2026-11-14 18:03:34',0,'2026-11-14 18:01:14'),
(47,'TEST_1','','pendamping','TEST SEKOLAH','Test Pendamping','+6281234567890','',1,'d7d84d7e1b91ab53729743df05d11754','9ee1bb42b057ad90311e19fd08ca8c00441e62b0a866a72bf68d4d958d12be99','pbkdf2-sha256:5000',1,0,NULL,'2026-11-18 11:40:55',0,'2026-11-18 11:39:14'),
(48,'juri1','','media','YPWI LUWU TIMUR','Juri Test','081234567890','',0,'fdb27efabb7c0d191cfdd6e1c1cc61d7','59ba53b9a2d690e15d50a2fafad6a14b3e503318734ffa6a5930ca3c1ea0d731','pbkdf2-sha256:5000',0,0,NULL,'2026-11-18 11:39:35',0,'2026-11-18 11:39:31'),
(49,'juri1b','','juri','YPWI LUWU TIMUR','Juri Test','081234567891','',1,'ddc99cbd3a878d8d12f8afa2d667ef58','c9de7e7aa99334ee519f74831327c0635d7d697a58ffdc80d4734053fab83084','pbkdf2-sha256:5000',0,1,NULL,'2026-11-18 11:40:29',0,'2026-11-18 11:40:12'),
(50,'KJJSDF_2','','pendamping','test','kjjsdf','+62823244781817','jkljkjsdf@hjfsdhfj.com',1,'5b097d6f695b519f2097d9104fecd516','5e482013089bc026f628fcaecd83101971c3f102fbae8cc61cc2c1a56a819385','pbkdf2-sha256:5000',1,0,NULL,'2026-11-18 11:45:34',0,'2026-11-18 11:41:48'),
(51,'TEST_3','','pendamping','test1','Test','+62823244781811','',1,'edab5a6d7783f87c090e171ce2ab5402','7b288b6ce74cc853603529b8357e585ff842bfa778bfe0c0bc140fa41d597d33','pbkdf2-sha256:5000',1,0,NULL,'2026-11-18 12:52:08',0,'2026-11-18 11:46:12');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `views`
--

DROP TABLE IF EXISTS `views`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `views` (
  `batch_id` varchar(64) NOT NULL,
  `visitor_id` varchar(64) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`batch_id`,`visitor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `views`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `views` WRITE;
/*!40000 ALTER TABLE `views` DISABLE KEYS */;
INSERT INTO `views` VALUES
('BATCH-1794505956483-3922','V-mwe4ar23-jaymzt6r','2026-11-13 06:27:08'),
('BATCH-1794505956483-3922','V-mwedbh37-5ign2ivp','2026-12-07 11:46:11'),
('BATCH-1794505956483-3922','V-mwedhzdz-v5lvrwo0','2026-11-13 10:44:31'),
('BATCH-1794505956483-3922','V-mwedi2ti-jh24m9l2','2026-11-13 10:46:06'),
('BATCH-1794505956483-3922','V-mwedih5u-dklyj27g','2026-11-13 10:44:45'),
('BATCH-1794505956483-3922','V-mwedn1rf-ulx823zb','2026-11-13 10:48:17'),
('BATCH-1794505956483-3922','V-mweejhkk-gf2m9kmd','2026-11-13 11:13:40'),
('BATCH-1794505956483-3922','V-mweffcwi-z8i5gjkd','2026-11-13 11:38:40'),
('BATCH-1794505956483-3922','V-mwfo2mln-4tw3r814','2026-11-14 08:28:00'),
('BATCH-1794505956483-3922','V-mx5ubjp4-5mt7kbc8','2026-12-07 11:48:53'),
('BATCH-1794505956483-3922','V-mx7j2e0c-k4jrms5n','2026-12-03 20:25:26'),
('single-MED-1794469902688-434','V-mwe4ar23-jaymzt6r','2026-11-13 06:27:39'),
('single-MED-1794469902688-434','V-mwedi2ti-jh24m9l2','2026-11-13 10:46:14'),
('single-MED-1794469902688-434','V-mwedih5u-dklyj27g','2026-11-13 10:44:50'),
('single-MED-1794469902688-434','V-mweejhkk-gf2m9kmd','2026-11-13 11:14:03'),
('single-MED-1794469902688-434','V-mweffcwi-z8i5gjkd','2026-11-13 11:38:44'),
('single-MED-1794469902688-434','V-mwfo2mln-4tw3r814','2026-11-14 08:28:09'),
('single-MED-1794469902688-434','V-mwimip72-8rvdxfy9','2026-11-16 10:08:02'),
('single-MED-1794475431611-167','V-mwe4ar23-jaymzt6r','2026-11-13 06:27:19'),
('single-MED-1794475431611-167','V-mwe7qlsh-ss0a5fg2','2026-11-13 08:03:36'),
('single-MED-1794475431611-167','V-mweffcwi-z8i5gjkd','2026-11-13 11:38:24');
/*!40000 ALTER TABLE `views` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

-- Dump completed on 2026-12-08  8:24:31
