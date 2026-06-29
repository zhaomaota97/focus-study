/*
 * Secure-context Web Crypto polyfill.
 *
 * `crypto.subtle` and `crypto.randomUUID` are only exposed in *secure contexts*
 * (HTTPS or localhost). When this app is served over plain HTTP on an IP
 * (e.g. http://47.102.218.59:8082), they are `undefined`, which makes Sandpack
 * crash with "Cannot read properties of undefined (reading 'digest')" and then
 * surface as a bogus "Couldn't connect to server / TIME_OUT".
 *
 * This shim provides pure-JS implementations so the preview works over HTTP.
 * In a real secure context it is a no-op (native crypto.subtle is kept).
 */
(function () {
  var g = typeof window !== 'undefined' ? window : self;
  if (!g.crypto || typeof g.crypto.getRandomValues !== 'function') return;

  function rotr(n, x) { return (x >>> n) | (x << (32 - n)); }
  function rotl(n, x) { return (x << n) | (x >>> (32 - n)); }

  function pad(bytes) {
    var l = bytes.length;
    var padTo = (((l + 1 + 8) + 63) >> 6) << 6;
    var m = new Uint8Array(padTo);
    m.set(bytes);
    m[l] = 0x80;
    var hi = Math.floor(l / 0x20000000); // (l*8) >>> 32
    var lo = (l * 8) >>> 0;
    m[padTo - 8] = (hi >>> 24) & 0xff;
    m[padTo - 7] = (hi >>> 16) & 0xff;
    m[padTo - 6] = (hi >>> 8) & 0xff;
    m[padTo - 5] = hi & 0xff;
    m[padTo - 4] = (lo >>> 24) & 0xff;
    m[padTo - 3] = (lo >>> 16) & 0xff;
    m[padTo - 2] = (lo >>> 8) & 0xff;
    m[padTo - 1] = lo & 0xff;
    return m;
  }

  var K256 = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var m = pad(bytes);
    var w = new Array(64);
    for (var off = 0; off < m.length; off += 64) {
      for (var i = 0; i < 16; i++) {
        w[i] = (m[off + i * 4] << 24) | (m[off + i * 4 + 1] << 16) | (m[off + i * 4 + 2] << 8) | m[off + i * 4 + 3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
        var s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], gg = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        var ch = (e & f) ^ (~e & gg);
        var t1 = (h + S1 + ch + K256[i] + w[i]) | 0;
        var S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = gg; gg = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + gg) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 8; i++) {
      out[i * 4] = (H[i] >>> 24) & 0xff; out[i * 4 + 1] = (H[i] >>> 16) & 0xff;
      out[i * 4 + 2] = (H[i] >>> 8) & 0xff; out[i * 4 + 3] = H[i] & 0xff;
    }
    return out;
  }

  function sha1(bytes) {
    var H = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
    var m = pad(bytes);
    var w = new Array(80);
    for (var off = 0; off < m.length; off += 64) {
      for (var i = 0; i < 16; i++) {
        w[i] = (m[off + i * 4] << 24) | (m[off + i * 4 + 1] << 16) | (m[off + i * 4 + 2] << 8) | m[off + i * 4 + 3];
      }
      for (i = 16; i < 80; i++) w[i] = rotl(1, w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]);
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4];
      for (i = 0; i < 80; i++) {
        var f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        var t = (rotl(5, a) + f + e + k + w[i]) | 0;
        e = d; d = c; c = rotl(30, b); b = a; a = t;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0;
    }
    var out = new Uint8Array(20);
    for (i = 0; i < 5; i++) {
      out[i * 4] = (H[i] >>> 24) & 0xff; out[i * 4 + 1] = (H[i] >>> 16) & 0xff;
      out[i * 4 + 2] = (H[i] >>> 8) & 0xff; out[i * 4 + 3] = H[i] & 0xff;
    }
    return out;
  }

  function toU8(data) {
    if (data instanceof ArrayBuffer) return new Uint8Array(data);
    if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    return new Uint8Array(data);
  }

  function digest(algo, data) {
    return new Promise(function (resolve, reject) {
      try {
        var name = (typeof algo === 'string' ? algo : (algo && algo.name) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        var u8 = toU8(data);
        var out = name === 'SHA1' ? sha1(u8) : sha256(u8); // default to SHA-256
        resolve(out.buffer);
      } catch (err) {
        reject(err);
      }
    });
  }

  function randomUUID() {
    var b = new Uint8Array(16);
    g.crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    var hex = [];
    for (var i = 0; i < 256; i++) hex[i] = (i + 0x100).toString(16).slice(1);
    return (
      hex[b[0]] + hex[b[1]] + hex[b[2]] + hex[b[3]] + '-' +
      hex[b[4]] + hex[b[5]] + '-' + hex[b[6]] + hex[b[7]] + '-' +
      hex[b[8]] + hex[b[9]] + '-' +
      hex[b[10]] + hex[b[11]] + hex[b[12]] + hex[b[13]] + hex[b[14]] + hex[b[15]]
    );
  }

  // Install crypto.subtle if missing (insecure context).
  if (!g.crypto.subtle) {
    var poly = { digest: digest };
    try {
      Object.defineProperty(g.crypto, 'subtle', { value: poly, configurable: true });
    } catch (e) {
      try {
        Object.defineProperty(Object.getPrototypeOf(g.crypto), 'subtle', {
          get: function () { return poly; }, configurable: true
        });
      } catch (e2) { /* give up */ }
    }
  } else if (!g.crypto.subtle.digest) {
    try { g.crypto.subtle.digest = digest; } catch (e) { /* ignore */ }
  }

  // Install crypto.randomUUID if missing (also secure-context-only).
  if (!g.crypto.randomUUID) {
    try {
      Object.defineProperty(g.crypto, 'randomUUID', { value: randomUUID, configurable: true });
    } catch (e) {
      try { g.crypto.randomUUID = randomUUID; } catch (e2) { /* ignore */ }
    }
  }
})();
