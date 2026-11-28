// Felles karthjelpere (Leaflet) for TV og mobil.
// Gratis kilder uten nøkkel: OpenStreetMap (kart), Esri terreng (kart uten navn) og Esri World Imagery (satellitt). Kildehenvisning vises i hjørnet.
const MAP_TILES = {
  osm: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opts: { maxZoom: 19, attribution: '© OpenStreetMap-bidragsytere' } },
  // Uten stedsnavn – når navnene på kartet ville avslørt svaret (f.eks. «Hvor i Norge?»)
  blank: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}', opts: { maxZoom: 13, attribution: 'Kart © Esri' } },
  sat: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', opts: { maxZoom: 19, attribution: 'Bilder © Esri, Maxar, Earthstar Geographics' } },
};
const TEAM_COLORS = ['#ff4d6d', '#3fa7ff', '#ffc233', '#2ecc71', '#b06cff', '#ff8a3d', '#1ad1c4', '#f06bd0'];

function makeMap(el, kind, interactive, opts = {}) {
  const m = L.map(el, {
    zoomControl: interactive, attributionControl: true,
    dragging: interactive, touchZoom: interactive, scrollWheelZoom: interactive, doubleClickZoom: interactive,
    boxZoom: false, keyboard: false, worldCopyJump: true, zoomSnap: interactive ? 1 : 0, ...opts,
  });
  m.attributionControl.setPrefix(false);
  L.tileLayer(MAP_TILES[kind].url, MAP_TILES[kind].opts).addTo(m);
  return m;
}
// Avstand i km med passe presisjon
const fmtKm = (d) => d == null || !isFinite(d) ? '?'
  : d < 10 ? d.toFixed(1).replace('.', ',') + ' km' : Math.round(d).toLocaleString('nb-NO') + ' km';
// Nål med tekst (label må være escapet HTML)
const pinIcon = (label, color = '#fff', cls = '') => L.divIcon({
  className: 'pin ' + cls, iconSize: null, iconAnchor: [0, 0],
  html: `<div class="pin-dot" style="background:${color}"></div><div class="pin-label">${label}</div>`,
});
