// Recibe las notificaciones de pago de Bold y envía el correo de confirmación.
// Variables en Vercel:
//   BOLD_SECRET_KEY   llave secreta del botón de pagos (verifica la firma de Bold)
//   RESEND_API_KEY    llave de Resend para enviar correos
//   BOLD_MODO_PRUEBAS "1" solo mientras pruebas (Bold firma las pruebas con llave vacía)
const crypto = require('crypto');

const CORREO_GABY = 'creandocongaaby@gmail.com';
const REMITENTE = 'Gaby de Creando con Gaaby <hola@creandocongaaby.com>';
const WHATSAPP = 'https://wa.me/573208944328';

// Completa aquí los enlaces de acceso de cada producto.
// Lo que reciben todas las versiones de Mía, además de su PDF.
const MIA_EXTRA = `<p style="margin:0 0 10px;font-weight:bold">Cómo llevarla a GoodNotes en 3 pasos</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 18px">
<tr><td style="vertical-align:top;width:34px;padding:0 0 12px"><span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:50%;background:#75052F;color:#FECEE0;font-weight:bold">1</span></td><td style="padding:2px 0 12px">Abre este correo en tu iPad y toca <b>Descargar mi agenda</b>. Puede tardar un poquito, tiene muchas páginas.</td></tr>
<tr><td style="vertical-align:top;width:34px;padding:0 0 12px"><span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:50%;background:#75052F;color:#FECEE0;font-weight:bold">2</span></td><td style="padding:2px 0 12px">Cuando se abra, toca el botón de compartir (el cuadrito con la flecha hacia arriba) y elige <b>GoodNotes</b>.</td></tr>
<tr><td style="vertical-align:top;width:34px;padding:0"><span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:50%;background:#75052F;color:#FECEE0;font-weight:bold">3</span></td><td style="padding:2px 0 0">Elige <b>Importar como nuevo documento</b> y listo, ya puedes escribir. Para usar las pestañas y los enlaces, tócalos en modo lectura.</td></tr>
</table>
<p style="margin:0 0 10px">También te dejo:</p>
<p style="margin:0 0 8px"><a href="https://creandocongaaby.com/descargas/043f5299af5f1397cd4019c3/Stickers-Mia-2027.zip" style="color:#75052F;font-weight:600">Descargar mis 75 stickers</a></p>
<p style="margin:0 0 18px"><a href="https://creandocongaaby.com/agendamiapdf/guia-goodnotes/" style="color:#75052F;font-weight:600">Ver la guía completa (stickers y enlaces)</a></p>
<p style="background:#FFF1F6;border-radius:10px;padding:12px 16px;font-size:14px">Guarda este correo: los enlaces te sirven para volver a descargarla cuando la necesites.</p>`;

