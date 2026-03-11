// routes/webhook.js
import { ENV } from '../config/env.js';
import { askClaude } from '../services/claude.js';
import { sendWhatsAppMessage, markAsRead } from '../services/whatsapp.js';
import { sessionManager } from '../services/session.js';

export function handleWebhookVerification(req, res) {
  const { 'hub.mode': mode, 'hub.verify_token': token, 'hub.challenge': challenge } = req.query;
  if (mode === 'subscribe' && token === ENV.VERIFY_TOKEN) {
    console.log('✅ Webhook verificado por Meta');
    return res.status(200).send(challenge);
  }
  res.sendStatus(403);
}

export async function handleIncomingMessage(req, res) {
  res.sendStatus(200); // Respond immediately to Meta

  try {
    const body = req.body;
    if (body.object !== 'whatsapp_business_account') return;

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;

        for (const message of value.messages ?? []) {
          const from    = message.from;
          const contact = value.contacts?.[0]?.profile?.name ?? 'Cliente';

          // Non-text messages
          if (message.type !== 'text') {
            await handleMedia(message, from);
            continue;
          }

          const text = message.text.body;
          console.log(`📨 [${from}] ${contact}: ${text}`);
          await markAsRead(message.id);

          const session = sessionManager.get(from);
          const reply = await askClaude(text, session.history, contact);

          session.history.push(
            { role: 'user',      content: text },
            { role: 'assistant', content: reply.raw }
          );
          // Keep history max 20 turns to avoid token overflow
          if (session.history.length > 40) session.history = session.history.slice(-40);
          sessionManager.set(from, session);

          await sendWhatsAppMessage(from, reply.clean);

          if (reply.order) {
            console.log(`🧾 [${from}] Pedido:`, JSON.stringify(reply.order));
            // ← Hook: save to DB / POS / Slack notification here
          }
        }
      }
    }
  } catch (err) {
    console.error('❌ Error en webhook:', err.message);
  }
}

async function handleMedia(message, from) {
  const msgs = {
    image:    '📸 ¡Recibí tu imagen! Para ordenar, escríbenos tu pedido 🌿\n/ Got your image! Please text your order.',
    audio:    '🎤 ¡Recibí tu nota de voz! Escríbenos tu pedido para procesarlo 💚\n/ Got your voice note! Please text your order.',
    location: '📍 ¡Gracias por tu ubicación! La usaremos para el delivery 🛵\n/ Thanks! We\'ll use this for delivery.',
    sticker:  '😄 ¡Hola! ¿Qué te gustaría de Green Powerhouse hoy? 🌿\n/ Hi! What would you like from Green Powerhouse today?',
  };
  await sendWhatsAppMessage(from, msgs[message.type] ?? '¡Hola! ¿En qué te puedo ayudar? / How can I help? 💚');
}
