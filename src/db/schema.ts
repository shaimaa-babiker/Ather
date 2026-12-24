export const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS db_meta (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS surahs (
  number INTEGER PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  ayat_count INTEGER NOT NULL,
  revelation_type TEXT NOT NULL,
  juz INTEGER NOT NULL,
  hizb INTEGER NOT NULL,
  page INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ayahs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  surah_number INTEGER NOT NULL,
  ayah_number INTEGER NOT NULL,
  text TEXT NOT NULL,
  text_clean TEXT NOT NULL,
  page INTEGER,
  juz INTEGER,
  hizb INTEGER,
  FOREIGN KEY (surah_number) REFERENCES surahs (number)
);

CREATE INDEX IF NOT EXISTS idx_ayahs_surah ON ayahs (surah_number);
CREATE INDEX IF NOT EXISTS idx_ayahs_page ON ayahs (page);
CREATE INDEX IF NOT EXISTS idx_ayahs_clean ON ayahs (text_clean);

CREATE TABLE IF NOT EXISTS adhkar_categories (
  rowid INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  icon TEXT,
  time_hint TEXT,
  count INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_adhkar_cat_id ON adhkar_categories (id);

CREATE TABLE IF NOT EXISTS adhkar_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id TEXT NOT NULL,
  item_index INTEGER NOT NULL,
  text TEXT NOT NULL,
  count INTEGER DEFAULT 1,
  reward TEXT
);

CREATE INDEX IF NOT EXISTS idx_adhkar_cat ON adhkar_items (category_id);

CREATE TABLE IF NOT EXISTS duas (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  plain TEXT,
  sub TEXT,
  count INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS names (
  id INTEGER PRIMARY KEY,
  name_ar TEXT NOT NULL,
  transliteration TEXT NOT NULL,
  meaning TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(kind, item_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_kind ON favorites (kind);

CREATE TABLE IF NOT EXISTS reading_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  surah_number INTEGER NOT NULL,
  page INTEGER NOT NULL,
  ayah_number INTEGER DEFAULT 1,
  riwayah TEXT NOT NULL DEFAULT 'hafs',
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_logs (
  date TEXT PRIMARY KEY,
  keys_json TEXT,
  dhikr_count INTEGER DEFAULT 0,
  wards_count INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS duaa (
  id                 INTEGER PRIMARY KEY,
  text               TEXT NOT NULL,
  plain              TEXT,
  type               TEXT NOT NULL CHECK(type IN ('quran','prophetic','general')),
  tags               TEXT,
  occurrences        INTEGER DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_duaa_type ON duaa(type);
CREATE INDEX IF NOT EXISTS idx_duaa_plain ON duaa(plain);
CREATE INDEX IF NOT EXISTS idx_duaa_occ  ON duaa(occurrences DESC);

CREATE TABLE IF NOT EXISTS tafsir_cache (
  surah_number INTEGER NOT NULL,
  ayah_number INTEGER NOT NULL,
  edition TEXT NOT NULL,
  text TEXT NOT NULL,
  cached_at INTEGER NOT NULL,
  PRIMARY KEY (surah_number, ayah_number, edition)
);

CREATE VIEW IF NOT EXISTS v_duas_all AS
SELECT 'old' AS src, id, text, COALESCE(plain, text) AS plain FROM duas
UNION ALL
SELECT 'new' AS src, CAST(id AS TEXT) AS id, text, plain FROM duaa;
`;

export const DUAA_FTS_SQL = `
CREATE VIRTUAL TABLE IF NOT EXISTS duaa_fts USING fts5(
  plain,
  content='duaa',
  content_rowid='id',
  tokenize="unicode61 remove_diacritics 2"
);
INSERT INTO duaa_fts(duaa_fts) VALUES('rebuild');

CREATE TRIGGER IF NOT EXISTS duaa_ai AFTER INSERT ON duaa BEGIN
  INSERT INTO duaa_fts(rowid, plain) VALUES (new.id, new.plain);
END;
CREATE TRIGGER IF NOT EXISTS duaa_ad AFTER DELETE ON duaa BEGIN
  INSERT INTO duaa_fts(duaa_fts, rowid, plain) VALUES('delete', old.id, old.plain);
END;
CREATE TRIGGER IF NOT EXISTS duaa_au AFTER UPDATE OF text ON duaa BEGIN
  INSERT INTO duaa_fts(duaa_fts, rowid, plain) VALUES('delete', old.id, old.plain);
  INSERT INTO duaa_fts(rowid, plain) VALUES (new.id, new.plain);
END;
`;
