// Lista de espera de Mía 2027 (página /registromia).
// Guarda a la persona como contacto en Resend, le envía el correo de bienvenida
// y le avisa a Gaby de cada registro (copia de respaldo de la lista).
// Variables en Vercel:
//   RESEND_API_KEY      la misma llave que ya usa la web (necesita acceso completo para guardar contactos)
//   RESEND_AUDIENCE_ID  opcional: el id de la audiencia "Lista Mía" en Resend
//   AVISO_REGISTROS     "0" para dejar de recibir un correo por cada registro
const CORREO_GABY = 'creandocongaaby@gmail.com';
const REMITENTE = 'Gaby de Creando con Gaaby <hola@creandocongaaby.com>';

function escapar(t) {
  return String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function leerJSON(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((resolve) => {
    let t = '';
    req.on('data', (c) => { t += c; if (t.length > 5000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(t || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

async function resend(ruta, cuerpo) {
  const r = await fetch(`https://api.resend.com${ruta}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  return { ok: r.ok, status: r.status, texto };
}

function correoBienvenida(nombre) {
  const saludo = nombre ? `Hola, ${escapar(nombre.split(' ')[0])}` : 'Hola';
  return `<!doctype html><html><body style="margin:0;background:#FFF1F6;font-family:Arial,Helvetica,sans-serif;color:#75052F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF1F6;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:20px;overflow:hidden">
<tr><td style="background:#75052F;padding:22px;text-align:center"><img src="https://creandocongaaby.com/img/logo.png" alt="Creando con Gaaby" width="180" style="display:inline-block"></td></tr>
<tr><td style="padding:32px 32px 8px;font-size:16px;line-height:1.6">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:30px;margin:0 0 16px">${saludo}, ya estás en la lista de Mía</h1>
<p>Gracias por anotarte. Mía es tu agenda 2027 en la web: la usas en la computadora, la tablet y el teléfono, y la personalizas a tu manera.</p>
<p style="background:#FFF1F6;border-radius:12px;padding:16px 18px;margin:22px 0"><b>Mía sale a la venta el 3 de enero.</b><br>Vas a poder probarla 30 días gratis. Y por estar en la lista, ese día recibes beneficios y un precio muy especial solo para ti.</p>
<p>Mientras tanto, te propongo algo: piensa en una sola cosa que quieres que sea distinta en tu 2027. Guárdala, porque la vas a escribir en tu primera página de Mía.</p>
<p>Para no perderte mis correos, mueve este a tu bandeja principal o agrega hola@creandocongaaby.com a tus contactos.</p>
<p style="margin-top:24px">Nos vemos pronto,<br><b>Gaby</b></p>
</td></tr>
<tr><td style="padding:16px 32px 28px;font-size:12px;color:#75052F;opacity:.75">Recibes este correo porque te registraste en la lista de espera de Mía en creandocongaaby.com. Si ya no quieres recibir correos, responde este mensaje con la palabra SALIR.</td></tr>
</table></td></tr></table></body></html>`;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'Método no permitido' }); return; }
  if (!process.env.RESEND_API_KEY) { res.status(503).json({ error: 'El registro no está disponible en este momento.' }); return; }

  const d = await leerJSON(req);
  // Campo trampa: los bots lo llenan, las personas no lo ven.
  if (d.web) { res.status(200).json({ ok: true }); return; }

  const nombre = String(d.nombre || '').trim().slice(0, 60);
  const correo = String(d.correo || '').trim().toLowerCase().slice(0, 120);
  if (!nombre) { res.status(400).json({ error: 'Escribe tu nombre.' }); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) { res.status(400).json({ error: 'Revisa tu correo, parece que le falta algo.' }); return; }

  // 1. Guardar el contacto en Resend (si ya existía, se sigue igual).
  const audiencia = process.env.RESEND_AUDIENCE_ID;
  const ruta = audiencia ? `/audiences/${audiencia}/contacts` : '/contacts';
  const contacto = await resend(ruta, { email: correo, first_name: nombre, unsubscribed: false });
  if (!contacto.ok && contacto.status !== 409) console.error('Contacto Resend', contacto.status, contacto.texto);

  // 2. Correo de bienvenida.
  const bienvenida = await resend('/emails', {
    from: REMITENTE,
    to: [correo],
    subject: 'Ya estás en la lista de Mía',
    html: correoBienvenida(nombre),
    reply_to: CORREO_GABY,
  });
  if (!bienvenida.ok) {
    console.error('Bienvenida Resend', bienvenida.status, bienvenida.texto);
    res.status(502).json({ error: 'No pudimos enviarte el correo. Revisa que esté bien escrito e inténtalo de nuevo.' });
    return;
  }

  // 3. Aviso a Gaby: respaldo de la lista aunque falle el guardado del contacto.
  if (process.env.AVISO_REGISTROS !== '0') {
    const aviso = await resend('/emails', {
      from: REMITENTE,
      to: [CORREO_GABY],
      subject: `Nuevo registro en la lista de Mía: ${nombre}`,
      html: `<p>Nombre: <b>${escapar(nombre)}</b><br>Correo: <b>${escapar(correo)}</b><br>Guardado en Resend: ${contacto.ok || contacto.status === 409 ? 'sí' : 'no (' + contacto.status + ')'}</p>`,
    });
    if (!aviso.ok) console.error('Aviso Resend', aviso.status, aviso.texto);
  }

  res.status(200).json({ ok: true });
};
