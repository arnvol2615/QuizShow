// Adressen i QR-koden: Windows-PC, Chromebook (Crostini) med og uten IPv6, overstyringer
const test = require('node:test');
const assert = require('node:assert/strict');
const a = require('../lib/address');

const windows = {
  'vEthernet (WSL)': [{ address: '172.20.80.1', family: 'IPv4', internal: false }],
  'Wi-Fi': [
    { address: 'fe80::1', family: 'IPv6', internal: false },
    { address: '192.168.2.123', family: 'IPv4', internal: false },
  ],
  'Loopback Pseudo-Interface 1': [{ address: '127.0.0.1', family: 'IPv4', internal: true }],
};
const crostini = {
  lo: [{ address: '127.0.0.1', family: 'IPv4', internal: true }, { address: '::1', family: 6, internal: true }],
  eth0: [
    { address: '100.115.92.26', family: 'IPv4', internal: false },
    { address: 'fe80::4cd5:4bff:fe90:5843', family: 6, internal: false },
    { address: '2a01:799:1661:c700:1234:5678:9abc:def0', family: 6, internal: false },
    { address: '2a01:799:1661:c700:4cd5:4bff:fe90:5843', family: 6, internal: false },
  ],
};

test('lanAddress: velger wifi og hopper over virtuelle kort', () => {
  assert.equal(a.lanAddress(windows), '192.168.2.123');
  assert.equal(a.lanAddress(crostini), '100.115.92.26');
  assert.equal(a.lanAddress({}), '127.0.0.1');
  assert.equal(a.lanAddress(undefined), '127.0.0.1');
  assert.equal(a.lanAddress({ eth0: [{ address: '10.0.0.5', family: 4, internal: false }] }), '10.0.0.5', 'family kan være tall');
});

test('globalIPv6: fast adresse foretrekkes, lokale/interne hoppes over', () => {
  assert.equal(a.globalIPv6(crostini), '2a01:799:1661:c700:4cd5:4bff:fe90:5843');
  assert.equal(a.globalIPv6(windows), null);
  assert.equal(a.globalIPv6({ e: [{ address: 'fd00::1', family: 'IPv6', internal: false }] }), null, 'ULA er ikke global');
  assert.equal(a.globalIPv6({ e: [{ address: '2001:db8::5', family: 'IPv6', internal: false }] }), '2001:db8::5');
});

test('isChromebook', () => {
  assert.equal(a.isChromebook('100.115.92.26'), true);
  assert.equal(a.isChromebook('192.168.2.123'), false);
  assert.equal(a.isChromebook(null), false);
});

test('validIp/unbracket: IPv4 og IPv6, med og uten hakeparenteser', () => {
  for (const ok of ['192.168.1.50', '10.0.0.1', '2a01::5', '[2a01::5]', ' 192.168.1.50 ']) assert.equal(a.validIp(ok), true, ok);
  for (const bad of ['999.1.1.1', '192.168.1', 'quiz.local', '', null, undefined, '1.2.3.4.5']) assert.equal(a.validIp(bad), false, String(bad));
  assert.equal(a.unbracket('[::1]'), '::1');
  assert.equal(a.unbracket(null), '');
});

test('ipFromArgs: --ip X og --ip=X', () => {
  assert.equal(a.ipFromArgs(['--ip', '1.2.3.4']), '1.2.3.4');
  assert.equal(a.ipFromArgs(['quiz.json', '--ip=1.2.3.4']), '1.2.3.4');
  assert.equal(a.ipFromArgs(['--auto']), null);
  assert.equal(a.ipFromArgs(['--ip']), null);
});

test('chooseHost: rekkefølgen på overstyringer', () => {
  const base = { publicHost: null, savedIp: null, savedNew: false, ipv6: null, detected: '192.168.2.123' };
  assert.equal(a.chooseHost(base), '192.168.2.123');
  assert.equal(a.chooseHost({ ...base, ipv6: '2a01::5' }), '2a01::5', 'Chromebook med IPv6');
  assert.equal(a.chooseHost({ ...base, ipv6: '2a01::5', savedIp: '192.168.2.229' }), '2a01::5', 'gammel ip.json går etter IPv6');
  assert.equal(a.chooseHost({ ...base, ipv6: '2a01::5', savedIp: '192.168.2.229', savedNew: true }), '192.168.2.229', 'lagret på startsiden går foran');
  assert.equal(a.chooseHost({ ...base, savedIp: '192.168.2.229' }), '192.168.2.229');
  assert.equal(a.chooseHost({ ...base, publicHost: 'quiz.local', ipv6: '2a01::5', savedIp: '1.1.1.1', savedNew: true }), 'quiz.local', 'PUBLIC_HOST vinner alltid');
});

test('hostUrl: IPv6 i hakeparenteser', () => {
  assert.equal(a.hostUrl('192.168.1.50', 8080, '/play'), 'http://192.168.1.50:8080/play');
  assert.equal(a.hostUrl('2a01::5', 8080, '/play'), 'http://[2a01::5]:8080/play');
  assert.equal(a.hostUrl('quiz.local', 80), 'http://quiz.local:80');
});
