
const fs = require('node:fs');
const path = require('node:path');
const db = require('./connection');

// Initialise the database using the SQL schema.
function initialiseDatabase() {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    db.exec('BEGIN TRANSACTION');

    try {
        db.exec(schema);
        db.exec('COMMIT');

        console.log('MediQueue SA database initialised successfully.');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
}

module.exports = initialiseDatabase;