const PRODUCTOS = {
  miadoshoras: {
    nombre: 'Agenda Mía 2027 · Dos días por hoja, con horario',
    asunto: 'Tu agenda Mía 2027 ya es tuya',
    enlace: 'https://creandocongaaby.com/descargas/043f5299af5f1397cd4019c3/Mia-2027-dos-dias-con-horario.pdf',
    boton: 'Descargar mi agenda',
    texto: 'Qué alegría que Mía te acompañe este 2027. Aquí tienes tu agenda lista para descargar.',
    extra: MIA_EXTRA,
  },
  miados: {
    nombre: 'Agenda Mía 2027 · Dos días por hoja, sin horario',
    asunto: 'Tu agenda Mía 2027 ya es tuya',
    enlace: 'https://creandocongaaby.com/descargas/043f5299af5f1397cd4019c3/Mia-2027-dos-dias-sin-horario.pdf',
    boton: 'Descargar mi agenda',
    texto: 'Qué alegría que Mía te acompañe este 2027. Aquí tienes tu agenda lista para descargar.',
    extra: MIA_EXTRA,
  },
  miaunohoras: {
    nombre: 'Agenda Mía 2027 · Un día por hoja, con horario',
    asunto: 'Tu agenda Mía 2027 ya es tuya',
    enlace: 'https://creandocongaaby.com/descargas/043f5299af5f1397cd4019c3/Mia-2027-un-dia-con-horario.pdf',
    boton: 'Descargar mi agenda',
    texto: 'Qué alegría que Mía te acompañe este 2027. Aquí tienes tu agenda lista para descargar.',
    extra: MIA_EXTRA,
  },
  miauno: {
    nombre: 'Agenda Mía 2027 · Un día por hoja, sin horario',
    asunto: 'Tu agenda Mía 2027 ya es tuya',
    enlace: 'https://creandocongaaby.com/descargas/043f5299af5f1397cd4019c3/Mia-2027-un-dia-sin-horario.pdf',
    boton: 'Descargar mi agenda',
    texto: 'Qué alegría que Mía te acompañe este 2027. Aquí tienes tu agenda lista para descargar.',
    extra: MIA_EXTRA,
  },
  // Compra de prueba de 1 USD. Borrar después de probar.
  miaprueba: {
    nombre: 'Agenda Mía 2027 · Compra de prueba (un día por hoja, sin horario)',
    asunto: 'Tu agenda Mía 2027 ya es tuya',
    enlace: 'https://creandocongaaby.com/descargas/043f5299af5f1397cd4019c3/Mia-2027-un-dia-sin-horario.pdf',
    boton: 'Descargar mi agenda',
    texto: 'Qué alegría que Mía te acompañe este 2027. Aquí tienes tu agenda lista para descargar.',
    extra: MIA_EXTRA,
  },
  clase: {
    nombre: 'Clase Notion para mentes creativas',
    asunto: 'Tu clase Notion para mentes creativas',
    enlace: 'https://creandocongaaby.notion.site/Tu-primer-sistema-de-Notion-2c6b34cec75180d0b7f7c6c5aea5ded8',
    boton: 'Entrar a mi clase',
    texto: 'Ya tienes acceso a tu clase. Ahí encuentras la clase grabada, los recursos y tu espacio personal en Notion.',
  },
  plantilla: {
    nombre: 'Plantilla de contenido en Notion',
    asunto: 'Tu plantilla de contenido en Notion',
    enlace: 'https://creandocongaaby.notion.site/Plantilla-cb7b34cec751824dbac00184d41c85bc',
    boton: 'Duplicar mi plantilla',
    texto: 'Ya tienes tu plantilla. Ábrela y toca "Duplicar" para guardarla en tu propio Notion.',
  },
  sesion: {
    nombre: 'Sesión 1:1 con Gaby',
    asunto: 'Tu sesión 1:1 está confirmada',
    enlace: 'https://calendly.com/creandocongaaby/60min',
    boton: 'Elegir mi horario',
    texto: 'Tu sesión está pagada. Ahora elige el día y la hora que mejor te quede.',
  },
};

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    const partes = [];
    req.on('data', (c) => partes.push(Buffer.from(c)));
    req.on('end', () => resolve(Buffer.concat(partes)));
    req.on('error', reject);
  });
}

