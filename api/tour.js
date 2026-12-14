// Read-only reference data from the original Java API. Not live inventory or pricing.
const data = {
  "brand": "Blue Sail Costa Brava",
  "experience": "Catamarán compartido de Lloret de Mar",
  "durationHours": 4,
  "lengthMetres": 23,
  "beamMetres": 8,
  "capacity": 123,
  "priceEUR": 48,
  "departures": [
    {
      "weekday": "Saturday",
      "time": "10:45",
      "label": "Morning"
    },
    {
      "weekday": "Saturday",
      "time": "15:00",
      "label": "Afternoon"
    },
    {
      "weekday": "Saturday",
      "time": "19:00",
      "label": "Sunset party"
    }
  ],
  "schedule": [
    {
      "durationHours": 1,
      "activity": "Navegación de ida"
    },
    {
      "durationHours": 2,
      "activity": "Parada de baño y actividades en cala"
    },
    {
      "durationHours": 1,
      "activity": "Navegación de vuelta"
    }
  ],
  "included": [
    "Patrón",
    "Combustible",
    "Material de esnórquel",
    "Limpieza",
    "Seguro",
    "Amarre en puerto base",
    "Animador/DJ",
    "Refrescos",
    "Fruta de temporada",
    "Cerveza",
    "Barbacoa",
    "Colchonetas gigantes"
  ],
  "boarding": "Playa de Lloret de Mar, frente al Ayuntamiento. Llegar al menos 15 minutos antes.",
  "bookingUrl": "https://fareharbor.com/embeds/book/catamaranlloret/?button-tags=bluesailcostabrava-asn&ref=bluesailcostabrava-asn&asn=bluesailcostabrava-eur&asn-ref=bluesailcostabrava-asn&full-items=yes&flow=935351",
  "source": "https://bluesailcostabrava.com/lloret/fiesta-barco/catamaran-compartido/"
};
export default function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'HEAD'].includes(req.method)) { res.setHeader('Allow', 'GET, HEAD'); return res.status(405).json({error:'method_not_allowed'}); }
  res.setHeader('Cache-Control', 'public, max-age=300');
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).json(data);
}
