import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { request } from 'node:http';
import { parse } from '../src/nlu.js';
import { talk } from './helpers.js';
import { estimate } from '../src/recommend.js';
import { setNow } from '../src/hours.js';
import { signin } from './signin.js';

const forms = [
  'Хочу кофе на двоих до шести тысяч тенге вместе с доставкой',
  'Хочу кофе на двоих до 6K вместе с доставкой',
  'Хочу кофе на двоих до 6000 TG вместе с доставкой',
  'Хочу кофе на двоих до 6к тг с доставкой',
  'Хочу кофе на двоих до 6 тыс. тенге с доставкой',
  'Хочу кофе на двоих до шести тысяч с доставкой',
  'Хочу кофе на двоих до шести тысяч TG с доставкой',
  'Хочу кофе на двоих до 6 000 ₸ с доставкой',
  'Хочу кофе на двоих до 6000тг. с доставкой',
  'Хочу кофе на двоих до 6,0к с доставкой',
  'Coffee for two up to six thousand tenge with delivery',
  'Coffee for two up to 6K with delivery',
  'Coffee for two, 6000 TG with delivery',
  'Екі адамға кофе керек, алты мың теңгеге дейін жеткізумен',
  'Екі адамға кофе керек, 6 мың теңге жеткізумен',
];
for (const phrase of forms) test('полный лимит 6000: ' + phrase, () => {
  const p = parse(phrase);
  assert.equal(p.budget, 6000);
  assert.equal(p.allIn, true);
  assert.equal(p.people, 2);
  assert.equal(p.type, 'delivery');
  assert.ok(!p.address);
  const a = talk('14:00', phrase);
  assert.equal(a.s.prefs.limit, 6000);
  assert.ok(a.s.cart.length && estimate(a.s.cart, a.s.d).minimum <= 6000);
});

test('валюта без доставки и отдельное согласие не становятся общим лимитом', () => {
  for (const phrase of ['да, с доставкой', 'да, вместе с доставкой', 'Хочу кофе на двоих до 6K', '6000 тенге только на еду, с доставкой']) assert.ok(!parse(phrase).allIn, phrase);
  assert.equal(parse('Хочу кофе на двоих до 6000 TG').budget, 6000);
  assert.equal(parse('Хочу кофе на двоих до 6 TG вместе с доставкой').budget, 6);
});

test('общий запрос бургеры и роллы выбирает доступную корзину; плов не подменяется донером', () => {
  for (const dish of ['бургеры', 'роллы']) {
    const a = talk('14:00', `Хочу ${dish}, нас 2, строго до 6000 ₸ включая доставку, не острое`);
    assert.ok(a.s.cart.length && estimate(a.s.cart, a.s.d).minimum <= 6000);
    assert.doesNotMatch(a.text, /Лимит превышен/);
  }
  for (const [n, b] of [[2,6000],[4,12000]]) {
    const a = talk('14:00', `Хочу плов, нас ${n}, строго до ${b} ₸ включая доставку, не острое`);
    assert.ok(a.items.every(m => /плов/i.test(m.name)));
    assert.ok(!a.s.cart.length || estimate(a.s.cart, a.s.d).minimum <= b);
    assert.ok(!a.order);
  }
});

test('предупреждение об остром перце попадает в окончательную пометку кухни', () => {
  const a = talk('14:00', 'Хочу что-нибудь мясное, нас 4, строго до 12000 ₸ включая доставку, не острое', 'да, доставка по городу, ул. Тестовая 5, к 19:00, картой', 'нет', 'да', 'да');
  if (a.items.some(m => /остр|перец|перч|чили/.test(m.spiciness_note || ''))) assert.match(a.all, /без острого перца и острых соусов/);
  assert.ok(!a.order || a.order.minimum <= 12000);
});

