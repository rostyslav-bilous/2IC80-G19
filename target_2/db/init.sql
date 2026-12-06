-- Runs once, when MySQL initialises an empty data volume.
USE labdb;

CREATE TABLE IF NOT EXISTS notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  text VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO notes (text) VALUES ('Welcome to the lab! This note was added by db/init.sql');