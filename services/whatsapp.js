// services/whatsapp.js
import { ENV } from '../config/env.js';

const BASE = `https://graph.facebook.com/v19.0/${ENV.PHONE_NUMBER_ID ?? 'PHONE_NUMBER_ID'}`;
const headers = () => ({ 'Authorization': `Bearer ${ENV.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' });

export async function sendWhatsAppMessage(to, text) {
  const res = await fetch(`${BASE}/messages`, {
    method: 'POST', headers: headers(),
    body: JSON.stringify({ messaging_product:'whatsapp', to, type:'text', text:{body:text, preview_url:false} })
  });
  if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message); }
  console.log(`✅ [${to}]: ${text.slice(0,60)}…`);
  return res.json();
}

export async function markAsRead(messageId) {
  await fetch(`${BASE}/messages`, {
    method:'POST', headers: headers(),
    body: JSON.stringify({ messaging_product:'whatsapp', status:'read', message_id:messageId })
  }).catch(e => console.warn('markAsRead failed:', e.message));
}
