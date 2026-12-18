// Dice qué precio ver según el país de quien visita (Vercel manda el país en x-vercel-ip-country).
// Colombia: pesos colombianos. Resto del mundo: dólares.
const FIN_OFERTA = Date.parse('2027-01-01T00:00:00-05:00');
const PRECIOS = {
  COP: { oferta: 59900, normal: 86900 },
  USD: { oferta: 17, normal: 25 },
};
function monedaPara(req) {
  const pais = String((req.headers && req.headers['x-vercel-ip-country']) || '').toUpperCase();
  return { pais, moneda: pais === 'CO' ? 'COP' : 'USD' };
}
function precio(moneda) {
  const p = PRECIOS[moneda];
  const enOferta = Date.now() < FIN_OFERTA;
  return { ahora: enOferta ? p.oferta : p.normal, antes: enOferta ? p.normal : null, enOferta };
}
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const { pais, moneda } = monedaPara(req);
  res.status(200).json({ pais, moneda, ...precio(moneda) });
};
module.exports.monedaPara = monedaPara;
module.exports.precio = precio;
