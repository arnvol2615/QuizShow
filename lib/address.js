// Hvilken adresse mobilene skal bruke (QR-koden). Rene funksjoner – nettverkskortene sendes inn,
// slik at de kan testes uten ekte nettverk (test/address.test.js).
const net = require('net');

const unbracket = (s) => String(s ?? '').trim().replace(/^\[(.*)\]$/, '$1');
const validIp = (s) => net.isIP(unbracket(s)) !== 0;

// Beste IPv4-adresse på lokalnettet: hopper over virtuelle kort (WSL, Hyper-V …), foretrekker 192.168.x.x
function lanAddress(interfaces) {
  const c = [];
  for (const [name, list] of Object.entries(interfaces || {})) {
    for (const a of list || []) if ((a.family === 'IPv4' || a.family === 4) && !a.internal) c.push({ name, address: a.address });
  }
  const real = c.filter(x => !/vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(x.name));
  const pick = real.find(x => /^192\.168\./.test(x.address)) || real.find(x => /^(10\.|172\.)/.test(x.address)) || real[0] || c[0];
  return pick ? pick.address : '127.0.0.1';
}

// Første globale IPv6-adresse (2000::/3 – ikke intern, ikke fe80::). Foretrekker den faste (…ff:fe…) framfor midlertidige.
function globalIPv6(interfaces) {
  const c = [];
  for (const list of Object.values(interfaces || {})) {
    for (const a of list || []) if ((a.family === 'IPv6' || a.family === 6) && !a.internal && /^[23][0-9a-f]{0,3}:/i.test(a.address)) c.push(a.address);
  }
  return c.find(a => /ff:fe/i.test(a)) || c[0] || null;
}

// Linux på ChromeOS (Crostini) får en intern adresse som mobilene ikke når
const isChromebook = (ip) => /^100\.115\.92\./.test(ip || '');

// Leser --ip 1.2.3.4 / --ip=1.2.3.4 fra kommandolinjen
function ipFromArgs(args) {
  const i = args.indexOf('--ip');
  return (i >= 0 ? args[i + 1] : args.find(a => a.startsWith('--ip='))?.slice(5)) || null;
}

// Rekkefølge: PUBLIC_HOST / --ip → lagret på startsiden (ny versjon) → (Chromebook: global IPv6) → eldre lagret → IPv4 funnet selv
function chooseHost({ publicHost, savedIp, savedNew, ipv6, detected }) {
  return publicHost || (savedNew && savedIp) || ipv6 || savedIp || detected;
}

// http://vert:port/side – IPv6 i hakeparenteser
const hostUrl = (host, port, page = '') => `http://${net.isIPv6(host) ? `[${host}]` : host}:${port}${page}`;

module.exports = { unbracket, validIp, lanAddress, globalIPv6, isChromebook, ipFromArgs, chooseHost, hostUrl };
