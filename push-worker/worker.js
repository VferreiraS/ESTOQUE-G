// StoK · Estoque 99 — Worker de avisos com o app fechado (Web Push), v193.
// Sem bibliotecas: VAPID (RFC 8292) e cifragem aes128gcm (RFC 8291) com WebCrypto.
// Segurança:
//  - Só aceita quem manda um ID token do Firebase válido (projeto gen-lang-client-0167474823), verificado aqui (RS256).
//  - Lê as inscrições push/{uid} no Firestore pela API REST COM O TOKEN DE QUEM ENVIA: as regras só deixam ler
//    quem é membro da mesma loja. O Worker não tem conta de serviço nem acesso próprio ao banco.
//  - O aviso leva só um texto fixo pelo tipo e, no máximo, o número da NF. Nada de fornecedor, nome ou mensagem.
//  - A chave privada VAPID fica só no segredo VAPID_PRIVATE do Cloudflare.

export const PROJECT = 'gen-lang-client-0167474823';
const ORIGENS = ['https://vferreiras.github.io', 'https://gen-lang-client-0167474823-295e1.web.app', 'https://gen-lang-client-0167474823-295e1.firebaseapp.com'];
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/push/`;
const MAX_PARA = 50, LIMITE = 40, JANELA = 60000;
const hits = new Map();
let jwksCache = { at: 0, keys: [] };
const enc = new TextEncoder();

export function texto(tipo, nf) {
  const n = /^\d{1,15}$/.test(String(nf || '')) ? String(nf) : '';
  switch (tipo) {
    case 'nf': return { b: n ? `Nova NF ${n}` : 'Nova nota fiscal', p: 'nfs' };
    case 'div': return { b: n ? `NF ${n} em divergência` : 'NF em divergência', p: 'nfs' };
    case 'chat': return { b: 'Nova mensagem no chat', p: 'chat' };
    case 'plano': return { b: 'Nova atividade para você no plano', p: 'plans' };
    case 'teste': return { b: 'Teste de aviso do StoK', p: 'home' };
    default: return null;
  }
}


export const b64u = {
  enc(buf) { const b = new Uint8Array(buf); let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec(str) { const s = atob(String(str).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(str).length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); },
};
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

// ---- VAPID (JWT ES256) ----
export async function vapidAuth(endpoint, pubB64, privB64, sub = 'https://vferreiras.github.io/ESTOQUE-G/') {
  const pub = b64u.dec(pubB64);
  const key = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256', d: privB64, x: b64u.enc(pub.slice(1, 33)), y: b64u.enc(pub.slice(33, 65)), ext: true,
  }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u.enc(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u.enc(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  return `vapid t=${head}.${body}.${b64u.enc(sig)}, k=${pubB64}`;
}

// ---- Cifragem aes128gcm (RFC 8291) ----
export async function encryptPayload(text, p256dhB64, authB64, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const uaPub = b64u.dec(p256dhB64), auth = b64u.dec(authB64);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const ua = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ua }, as.privateKey, 256));
  const prkKey = await hmac(auth, shared);
  const ikm = await hmac(prkKey, cat(enc.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(enc.encode(text), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}

// ---- ID token do Firebase (RS256) ----
async function jwks(force) {
  if (!force && jwksCache.keys.length && Date.now() - jwksCache.at < 3600e3) return jwksCache.keys;
  const r = await fetch(JWKS_URL);
  if (!r.ok) throw new Error('jwks');
  jwksCache = { at: Date.now(), keys: (await r.json()).keys || [] };
  return jwksCache.keys;
}
export async function verificarToken(tok, now = Date.now() / 1000, getKeys = jwks) {
  const p = String(tok || '').split('.');
  if (p.length !== 3) return null;
  let h, c;
  try { h = JSON.parse(new TextDecoder().decode(b64u.dec(p[0]))); c = JSON.parse(new TextDecoder().decode(b64u.dec(p[1]))); } catch { return null; }
  if (h.alg !== 'RS256' || !h.kid) return null;
  let jwk = (await getKeys(false)).find(k => k.kid === h.kid);
  if (!jwk) jwk = (await getKeys(true)).find(k => k.kid === h.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u.dec(p[2]), enc.encode(p[0] + '.' + p[1]));
  if (!ok) return null;
  if (c.aud !== PROJECT || c.iss !== 'https://securetoken.google.com/' + PROJECT) return null;
  if (!(c.exp > now) || !(c.iat <= now + 300) || typeof c.sub !== 'string' || !c.sub || c.sub.length > 128) return null;
  return { uid: c.sub };
}

// ---- Inscrições no Firestore (lidas com o token de quem envia) ----
export function lerSubs(doc) {
  const v = doc && doc.fields && doc.fields.subs && doc.fields.subs.arrayValue && doc.fields.subs.arrayValue.values || [];
  return v.map(x => { const f = x.mapValue && x.mapValue.fields || {}; return { endpoint: f.e && f.e.stringValue, keys: { p256dh: f.p && f.p.stringValue, auth: f.a && f.a.stringValue } }; }).filter(subOk);
}
function subOk(s) {
  try {
    return s && typeof s.endpoint === 'string' && s.endpoint.length < 1000 && new URL(s.endpoint).protocol === 'https:'
      && b64u.dec(s.keys.p256dh).length === 65 && b64u.dec(s.keys.auth).length === 16;
  } catch { return false; }
}

function limitado(uid, now = Date.now()) {
  const a = (hits.get(uid) || []).filter(t => now - t < JANELA);
  a.push(now); hits.set(uid, a);
  if (hits.size > 5000) hits.clear();
  return a.length > LIMITE;
}
function cors(origin) {
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
}
const resp = (o, st, h) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json', ...h } });

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const extra = String(env.ORIGENS_EXTRA || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!ORIGENS.includes(origin) && !extra.includes(origin)) return resp({ erro: 'origem' }, 403, {});
    const h = cors(origin);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(req.url);
    if (req.method !== 'POST' || url.pathname !== '/send') return resp({ erro: 'rota' }, 404, h);
    if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE) return resp({ erro: 'sem chaves' }, 500, h);
    const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    let quem;
    try { quem = await verificarToken(tok); } catch { quem = null; }
    if (!quem) return resp({ erro: 'token' }, 401, h);
    if (limitado(quem.uid)) return resp({ erro: 'limite' }, 429, h);
    let b;
    try { b = await req.json(); } catch { return resp({ erro: 'json' }, 400, h); }
    const t = texto(b && b.tipo, b && b.nf);
    if (!t) return resp({ erro: 'tipo' }, 400, h);
    let para = Array.isArray(b.para) ? [...new Set(b.para.filter(u => typeof u === 'string' && /^[A-Za-z0-9]{1,128}$/.test(u)))] : [];
    if (b.tipo === 'teste') para = [quem.uid];
    else para = para.filter(u => u !== quem.uid);
    if (!para.length || para.length > MAX_PARA) return resp({ erro: 'para' }, 400, h);
    const payload = JSON.stringify({ t: 'StoK', b: t.b, p: t.p, tag: 'stok-' + b.tipo + (b.nf && /^\d{1,15}$/.test(b.nf) ? '-' + b.nf : '') });
    let enviados = 0, falhas = 0, expirados = 0, semInscricao = 0;
    await Promise.all(para.map(async uid => {
      const r = await fetch(FS + uid, { headers: { Authorization: 'Bearer ' + tok } });
      if (!r.ok) { semInscricao++; return; }
      const subs = lerSubs(await r.json()).slice(0, 5);
      if (!subs.length) { semInscricao++; return; }
      await Promise.all(subs.map(async s => {
        try {
          const body = await encryptPayload(payload, s.keys.p256dh, s.keys.auth);
          const pr = await fetch(s.endpoint, {
            method: 'POST',
            headers: { Authorization: await vapidAuth(s.endpoint, env.VAPID_PUBLIC, env.VAPID_PRIVATE), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' },
            body,
          });
          if (pr.status === 404 || pr.status === 410) expirados++;
          else if (pr.ok) enviados++;
          else falhas++;
        } catch { falhas++; }
      }));
    }));
    return resp({ ok: true, enviados, falhas, expirados, semInscricao }, 200, h);
  },
};
