// Optional Cloudinary storage for uploads.
//
// Vercel's filesystem is read-only, so saving photos to backend/uploads only works on your own
// machine. Set CLOUDINARY_URL (cloudinary://key:secret@cloud, free tier is enough) and uploads
// go there instead. Without it nothing changes.
import crypto from 'crypto';

export function cloudinaryConfig(url = process.env.CLOUDINARY_URL) {
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@([\w-]+)/.exec(url || '');
  return m ? { key: m[1], secret: m[2], cloud: m[3] } : null;
}

export function sign(params, secret) {
  const base = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  return crypto.createHash('sha1').update(base + secret).digest('hex');
}

/** A multer storage engine. `file.path` ends up as the image's https URL. */
export class CloudinaryStorage {
  constructor(folder) {
    this.folder = `bizzbridge/${folder}`;
  }

  async _handleFile(req, file, cb) {
    try {
      const { key, secret, cloud } = cloudinaryConfig();
      const chunks = [];
      let tooBig = false;
      file.stream.on('limit', () => { tooBig = true; });
      for await (const chunk of file.stream) chunks.push(chunk);
      if (tooBig) return cb(null, { path: '', filename: '', size: 0 }); // multer reports LIMIT_FILE_SIZE itself

      const params = { folder: this.folder, timestamp: Math.floor(Date.now() / 1000) };
      const body = new FormData();
      Object.entries(params).forEach(([k, v]) => body.append(k, String(v)));
      body.append('api_key', key);
      body.append('signature', sign(params, secret));
      body.append('file', new Blob(chunks, { type: file.mimetype }), 'upload');

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(20000),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `Cloudinary answered ${res.status}`);
      cb(null, { path: data.secure_url, filename: data.secure_url, size: data.bytes });
    } catch (err) {
      console.error('[UPLOAD]', err.message);
      cb(Object.assign(new Error("The photo couldn't be uploaded. Please try again."), { status: 400 }));
    }
  }

  _removeFile(req, file, cb) {
    cb(null);
  }
}
