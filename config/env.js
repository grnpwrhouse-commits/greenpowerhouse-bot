export const ENV = {
  WHATSAPP_TOKEN:  process.env.WHATSAPP_TOKEN,
  PHONE_NUMBER_ID: process.env.PHONE_NUMBER_ID,
  VERIFY_TOKEN:    process.env.VERIFY_TOKEN,
  CLAUDE_API_KEY:  process.env.CLAUDE_API_KEY,
};
const missing = Object.entries(ENV).filter(([,v])=>!v).map(([k])=>k);
if (missing.length) { console.error('❌ Variables faltantes:', missing.join(', ')); process.exit(1); }
