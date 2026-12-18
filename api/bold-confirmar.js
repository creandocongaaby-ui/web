// Confirma un pago con la API de Bold y entrega el producto por correo.
// Lo llama la página de gracias, por si el aviso (webhook) de Bold no llega.
// Bold: GET https://payments.api.bold.co/v2/payment-voucher/{orden}  (Authorization: x-api-key <llave de identidad>)
const { entregar } = require('./bold-webhook.js');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const orden = String((req.query && req.query.orden) || '');
  if (!/^CCG-[a-z]+-\d+-[a-f0-9]+$/.test(orden)) { res.status(400).json({ estado: 'orden-invalida' }); return; }
  if (!process.env.BOLD_API_KEY) { res.status(503).json({ estado: 'sin-llave-bold' }); return; }
  let d;
  try {
    const r = await fetch(`https://payments.api.bold.co/v2/payment-voucher/${encodeURIComponent(orden)}`, {
      headers: { Authorization: `x-api-key ${process.env.BOLD_API_KEY}` },
    });
    if (!r.ok) { res.status(200).json({ estado: 'bold-' + r.status }); return; }
    d = await r.json();
  } catch (e) {
    console.error(e);
    res.status(200).json({ estado: 'bold-error' });
    return;
  }
  const estado = String(d.payment_status || '').toUpperCase();
  if (estado !== 'APPROVED') { res.status(200).json({ estado: estado || 'desconocido' }); return; }
  try {
    const total = d.total != null ? `${d.total}` : '';
    const r = await entregar({ referencia: d.reference_id || orden, correo: d.payer_email, nombre: '', monto: total, boldId: d.transaction_id });
    const moneda = String(d.currency || (Number(d.total) > 1000 ? 'COP' : 'USD'));
    res.status(200).json({ estado: 'APPROVED', monto: total, moneda, correo: r.ok ? r.cliente : r.motivo, aviso: r.aviso || 'no' });
  } catch (e) {
    console.error(e);
    res.status(200).json({ estado: 'APPROVED', monto: d.total, correo: 'error', detalle: String(e.message || e).slice(0, 200) });
  }
};
