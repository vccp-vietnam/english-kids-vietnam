-- Kho số liệu của VietKids English (Cloudflare D1, tên kho: vietkids-english-insights).
-- events, feedback: khóa chính giúp app gửi lại cùng số liệu thì không bị tính hai lần.
-- Đếm máy không mã máy: mỗi dòng là một số đếm trong ngày.
CREATE TABLE IF NOT EXISTS counts (
  day TEXT, beta INTEGER, isnew INTEGER, os TEXT, lang TEXT, v TEXT, n INTEGER,
  PRIMARY KEY (day, beta, isnew, os, lang, v)
);
CREATE TABLE IF NOT EXISTS events (
  inst TEXT, ts TEXT, t TEXT, c TEXT, beta INTEGER, prov TEXT, v TEXT, os TEXT,
  data TEXT, at TEXT,
  PRIMARY KEY (inst, ts, t, c, data)
);
CREATE TABLE IF NOT EXISTS feedback (
  inst TEXT, ts TEXT, beta INTEGER, rating INTEGER, text TEXT, contact TEXT, kids TEXT,
  prov TEXT, v TEXT, os TEXT, at TEXT,
  PRIMARY KEY (inst, ts)
);