// Реальная точка входа webhook и панель, только имитация провайдера — без расхода песочницы.
Object.assign(process.env,{NODE_ENV:'test',DATA_FILE:'off',ADMIN_KEY:'k'.repeat(12),WA_TOKEN:'',WA_PHONE_ID:'',WA_APP_SECRET:'',WA_VERIFY_TOKEN:'',LLM_API_KEY:'',GEMINI_API_KEY:'',D360_API_KEY:'',KV_REST_API_URL:'',UPSTASH_REDIS_REST_URL:''});
setNow(Date.UTC(2027,0,6,9));
const {server}=await import('../src/server.js');const {db}=await import('../src/db.js');const real=globalThis.fetch,sent=[];
const good='Basic '+Buffer.from('testkey1:TestSecret1234').toString('base64');
globalThis.fetch=async(u,o)=>{const url=new URL(u);if(url.hostname==='localhost'||url.hostname==='127.0.0.1')return real(u,o);assert.equal(url.href,'https://messages-sandbox.nexmo.com/v1/messages');assert.equal(o.headers.authorization,good);const b=JSON.parse(o.body);if(!b.to)return new Response('{}',{status:422});sent.push(b);return new Response('{}',{status:202});};
await new Promise(r=>server.listen(0,r));const port=server.address().port,base=`http://localhost:${port}`,h=await signin(base);
test.after(()=>{globalThis.fetch=real;server.close();setNow(null)});
const connect=(body)=>new Promise((ok)=>{const q=request({port,path:'/api/admin/whatsapp',method:'POST',headers:{...h,host:'demo.app'}},async r=>{let t='';for await(const c of r)t+=c;ok({code:r.statusCode,...JSON.parse(t)})});q.end(JSON.stringify({kind:'vonage',...body}));});
const panel=async()=>await(await real(base+'/api/admin/data',{headers:h})).json();
const post=async(path,body)=>real(base+path,{method:'POST',headers:h,body:JSON.stringify(body)});

test('Vonage webhook: шесть форм лимита, итог, повтор, подтверждение тарифа, статус',async()=>{
  const conn=await connect({key:'testkey1',secret:'TestSecret1234',phone:'14157386102'});assert.equal(conn.code,200,JSON.stringify(conn));const hook=(await panel()).wa.numbers[0].hook;
  let seq=0;
  for(const phrase of forms.slice(0,6)){
    const from='120255501'+String(++seq).padStart(2,'0');const sid='wa:vonage:'+from;
    const say=async(text,id=randomUUID())=>{const res=await real(base+hook,{method:'POST',body:JSON.stringify({channel:'whatsapp',message_uuid:id,to:'14157386102',from,timestamp:'2027-01-06T09:00:00Z',message_type:'text',text})});assert.equal(res.status,200);await res.json();};
    await say(phrase);let s=await db.session(sid);assert.equal(s.prefs.limit,6000);assert.ok(estimate(s.cart,s.d).minimum<=6000);
    for(let i=0;i<7;i++){s=await db.session(sid);if(s.step==='placed')break;if(s.pending?.k==='upsell')await say('нет');else if(s.step==='confirm')await say('да','final-'+seq);else await say('да, доставка по городу, ул. Тестовая 5, к 19:00, картой');}
    s=await db.session(sid);assert.equal(s.step,'placed',JSON.stringify({phrase,step:s.step,pending:s.pending,last:sent.at(-1)}));
    const order=(await panel()).orders.find(o=>o.user===s.mask);assert.ok(order);assert.equal(order.limit,6000);assert.ok(order.minimum<=6000);
    await say('да','final-'+seq);assert.equal((await panel()).orders.filter(o=>o.user===s.mask).length,1);
    const tooHigh=6001-order.total;assert.equal((await post('/api/admin/status',{no:order.no,status:'cooking',fee:tooHigh})).status,400);
    const fee=Math.max(order.courier,600);assert.equal((await post('/api/admin/status',{no:order.no,status:'cooking',fee})).status,200);
    assert.equal((await post('/api/admin/status',{no:order.no,status:'sent'})).status,200);
    assert.equal((await post('/api/admin/status',{no:order.no,status:'done'})).status,200);
    const final=(await panel()).orders.find(o=>o.no===order.no);assert.equal(final.status,'done');assert.ok(final.total+final.confirmedFee<=6000);
    assert.ok(sent.some(x=>x.to===from&&JSON.stringify(x).includes(order.no.toString())));
  }
  assert.equal((await panel()).orders.length,6);
});
