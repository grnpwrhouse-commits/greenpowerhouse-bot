// routes/instagram.js — Instagram Graph API publisher
// Add to server.js: import { handleInstagramPublish } from './routes/instagram.js';
//                   app.post('/instagram/publish', handleInstagramPublish);

import fs from 'fs';
import path from 'path';
import { ENV } from '../config/env.js';

// Ensure public dir exists for temporary image hosting
const PUBLIC_DIR = './public';
if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });

export async function handleInstagramPublish(req, res) {
  const { imageBase64, caption, igUserId, igToken } = req.body;

  if (!imageBase64 || !caption || !igUserId || !igToken) {
    return res.json({ success: false, error: 'Faltan campos requeridos (imageBase64, caption, igUserId, igToken)' });
  }

  try {
    // ── Step 1: Save image to /public so it's publicly accessible
    const filename = `menu-${Date.now()}.jpg`;
    const filepath = path.join(PUBLIC_DIR, filename);
    const imageBuffer = Buffer.from(imageBase64, 'base64');
    fs.writeFileSync(filepath, imageBuffer);

    // Public URL of the image (your deployed server must serve /public)
    const serverUrl = ENV.SERVER_PUBLIC_URL || `http://localhost:${ENV.PORT || 3000}`;
    const imageUrl = `${serverUrl}/public/${filename}`;

    console.log(`📸 Flyer guardado: ${imageUrl}`);

    // ── Step 2: Create media container on Instagram
    const containerRes = await fetch(
      `https://graph.facebook.com/v19.0/${igUserId}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: imageUrl,
          caption: caption,
          access_token: igToken,
        }),
      }
    );

    const containerData = await containerRes.json();
    if (!containerData.id) {
      console.error('❌ Error creando container IG:', containerData);
      throw new Error(containerData.error?.message || 'Error creando media container en Instagram');
    }

    const creationId = containerData.id;
    console.log(`✅ IG Media Container creado: ${creationId}`);

    // ── Step 3: Wait for container to be ready (Instagram processes the image)
    await waitForContainer(creationId, igToken);

    // ── Step 4: Publish the container
    const publishRes = await fetch(
      `https://graph.facebook.com/v19.0/${igUserId}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: creationId,
          access_token: igToken,
        }),
      }
    );

    const publishData = await publishRes.json();
    if (!publishData.id) {
      console.error('❌ Error publicando en IG:', publishData);
      throw new Error(publishData.error?.message || 'Error al publicar en Instagram');
    }

    console.log(`🎉 Publicado en Instagram! Post ID: ${publishData.id}`);

    // ── Step 5: Clean up temp image after 10 minutes
    setTimeout(() => {
      try { fs.unlinkSync(filepath); } catch {}
    }, 10 * 60 * 1000);

    res.json({ success: true, postId: publishData.id });

  } catch (err) {
    console.error('❌ Instagram publish error:', err.message);
    res.json({ success: false, error: err.message });
  }
}

// Poll until container status is FINISHED (Instagram needs time to process)
async function waitForContainer(creationId, token, maxWait = 30000) {
  const start = Date.now();
  while (Date.now() - start < maxWait) {
    const res = await fetch(
      `https://graph.facebook.com/v19.0/${creationId}?fields=status_code&access_token=${token}`
    );
    const data = await res.json();
    if (data.status_code === 'FINISHED') return true;
    if (data.status_code === 'ERROR') throw new Error('Instagram rechazó la imagen');
    await new Promise(r => setTimeout(r, 2000)); // wait 2s between polls
  }
  throw new Error('Timeout esperando que Instagram procese la imagen');
}
