const $=s=>document.querySelector(s),E=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8),now=()=>new Date().toISOString();
const day=x=>{const d=new Date(x);return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')};
const dt=x=>new Date(x).toLocaleString('ru',{dateStyle:'short',timeStyle:'short'}),rub=k=>(k/100).toLocaleString('ru',{minimumFractionDigits:2})+' ₽';
const empty=()=>({shops:[],products:[],prices:{},deliveries:[],returns:[],payments:[],log:[]});
let S,tab='home',shop='',sel='',F={from:day(Date.now()),to:day(Date.now()),shop:'',pid:''},busy=false,db;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const load=async()=>await req(db.transaction('s').objectStore('s').get('S'))||empty();
const save=s=>new Promise((ok,no)=>{const t=db.transaction('s','readwrite',{durability:'strict'});t.objectStore('s').put(s,'S');t.oncomplete=ok;t.onabort=()=>no(t.error)});
async function commit(text,fn){if(busy)return;busy=true;try{const s=await load(),ch=fn(s);if(typeof ch==='string'){alert(ch);return}s.log.push({at:now(),text,...ch});await save(s);S=s;render();return true}catch(e){alert('Не сохранено: '+e.message)}finally{busy=false}}
const name=(k,id)=>(S[k].find(x=>x.id===id)||{}).name||'?';
const btn=(a,v,t,c='')=>`<button class="${c}" data-a="${a}" data-v="${v}">${t}</button>`;
const qty=(id,label,hint='')=>`<label class="c r"><span>${E(label)}<br><small>${hint}</small></span><input data-q="${id}" inputmode="numeric" pattern="[0-9]*" placeholder="0"></label>`;
const card=d=>{const ls=lines(S).filter(l=>l.d.id===d.id),t=total(ls);return`<div class="c"><b>${E(name('shops',d.shop))}</b> <small>${dt(d.at)} · №${d.id}</small><br>${d.closedAt?'Закрыта, к оплате '+rub(t.sum):'Открыта, предварительно '+rub(t.pre)}
${ls.map(l=>`<div class="r"><span>${E(name('products',l.pid))}: ${l.qty}, возврат ${l.ret}, ${d.closedAt?'продано '+l.sold:'ожидает '+l.wait} шт.</span>${d.closedAt?'':btn('fix',d.id+'|'+l.pid,'✎')}</div>`).join('')}
${live(S.returns).filter(r=>r.did===d.id).map(r=>`<div class="r"><small>Возврат ${dt(r.at)}: ${E(name('products',r.pid))}, ${r.qty} шт.</small>${d.closedAt?'':btn('unret',r.id,'Отменить')}</div>`).join('')}
${btn('close',d.id,d.closedAt?'Открыть снова':'Закрыть: магазин отчитался')} ${d.closedAt?'':btn('deld',d.id,'Удалить')}</div>`};
const inPeriod=()=>lines(S).filter(l=>day(l.d.at)>=F.from&&day(l.d.at)<=F.to&&(!F.shop||l.d.shop===F.shop)&&(!F.pid||l.pid===F.pid));
const row=(n,t)=>`<div class="c"><b>${E(n)}</b><br>Поставлено ${t.qty}, возврат ${t.ret} (${t.pct}%), продано ${t.sold}, ожидает ${t.wait}<br>К оплате: <b>${rub(t.sum)}</b></div>`;
const groups=(ls,kind,key)=>[...new Set(ls.map(key))].map(id=>row(name(kind,id),total(ls.filter(l=>key(l)===id))));
const options=(k,v)=>`<select data-f="${k==='shops'?'shop':'pid'}"><option value="">${k==='shops'?'Все магазины':'Все товары'}</option>${S[k].map(x=>`<option value="${x.id}" ${x.id===v?'selected':''}>${E(x.name)}</option>`).join('')}</select>`;
let cart={},cur='',date=day(Date.now()),hf='all',mt='shops';
const KEYS=['булк','сосис','сдоб','пирож','плюш','круас'];
const pic=n=>{const i=KEYS.findIndex(k=>n.toLowerCase().includes(k));return i<0?'<span class="e">🥖</span>':`<img src="${PIC[i]}" alt="">`};
const BK=()=>`<h2>Резервная копия</h2>${btn('backup','','Скачать копию','w')}<label class="c r">Восстановить<input type="file" id="file" accept=".json"></label>`;
const lastBk=()=>{try{return Number(localStorage.lastBackup)||0}catch{return 0}};
const HB=()=>{const t=lastBk(),old=!t||Date.now()-t>7*864e5;return`<div class="c r"><span>${old?'⚠️':'💾'} Копия данных<br><small>${t?'сделана '+dt(t):'ещё не делали'}</small></span>${btn('backup','','Скачать копию','p')}</div>`};
const XL=()=>btn('xls','','Выгрузить в Excel','w p');
let W={did:'',rows:{}};const sm=v=>(Number(v.q)||0)-(Number(v.r)||0)>0?((Number(v.q)||0)-(Number(v.r)||0))*(Number(String(v.p).replace(',','.'))||0):0;const tot=()=>Math.round(Object.values(W.rows).reduce((s,v)=>s+sm(v),0)*100);
const hd=(t,bk)=>`<header>${bk||(tab==='home'?'<i></i>':btn('tab','home','‹'))}<h1>${E(t)}</h1><i></i></header>`;
const step=(n,t)=>`<h2><em>${n}</em>${t}</h2>`;
const seg=(a,on,list)=>`<div class="seg">${list.map(x=>btn(a,x[0],x[1],x[0]===on?'on':'')).join('')}</div>`;
const sh=()=>`<select data-s="shop" class="w"><option value="">Выберите магазин</option>${live(S.shops).map(s=>`<option value="${s.id}" ${s.id===shop?'selected':''}>${E(s.name)}</option>`).join('')}</select>`;
const summary=()=>{const t=typed();return tab==='ship'?t.length+' поз. · '+rub(t.reduce((s,i)=>s+i.qty*(S.prices[shop+i.pid]||0),0)):t.map(i=>name('products',i.pid)+' '+i.qty).join(', ')};
const tiles=ids=>`<div class="g">${ids.map(id=>btn('pick',id,pic(name('products',id))+E(name('products',id))+(cart[id]?`<b>${cart[id]}</b>`:''),id===cur?'on':'')).join('')}</div>`;
const counter=(n,save,v)=>step(n,'Укажите количество')+(cur?`<div class="c r">${btn('step','-1','−','pm')}<input id="q" inputmode="numeric" value="${cart[cur]||0}">${btn('step','1','+','pm')}</div>`:'<p>Нажмите на товар.</p>')+`<p id="sum">${E(summary())}</p>`+btn(save,v,'Сохранить','w p');
const views={
home(){const ls=lines(S),d=ls.filter(l=>day(l.d.at)===date),t=total(d),back=live(S.returns).filter(r=>day(r.at)===date),n=a=>a.reduce((s,r)=>s+r.qty,0);
 return hd('Главная')+`<input type="date" data-s="date" value="${date}" class="date"><div class="tiles"><div>🚚<b>${t.qty}</b>Отвезено</div><div>↩️<b>${n(back)}</b>Возвраты</div><div>✅<b>${t.sold}</b>Продано*</div></div><small>*по закрытым поставкам этого дня</small><div class="c">Ожидает расчёта: <b>${total(ls).wait} шт.</b><br>Магазины должны: <b>${rub(debt(S))}</b></div>${HB()}<h2>Выберите магазин</h2>${live(S.shops).map(s=>btn('open',s.id,`🏪 <span>${E(s.name)}<br><small>открытых: ${live(S.deliveries).filter(x=>x.shop===s.id&&!x.closedAt).length} · долг ${rub(debt(S,s.id))}</small></span><i>›</i>`,'w row')).join('')}`},
shop(){const ds=live(S.deliveries).filter(d=>d.shop===shop).reverse();return hd(name('shops',shop))+`<div class="c r"><span>Долг<br><b>${rub(debt(S,shop))}</b></span>${btn('pay',shop,'Оплата')}</div>`+btn('sheet','','＋ Новая накладная','w p big')+ds.map(d=>{const t=total(lines(S).filter(l=>l.d.id===d.id));return btn('sheet',d.id,`<span>${dt(d.at)}<br><small>${t.qty} шт. · возврат ${t.ret} · ${d.closedAt?'закрыта':'открыта'}</small></span><b>${rub(d.closedAt?t.sum:t.pre)}</b>`,'w row')}).join('')},
sheet(){const d=W.did&&S.deliveries.find(x=>x.id===W.did&&!x.del);if(W.did&&!d){tab='shop';return views.shop()}const cl=d&&d.closedAt;
 return hd(name('shops',shop),btn('open',shop,'‹'))+`<small>${d?'Накладная от '+dt(d.at)+' · '+(cl?'закрыта':'открыта'):'Новая накладная · дата проставится сама'}</small><input data-find class="w" placeholder="🔍 Поиск"><div class="sh hd"><span>Наименование</span><span>Кол-во</span><span>Возврат</span><span>Цена</span><span>Сумма</span></div>`+live(S.products).map(p=>{const v=W.rows[p.id];return`<div class="sh" data-n="${E(p.name.toLowerCase())}"><span>${E(p.name)}</span>${['q','r','p'].map(f=>`<input data-w="${p.id}|${f}" inputmode="${f==='p'?'decimal':'numeric'}" value="${E(v[f])}" ${cl||(f==='r'&&!d)?'disabled':''}>`).join('')}<b data-sum="${p.id}">${sm(v)||''}</b></div>`}).join('')+`<div class="bar"><b id="sum">Всего: ${rub(tot())}</b>${cl?'':btn('savesheet','','Сохранить','p')}</div>`+(d?btn('close',d.id,cl?'Открыть снова':'Закрыть: магазин отчитался','w')+(cl?'':btn('deld',d.id,'Удалить накладную','w')):'')},
rep(){const ls=inPeriod(),t=total(ls),on=['1','7','30','0'].find(v=>v==='0'?F.from==='2000-01-01':F.from===day(Date.now()-(v-1)*864e5));
 return hd('Отчёты и статистика')+seg('per',on,[['1','День'],['7','Неделя'],['30','Месяц'],['0','Всё']])+`<div class="r"><input type="date" data-f="from" value="${F.from}"><input type="date" data-f="to" value="${F.to}"></div><div class="r">${options('shops',F.shop)}${options('products',F.pid)}</div><div class="c">${[['🚚 Отвезено',t.qty],['↩️ Возвращено',t.ret],['✅ Продано',t.sold],['⏳ Ожидает',t.wait]].map(x=>`<div class="r">${x[0]}<b>${x[1]}</b></div>`).join('')}<p>Возвраты: ${t.pct}%</p><progress max="100" value="${t.pct}"></progress><p>💰 К оплате: <b>${rub(t.sum)}</b></p></div>${XL()}<h2>По магазинам</h2>${groups(ls,'shops',l=>l.d.shop).join('')}<h2>По товарам</h2>${groups(ls,'products',l=>l.pid).join('')}<h2>Поставки</h2>${[...new Set(ls.map(l=>l.d))].reverse().map(card).join('')}`},
hist(){const item=(at,c,t,s)=>({at,h:`<div class="c"><div class="r"><b><span style="color:${c}">●</span> ${t}</b><small>${dt(at)}</small></div>${s}</div>`}),P=i=>E(name('products',i.pid))+' '+i.qty+' шт.';
 const list=hf==='log'?S.log.map(l=>item(l.at,'gray',E(l.text),`<small>Было: ${E(JSON.stringify(l.before??'—'))}<br>Стало: ${E(JSON.stringify(l.after??'—'))}</small>`)):[...(hf==='r'?[]:live(S.deliveries).map(d=>item(d.at,'green','Поставка',E(name('shops',d.shop))+'<br>'+d.items.map(P).join(', ')))),...(hf==='d'?[]:live(S.returns).map(r=>item(r.at,'orange','Возврат',E(name('shops',S.deliveries.find(d=>d.id===r.did)?.shop))+'<br>'+P(r))))];
 return hd('История операций')+seg('hf',hf,[['all','Все'],['d','Поставки'],['r','Возвраты'],['log','Правки']])+list.sort((a,b)=>b.at.localeCompare(a.at)).slice(0,100).map(x=>x.h).join('')},
more(){return hd('Магазины и товары')+seg('mt',mt,[['shops','Магазины'],['products','Товары']])+live(S[mt]).map(x=>`<div class="c r"><span>${mt==='shops'?'🏪':pic(x.name)} ${E(x.name)}</span><span>${mt==='shops'?btn('prices',sel===x.id?'':x.id,sel===x.id?'Свернуть':'Цены')+' ':''}${btn('edit',mt+'|'+x.id,'✎')} ${btn('del',mt+'|'+x.id,'✕')}</span></div>${mt==='shops'&&sel===x.id?`<div class="c" style="border:2px solid var(--y)"><b>Цены, ₽: ${E(name('shops',sel))}</b>${live(S.products).map(p=>`<label class="r">${E(p.name)}<input data-price="${p.id}" inputmode="decimal" value="${(S.prices[sel+p.id]||0)/100||''}"></label>`).join('')}${btn('setp','','Сохранить цены','w p')} ${btn('prices','','Свернуть','w')}</div>`:''}`).join('')+btn('edit',mt+'|',mt==='shops'?'+ Добавить магазин':'+ Добавить товар','w p')+BK()}};
function render(){$('#m').innerHTML=views[tab]();$('#n').innerHTML=[['home','🏠<br>Главная'],['rep','📊<br>Отчёты'],['hist','🕘<br>История'],['more','🏪<br>Справочник']].map(t=>btn('tab',t[0],t[1],t[0]===tab?'on':'')).join('')}
const typed=()=>Object.entries(cart).map(([pid,qty])=>({pid,qty})).filter(i=>i.qty!==0);
const file=(n,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=n;a.click()};
const money=v=>Math.round(Number(String(v).replace(',','.'))*100);
const change=(o,fn)=>{const before=structuredClone(o);fn(o);return{before,after:o}};
const act={
tab:v=>{tab=v;shop=sel='';render()},shop:v=>{shop=v;sel='';render()},sel:v=>{sel=v;render()},prices:v=>{sel=v;render()},
per:v=>{F.to=day(Date.now());const d=new Date();d.setDate(d.getDate()-v+1);F.from=v==='0'?'2000-01-01':day(d);render()},
repeat(){const d=live(S.deliveries).filter(d=>d.shop===shop).pop();if(!d)return alert('Прошлых поставок нет');d.items.forEach(i=>{const el=$(`[data-q="${i.pid}"]`);if(el)el.value=i.qty})},
async ship(){const items=typed();if(!items.length||items.some(i=>!Number.isInteger(i.qty)||i.qty<=0))return alert('Введите целые количества');
 if(await commit('Поставка: '+name('shops',shop),s=>{if(items.some(i=>!s.prices[shop+i.pid]))return'Укажите цены: Ещё → Цены';const d={id:uid(),shop,at:now(),items:items.map(i=>({...i,price:s.prices[shop+i.pid]}))};s.deliveries.push(d);return{after:d}})){tab='home';shop='';cart={};cur='';render();alert('Поставка сохранена')}},
async ret(did){const items=typed();if(!items.length)return alert('Введите количество');if(await commit('Возврат по поставке №'+did,s=>{for(const i of items){const e=checkQty(s,did,i.pid,i.qty);if(e)return e}const add=items.map(i=>({id:uid(),did,at:now(),...i}));s.returns.push(...add);return{after:add}})){cart={};cur='';render();alert('Возврат сохранён')}},
close(id){if(confirm('Изменить статус поставки?'))commit('Статус поставки №'+id,s=>change(s.deliveries.find(d=>d.id===id),d=>d.closedAt=d.closedAt?null:now()))},
deld(id){if(confirm('Удалить поставку и её возвраты из расчётов?'))commit('Удалена поставка №'+id,s=>change(s.deliveries.find(d=>d.id===id),d=>d.del=true))},
unret(id){if(confirm('Отменить возврат?'))commit('Отменён возврат',s=>change(s.returns.find(r=>r.id===id),r=>r.del=true))},
fix(v){const[id,pid]=v.split('|'),q=prompt('Верное количество поставки');if(q===null)return;commit('Исправлена поставка №'+id,s=>{const n=Number(q),min=returned(s,id,pid);if(!q.trim()||!Number.isInteger(n)||n<min||n<0)return'Нужно целое число не меньше '+min;return change(s.deliveries.find(d=>d.id===id),d=>d.items.find(i=>i.pid===pid).qty=n)})},
pay(id){const v=prompt('Сумма оплаты, ₽ (минус — исправление)');if(v===null)return;const sum=money(v);if(!sum)return alert('Неверная сумма');commit('Оплата: '+name('shops',id),s=>{const p={id:uid(),shop:id,sum,at:now()};s.payments.push(p);return{after:p}})},
edit(v){const[k,id]=v.split('|'),n=(prompt('Название',id?name(k,id):'')||'').trim();if(n)commit((id?'Изменено: ':'Добавлено: ')+n,s=>{if(id)return change(s[k].find(x=>x.id===id),x=>x.name=n);const x={id:uid(),name:n,...(k==='products'&&{unit:'шт.'})};s[k].push(x);return{after:x}})},
del(v){const[k,id]=v.split('|');if(confirm('Удалить '+name(k,id)+'?'))commit('Удалено: '+name(k,id),s=>change(s[k].find(x=>x.id===id),x=>x.del=true))},
async setp(){const v=[...document.querySelectorAll('[data-price]')].map(i=>[sel+i.dataset.price,money(i.value)]);if(await commit('Цены: '+name('shops',sel),s=>{if(v.some(x=>!(x[1]>=0)))return'Неверная цена';const before={},after={};v.forEach(([k,p])=>{before[k]=s.prices[k];s.prices[k]=after[k]=p});return{before,after}})){sel='';render()}},
async backup(){const txt=JSON.stringify(S),nm='razvozka-'+day(Date.now())+'.json',mark=()=>{try{localStorage.lastBackup=Date.now()}catch{}render()};
 try{const f=new File([txt],nm,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:nm});mark();return}}catch(e){if(e.name==='AbortError')return}
 file(nm,txt);mark()},
