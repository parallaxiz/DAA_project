import fs from 'fs';
import path from 'path';
import { getSupabaseAdmin } from '../server/src/services/supabase.js';

async function exportDatabaseBackup() {
  console.log('==============================================================================');
  console.log('CampusConnect Database JSON Export Backup Utility');
  console.log('==============================================================================\n');

  const supabase = getSupabaseAdmin();
  const backupDir = path.resolve('backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `backup_${timestamp}.json`);

  const tables = ['profiles', 'vehicles', 'schedules', 'pools', 'pool_members', 'transactions'];
  const backupData: Record<string, any[]> = {};

  for (const table of tables) {
    console.log(`Exporting table [${table}]...`);
    try {
      const { data, error } = await supabase.from(table).select('*').limit(500);
      if (error) {
        console.warn(`Warning reading table ${table}:`, error.message);
        backupData[table] = [];
      } else {
        backupData[table] = data || [];
        console.log(`  -> Retrieved ${backupData[table].length} records`);
      }
    } catch (err: any) {
      console.warn(`Error reading ${table}:`, err.message);
      backupData[table] = [];
    }
  }

  fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2), 'utf-8');
  console.log(`\n✅ Backup successfully exported to: ${backupFile}`);
}

exportDatabaseBackup().catch((err) => {
  console.error('Backup failed:', err);
  process.exit(1);
});

