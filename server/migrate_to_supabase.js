const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const supabase = require('./db.js');

const dbPath = path.resolve(__dirname, 'choferes.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('Starting migration from SQLite to Supabase...');

db.all("SELECT * FROM choferes", async (err, rows) => {
    if (err) {
        console.error('Error reading from SQLite:', err.message);
        return;
    }

    if (rows.length === 0) {
        console.log('No data found in SQLite to migrate.');
        return;
    }

    console.log(`Found ${rows.length} rows. Uploading to Supabase...`);

    const { error } = await supabase
        .from('choferes')
        .upsert(rows);

    if (error) {
        console.error('Error uploading to Supabase:', error.message);
    } else {
        console.log('Migration completed successfully!');
    }

    db.close();
});
