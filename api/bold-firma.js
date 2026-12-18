// Genera la orden y la firma de integridad de Bold para cada producto.
// La llave secreta vive en las variables de entorno de Vercel, nunca en la página.
const crypto = require('crypto');
const { monedaPara, precio } = require('./precio-mia.js');

const PRODUCTOS = {
  clase: { amount: 25, currency: 'USD', description: 'Clase Notion para mentes creativas' },
  plantilla: { amount: 15, currency: 'USD', description: 'Plantilla de contenido en Notion' },
  sesion: { amount: 150, currency: 'USD', description: 'Sesion 1:1 con Gaby' },
  miadoshoras: { amount: 25, currency: 'USD', description: 'Agenda Mia 2027 - Dos dias por hoja con horario', oferta: 17 },
  miados: { amount: 25, currency: 'USD', description: 'Agenda Mia 2027 - Dos dias por hoja sin horario', oferta: 17 },
  miaunohoras: { amount: 25, currency: 'USD', description: 'Agenda Mia 2027 - Un dia por hoja con horario', oferta: 17 },
  miauno: { amount: 25, currency: 'USD', description: 'Agenda Mia 2027 - Un dia por hoja sin horario', oferta: 17 },
};

// Precio de lanzamiento de Mía hasta el 31 de diciembre de 2026, hora de Colombia.
const FIN_OFERTA = Date.parse('2027-01-01T00:00:00-05:00');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const id = String((req.query && req.query.producto) || '');
  const producto = PRODUCTOS[id];
  if (producto && producto.clave && String((req.query && req.query.clave) || '') !== producto.clave) {
    res.status(400).json({ error: 'Producto no válido' });
    return;
  }
  if (!producto) {
    res.status(400).json({ error: 'Producto no válido' });
    return;
  }
  const apiKey = process.env.BOLD_API_KEY;
  const secret = process.env.BOLD_SECRET_KEY;
  if (!apiKey || !secret) {
    res.status(503).json({ error: 'Pagos no configurados' });
    return;
  }
  const orderId = `CCG-${id}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  let amount = String(producto.oferta && Date.now() < FIN_OFERTA ? producto.oferta : producto.amount);
  let currency = producto.currency;
  // Mía: en Colombia se cobra en pesos (con PSE y Nequi), afuera en dólares.
  if (id.startsWith('mia')) {
    const { moneda } = monedaPara(req);
    currency = moneda;
    amount = String(precio(moneda).ahora);
  }
  const signature = crypto
    .createHash('sha256')
    .update(`${orderId}${amount}${currency}${secret}`)
    .digest('hex');
  res.status(200).json({
    apiKey,
    orderId,
    amount,
    currency,
    description: producto.description,
    signature,
  });
};
