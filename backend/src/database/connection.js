const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');

const dataDirectory = path.join(__dirname, '../../data');

fs.mkdirSync(dataDirectory, { recursive: true });

const databasePath = process.env.NODE_ENV === 'test'
    ? ':memory:'
    : path.join(dataDirectory, 'mediqueue.db');
const db = new DatabaseSync(databasePath);

db.exec('PRAGMA foreign_keys = ON;');

module.exports = db;
