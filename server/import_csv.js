const fs = require('fs');
const csv = require('csv-parser');
const supabase = require('./db.js');
const path = require('path');

const csvFilePath = path.resolve(__dirname, '../CHOFERES_ZOFRAVILLA.csv');

function parseDateArg(dateStr) {
  if (!dateStr || dateStr.trim() === '') return '';
  const parts = dateStr.split('/');
  if (parts.length === 3) {
      // Assume DD/MM/YYYY and convert to YYYY-MM-DD
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2];
      return `${year}-${month}-${day}`;
  }
  return dateStr;
}

async function importCSV() {
  const results = [];

  fs.createReadStream(csvFilePath)
    .pipe(csv())
    .on('data', (data) => {
      results.push({
        DNI: data.DNI,
        NOMBRE: data.NOMBRE || '',
        PAT_TRACTOR: data.PAT_TRACTOR || '',
        PAT_SEMI: data.PAT_SEMI || '',
        TECNICA_CAMION: parseDateArg(data.TECNICA_CAMION),
        TECNICA_BATEA: parseDateArg(data.TECNICA_BATEA),
        SEG_TRACTOR: parseDateArg(data.SEG_TRACTOR),
        SEG_BATEA: parseDateArg(data.SEG_BATEA),
        SEG_VIDA: parseDateArg(data.SEG_VIDA),
        ART: parseDateArg(data.ART),
        FORM_931: parseDateArg(data.FORM_931),
        LIC_COND: parseDateArg(data.LIC_COND),
        TELEFONO: data.TELEFONO || '',
        CN_REP: data.CN_REP || ''
      });
    })
    .on('end', async () => {
      console.log(`CSV parsed. Total rows: ${results.length}. Importing to Supabase...`);
      
      const CHUNK_SIZE = 50; // Smaller chunks for reliability
      for (let i = 0; i < results.length; i += CHUNK_SIZE) {
        const chunk = results.slice(i, i + CHUNK_SIZE);
        const { error } = await supabase
          .from('choferes')
          .upsert(chunk);

        if (error) {
          console.error(`Error importing chunk ${i / CHUNK_SIZE + 1}:`, error.message);
        } else {
          console.log(`Imported chunk ${i / CHUNK_SIZE + 1} of ${Math.ceil(results.length / CHUNK_SIZE)}`);
        }
      }
      
      console.log('CSV Import Finished.');
    });
}

importCSV();
