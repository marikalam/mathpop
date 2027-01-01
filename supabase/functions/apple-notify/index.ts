// apple-notify: Apple tells us straight away when a family's Plus renews,
// is cancelled, runs out or is refunded (App Store Server Notifications,
// version 2). Without it we only heard about a renewal when the family
// next opened the app on the iPhone that bought it, so their other
// devices could lose Plus they had paid for.
//
// Apple signs every notification (and the purchase inside it); this checks
// the signature goes up to Apple Root CA - G3, like verify-plus, then
// updates family_plus for the family account that bought it
// (appAccountToken = the account id).
//
// Set up once in App Store Connect: the app -> App Information -> App
// Store Server Notifications -> Production and Sandbox URL:
//   https://wtjhceycjiowvdpfwkjj.supabase.co/functions/v1/apple-notify
// (Version 2). Deployed with "Verify JWT" off: Apple can't sign in.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as x509 from 'npm:@peculiar/x509@1.12.3';

const APPLE_ROOT_G3_SHA256 = '63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179';
const APPS = ['com.marikalam.mathpop', 'com.marikalam.pitchpop'];
const PRODUCT = /^com\.marikalam\.(mathpop|pitchpop)\.plus\.[a-z]+$/;
const LEAF_OID = '1.2.840.113635.100.6.11.1';
const INTERMEDIATE_OID = '1.2.840.113635.100.6.2.1';

const b64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function verified(jws: string) {
  const [head, body, sig] = jws.split('.');
  const header = JSON.parse(new TextDecoder().decode(b64url(head)));
  if (header.alg !== 'ES256' || !Array.isArray(header.x5c) || header.x5c.length !== 3) throw new Error('not an App Store signature');
  const [leafDer, midDer, rootDer] = header.x5c.map(b64);
  if (hex(await crypto.subtle.digest('SHA-256', rootDer)) !== APPLE_ROOT_G3_SHA256) throw new Error('not Apple’s root certificate');
  const [leaf, mid, root] = [leafDer, midDer, rootDer].map((d) => new x509.X509Certificate(d));
  if (!leaf.getExtension(LEAF_OID) || !mid.getExtension(INTERMEDIATE_OID)) throw new Error('not App Store certificates');
  if (!(await mid.verify({ publicKey: root.publicKey, signatureOnly: true }))) throw new Error('bad intermediate certificate');
  if (!(await leaf.verify({ publicKey: mid.publicKey, signatureOnly: true }))) throw new Error('bad signing certificate');
  const key = await crypto.subtle.importKey('spki', leaf.publicKey.rawData, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64url(sig), new TextEncoder().encode(`${head}.${body}`));
  if (!ok) throw new Error('bad signature');
  return JSON.parse(new TextDecoder().decode(b64url(body)));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  try {
    const { signedPayload } = await req.json();
    const note = await verified(String(signedPayload || ''));
    const data = note.data || {};
    // Apple's test button (App Store Connect / API): nothing to record.
    if (note.notificationType === 'TEST' || !data.signedTransactionInfo) return new Response('ok');
    if (!APPS.includes(data.bundleId)) return new Response('ok');
    const t = await verified(data.signedTransactionInfo);
    if (!PRODUCT.test(t.productId)) return new Response('ok');

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const origId = String(t.originalTransactionId);
    // Whose is it: the account the app tagged it with, or the family that
    // already has this subscription on record.
    let owner = UUID.test(String(t.appAccountToken || '')) ? String(t.appAccountToken).toLowerCase() : null;
    const { data: had } = owner
      ? await admin.from('family_plus').select('owner_id, expires_at, original_transaction_id').eq('owner_id', owner).maybeSingle()
      : await admin.from('family_plus').select('owner_id, expires_at, original_transaction_id').eq('original_transaction_id', origId).maybeSingle();
    if (!owner) owner = had?.owner_id || null;
    if (!owner) return new Response('ok'); // bought without a family account: the device's own check covers it
    // Another subscription of this family's (two apps, two plans) gives
    // Plus for longer: leave that one alone.
    const same = !had || had.original_transaction_id === origId;

    const refunded = t.revocationDate || ['REFUND', 'REVOKE'].includes(note.notificationType);
    const expires = refunded ? new Date(Number(t.revocationDate || Date.now())).toISOString() : new Date(Number(t.expiresDate)).toISOString();
    if (!same && (refunded || new Date(had.expires_at) >= new Date(expires))) return new Response('ok');

    const { error } = await admin.from('family_plus').upsert({
      owner_id: owner,
      expires_at: expires,
      product_id: t.productId,
      original_transaction_id: origId,
      app: data.bundleId,
      environment: String(data.environment || t.environment || ''),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    await admin.from('plus_purchase_log').insert({ owner_id: owner, product_id: t.productId, app: data.bundleId, environment: String(data.environment || ''), expires_at: expires });
    return new Response('ok');
  } catch (err) {
    console.error('apple-notify', String((err as Error).message || err));
    // A bad or forged message: Apple would retry a 5xx, so answer 400.
    return new Response('bad', { status: 400 });
  }
});
