// routes/flyer.js — Hosts the generated flyer image for Instagram API
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

const UPLOAD_DIR = './uploads';

export async function handleFlyerUpload(req, res) {
  try {
    await mkdir(UPLOAD_DIR, { recursive: true });

    // Get raw image bytes from multipart body
    // Using busboy or formidable would be ideal; here we use a simple raw approach
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', async () => {
      try {
        const buffer = Buffer.concat(chunks);
        // Extract image from multipart (find JPEG start)
        const jpegStart = buffer.indexOf(Buffer.from([0xFF, 0xD8, 0xFF]));
        const jpegEnd   = buffer.lastIndexOf(Buffer.from([0xFF, 0xD9]));
        
        let imageBuffer;
        if (jpegStart !== -1 && jpegEnd !== -1) {
          imageBuffer = buffer.slice(jpegStart, jpegEnd + 2);
        } else {
          imageBuffer = buffer; // fallback
        }

        const filename = `menu-${randomUUID()}.jpg`;
        const filepath = path.join(UPLOAD_DIR, filename);
        await writeFile(filepath, imageBuffer);

        const host = req.headers['x-forwarded-host'] || req.headers.host;
        const protocol = req.headers['x-forwarded-proto'] || 'https';
        const imageUrl = `${protocol}://${host}/uploads/${filename}`;

        console.log(`📸 Flyer subido: ${imageUrl}`);
        res.json({ imageUrl });
      } catch (err) {
        console.error('Error procesando imagen:', err);
        res.status(500).json({ error: err.message });
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