xls(){const wb=XLSX.utils.book_new(),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(r),n);
 add('Поставки',inPeriod().map(l=>({'Дата':dt(l.d.at),'№':l.d.id,'Магазин':name('shops',l.d.shop),'Товар':name('products',l.pid),'Отвезено':l.qty,'Возврат':l.ret,'Продано':l.sold,'Ожидает':l.wait,'К оплате, ₽':l.sum/100,'Статус':l.d.closedAt?'Закрыта':'Открыта'})));
 add('Возвраты',live(S.returns).map(r=>({'Дата':dt(r.at),'Поставка':r.did,'Товар':name('products',r.pid),'Кол-во':r.qty})));
 add('Долги',S.shops.map(s=>({'Магазин':s.name,'Долг, ₽':debt(S,s.id)/100})));XLSX.writeFile(wb,'razvozka.xlsx')}};
function catalog(){const s=empty();s.shops="777|Семья|Сартан|Школа Хушет|Киз|Колледж|Оптовик маленький|Флагман|Океан|Оптовик 1|Каспий Балабек".split('|').map((name,i)=>({id:'s'+i,name}));"Булки:50|Маковки:65|Баунти/Нут/Сникерс:65|Маффины/пончики:55|Кексы:55|Орешки:220|Орешки стакан:130|Блины:250|Сосиска в тесте:50|Пицца:50|Лепешка с сыром:50|Бургер:130|Биг-Бургер:160|Твистер:140|Хот-дог:130|Сэндвич:125|Сэндвич с курицей:140|Сэндвич с гренками:150|Сэндвич Пепперони:150|Сэндвич ТОМЛ:170|Сэндвич ТОМЛ КУР:170|Сэндвич МАХ:250|Круассан:180|Ролл Цезарь:230|Ролл Ойси:260|Ролл Маки:260|Чикен ролл:220|Онигири:170|Онигири Креветка:190|Салат:220|Боул ПП:250|Кураговая каша:180|Колд-Брю:180|Чиабатта:180|Пирожки:50|Пирожки курица с грибами:65".split('|').forEach((x,i)=>{const[name,p]=x.split(':');s.products.push({id:'p'+i,name,unit:'шт.'});if(+p)s.shops.forEach(m=>s.prices[m.id+'p'+i]=p*100)});return s}
const clear=()=>{cart={};cur=''};
Object.assign(act,{tab(v){tab=v;shop=sel='';clear();render();scrollTo(0,0)},open(v){tab='shop';shop=v;render();scrollTo(0,0)},pick(v){cur=v;render()},hf(v){hf=v;render()},mt(v){mt=v;sel='';render()},
step(v){const d=S.deliveries.find(x=>x.id===sel),max=tab==='back'?d.items.find(i=>i.pid===cur).qty-returned(S,sel,cur):1e6;cart[cur]=Math.max(0,Math.min(max,(cart[cur]||0)+Number(v)));render()},
repeat(){const d=live(S.deliveries).filter(d=>d.shop===shop).pop();if(!d)return alert('Прошлых поставок нет');cart=Object.fromEntries(d.items.map(i=>[i.pid,i.qty]));cur=d.items[0].pid;render()}});
Object.assign(act,{sheet(v){const d=v&&S.deliveries.find(x=>x.id===v),rows={};live(S.products).forEach(p=>{const it=d&&d.items.find(i=>i.pid===p.id),pr=it?it.price:S.prices[shop+p.id]||0,r=d?returned(S,v,p.id):0;rows[p.id]={q:it?String(it.qty):'',r:r?String(r):'',p:pr?String(pr/100):''}});W={did:v,rows};tab='sheet';render();scrollTo(0,0)},
async savesheet(){const did=W.did,ent=Object.entries(W.rows);let nid;
 if(await commit(did?'Накладная №'+did:'Новая накладная: '+name('shops',shop),s=>{const num=v=>v===''?0:Number(v);let d=did&&s.deliveries.find(x=>x.id===did);const items=[],rets=[];
  for(const[pid,v]of ent){const q=num(v.q),r=num(v.r),p=money(v.p||0);if(!Number.isInteger(q)||q<0||!Number.isInteger(r)||r<0)return'Только целые числа: '+name('products',pid);if(r>q)return'Возврат больше количества: '+name('products',pid);
   if(q>0){if(!(p>0))return'Укажите цену: '+name('products',pid);items.push({pid,qty:q,price:p})}rets.push([pid,r])}
  if(!items.length)return'Введите количество';
  if(!d){d={id:uid(),shop,at:now(),items};s.deliveries.push(d);nid=d.id;return{after:d}}
  if(d.closedAt)return'Накладная закрыта';const mine=()=>live(s.returns).filter(x=>x.did===did),before=structuredClone({items:d.items,returns:mine()});d.items=items;
  for(const[pid,r]of rets){const cur=mine().filter(x=>x.pid===pid),have=cur.reduce((a,x)=>a+x.qty,0);
   if(r>have)s.returns.push({id:uid(),did,pid,qty:r-have,at:now()});
   else if(r<have){let cut=have-r;for(const x of cur.reverse()){if(!cut)break;x.del=true;if(x.qty>cut)s.returns.push({...x,del:false,id:uid(),qty:x.qty-cut});cut=Math.max(0,cut-x.qty)}}}
  return{before,after:{items:d.items,returns:mine()}}})){tab='shop';render();scrollTo(0,0)}}});