function firmaValida(cuerpo, recibida) {
  if (!recibida) return false;
  const llaves = [process.env.BOLD_SECRET_KEY || ''];
  if (process.env.BOLD_MODO_PRUEBAS === '1') llaves.push('');
  const base = cuerpo.toString('base64');
  return llaves.some((llave) => {
    const esperada = crypto.createHmac('sha256', llave).update(base).digest('hex');
    const a = Buffer.from(esperada);
    const b = Buffer.from(String(recibida));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

function escapar(t) {
  return String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function plantillaCorreo(p, nombre, orden) {
  const saludo = nombre ? `Hola, ${escapar(nombre.split(' ')[0])}` : 'Hola';
  const accion = p.enlace
    ? `<p style="margin:28px 0;text-align:center"><a href="${p.enlace}" style="background:#75052F;color:#FEFCF9;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:10px;display:inline-block">${p.boton}</a></p>`
    : `<p>En las próximas horas te escribo con tu acceso. Si lo necesitas antes, escríbeme por <a href="${WHATSAPP}" style="color:#75052F;font-weight:600">WhatsApp</a>.</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#FFF1F6;font-family:Arial,Helvetica,sans-serif;color:#75052F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF1F6;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:20px;overflow:hidden">
<tr><td style="background:#75052F;padding:22px;text-align:center"><img src="https://creandocongaaby.com/img/logo.png" alt="Creando con Gaaby" width="180" style="display:inline-block"></td></tr>
<tr><td style="padding:32px 32px 8px;font-size:16px;line-height:1.6">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:30px;margin:0 0 16px">${saludo}, gracias por tu compra</h1>
<p>${p.texto}</p>
${accion}
${p.extra || ''}
<p style="background:#FFF1F6;border-radius:10px;padding:12px 16px;font-size:14px">Compraste: <b>${p.nombre}</b><br>Orden: ${escapar(orden)}</p>
<p>Cualquier duda, respondes este correo o me escribes por <a href="${WHATSAPP}" style="color:#75052F;font-weight:600">WhatsApp</a>.</p>
<p style="margin-top:24px">Con orden y muchos brillitos,<br><b>Gaby</b></p>
</td></tr>
<tr><td style="padding:16px 32px 28px;font-size:12px;color:#75052F;opacity:.75">creandocongaaby.com · @creandocongaaby</td></tr>
</table></td></tr></table></body></html>`;
}

async function enviar(para, asunto, html, responderA, idem) {
  const headers = { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' };
  if (idem) headers['Idempotency-Key'] = idem.slice(0, 256);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers,
    body: JSON.stringify({ from: REMITENTE, to: [para], subject: asunto, html, reply_to: responderA }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}


// Envía el correo al cliente y el aviso a Gaby. Lo usan el webhook de Bold y la página de gracias.
// La clave de idempotencia evita que el mismo correo salga dos veces.
async function entregar({ referencia, correo, nombre, monto, boldId }) {
  const idOrden = (String(referencia).match(/^CCG-([a-z]+)-/) || [])[1] || '';
  const p = PRODUCTOS[idOrden.startsWith('test') ? idOrden.slice(4) : idOrden];
  if (!p) return { ok: false, motivo: 'producto' };
  if (!process.env.RESEND_API_KEY) return { ok: false, motivo: 'sin RESEND_API_KEY' };
  const resultado = { ok: true, cliente: 'sin correo', aviso: 'no' };
  if (correo) {
    await enviar(correo, p.asunto, plantillaCorreo(p, nombre, referencia), CORREO_GABY, `venta-${referencia}`);
    resultado.cliente = 'enviado';
  }
  await enviar(CORREO_GABY, `Nueva venta: ${p.nombre}`,
    `<p>Nueva venta aprobada en Bold.</p><p><b>${p.nombre}</b> · ${escapar(monto)}<br>Cliente: ${escapar(nombre || 'sin nombre')} · ${escapar(correo || 'sin correo')}<br>Orden: ${escapar(referencia)} · Bold: ${escapar(boldId || '')}</p><p>${p.enlace ? 'El cliente recibió su acceso por correo.' : 'Falta enviarle el acceso: no hay enlace configurado.'}</p>`, correo, `aviso-${referencia}`);
  resultado.aviso = 'enviado';
  return resultado;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  const cuerpo = await leerCuerpo(req);
  if (!firmaValida(cuerpo, req.headers['x-bold-signature'])) { res.status(401).json({ error: 'firma' }); return; }

  let evento;
  try { evento = JSON.parse(cuerpo.toString('utf8')); } catch (e) { res.status(400).end(); return; }
  if (evento.type !== 'SALE_APPROVED') { res.status(200).json({ ok: true, ignorado: evento.type }); return; }

  const d = evento.data || {};
  const referencia = (d.metadata && d.metadata.reference) || '';
  const idOrden = (referencia.match(/^CCG-([a-z]+)-/) || [])[1] || '';
  const id = idOrden.startsWith('test') ? idOrden.slice(4) : idOrden;
  const p = PRODUCTOS[id];
  if (!p) {
    // Ventas de otras herramientas de Bold (datáfono, links) se ignoran.
    // Solo en modo pruebas se avisa a Gaby, para revisar qué datos manda Bold.
    try {
      if (process.env.RESEND_API_KEY && process.env.BOLD_MODO_PRUEBAS === '1') await enviar(CORREO_GABY, 'Venta aprobada en Bold (revisar producto)',
        `<p>Llegó una venta aprobada pero no pude identificar el producto.</p><p>Referencia: ${escapar(referencia || 'vacía')}<br>Cliente: ${escapar(d.payer_email || 'sin correo')}<br>Monto: ${escapar(d.amount ? d.amount.total + ' ' + d.amount.currency : '')}<br>Bold: ${escapar(d.payment_id)}</p>`);
    } catch (e) { console.error(e); }
    res.status(200).json({ ok: true, ignorado: 'producto' });
    return;
  }

  try {
    await entregar({ referencia, correo: d.payer_email, nombre: d.card && d.card.cardholder_name, monto: d.amount ? `${d.amount.total} ${d.amount.currency}` : '', boldId: d.payment_id });
  } catch (e) {
    console.error(e);
  }
  res.status(200).json({ ok: true });
};

module.exports.entregar = entregar;
