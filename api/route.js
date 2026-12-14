// Read-only reference data from the original Java API. Not live inventory or pricing.
const data = {
  "title": "Costa Brava desde Lloret de Mar",
  "indicative": true,
  "disclaimer": "Los puntos y recorrido son orientativos; ruta y fondeo pueden variar según las condiciones del mar y la operativa.",
  "stops": [
    {
      "name": "Lloret de Mar",
      "type": "embarque y regreso"
    },
    {
      "name": "Navegación de ida",
      "type": "fase orientativa"
    },
    {
      "name": "Parada en una cala",
      "type": "según condiciones"
    },
    {
      "name": "Regreso a Lloret de Mar",
      "type": "fase orientativa"
    }
  ]
};
export default function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'HEAD'].includes(req.method)) { res.setHeader('Allow', 'GET, HEAD'); return res.status(405).json({error:'method_not_allowed'}); }
  res.setHeader('Cache-Control', 'public, max-age=300');
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).json(data);
}
