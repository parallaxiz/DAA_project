import app from './app.js';
import env from './config/env.js';

const PORT = parseInt(env.PORT, 10) || 3001;

app.listen(PORT, () => {
  console.log(`==============================================================================`);
  console.log(`🚀 CampusConnect Express Server listening on http://localhost:${PORT}`);
  console.log(`Environment: ${env.NODE_ENV}`);
  console.log(`Supabase URL: ${env.SUPABASE_URL}`);
  console.log(`==============================================================================`);
});

