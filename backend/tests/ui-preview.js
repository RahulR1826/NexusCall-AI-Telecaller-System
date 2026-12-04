// Isolated browser QA: temporary database and no external provider credentials.
import {mkdtempSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
process.env.DATABASE_PATH=path.join(mkdtempSync(path.join(process.env.NEXUSCALL_TEST_TMPDIR||os.tmpdir(),'voiceiq-ui-')),'preview.db');
process.env.LLM_API_KEY='';process.env.ELEVEN_API_KEY='';process.env.TWILIO_ACCOUNT_SID='';process.env.TWILIO_AUTH_TOKEN='';process.env.TWILIO_PHONE_NUMBER='';process.env.FIREBASE_ENABLED='false';
process.env.FRONTEND_URL='http://localhost:3002';
const {bootstrap}=await import('../src/app.js');const app=await bootstrap();app.listen(5055,()=>console.log('Isolated UI preview API: http://localhost:5055'));