document.oninput=e=>{const t=e.target;if(t.dataset.w){const[pid,f]=t.dataset.w.split('|');W.rows[pid][f]=t.value;$('[data-sum="'+pid+'"]').textContent=sm(W.rows[pid])||'';$('#sum').textContent='Всего: '+rub(tot())}if(t.id==='q'){cart[cur]=Number(t.value);$('#sum').textContent=summary()}
if(t.dataset.q){const v=t.value.trim();v===''?delete cart[t.dataset.q]:cart[t.dataset.q]=Number(v);$('#sum').textContent=summary()}
if('find' in t.dataset){const q=t.value.toLowerCase();document.querySelectorAll('[data-n]').forEach(l=>l.style.display=l.dataset.n.includes(q)?'':'none')}};
document.onclick=e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a](b.dataset.v)};
document.onchange=async e=>{const t=e.target;if(t.dataset.f){F[t.dataset.f]=t.value;render()}
 if(t.id==='file'&&t.files[0]){try{const n=JSON.parse(await t.files[0].text());if(!Object.keys(empty()).every(k=>n[k]))throw 0;if(confirm('Заменить все данные копией?'))await commit('Восстановление из копии',s=>{const log=s.log.concat(n.log.filter(x=>!s.log.some(y=>y.at===x.at)));Object.assign(s,n,{log});return{}})}catch{alert('Это не файл резервной копии')}}};
const change0=document.onchange;document.onchange=e=>{const t=e.target,v=t.value;if(!t.dataset.s)return change0(e);if(t.dataset.s==='date')date=v||date;else{if(t.dataset.s==='shop'){shop=v;sel=''}else sel=v;clear()}render()};
(async()=>{try{const r=indexedDB.open('razvozka',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');db=await req(r);S=await load();if(!S.shops.length&&!S.products.length){S=catalog();if(typeof sample==='function')sample(S);await save(S)}render();navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js')}catch(e){$('#m').textContent='Не удалось открыть базу: '+e.message}})();
