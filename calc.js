const live=a=>a.filter(x=>!x.del);
const returned=(S,did,pid)=>live(S.returns).filter(r=>r.did===did&&r.pid===pid).reduce((s,r)=>s+r.qty,0);
const lines=S=>live(S.deliveries).flatMap(d=>d.items.map(i=>{const ret=returned(S,d.id,i.pid),left=i.qty-ret,c=!!d.closedAt;
 return{d,pid:i.pid,qty:i.qty,ret,sold:c?left:0,wait:c?0:left,sum:c?left*i.price:0,pre:c?0:left*i.price}}));
const total=ls=>{const t={qty:0,ret:0,sold:0,wait:0,sum:0,pre:0};ls.forEach(l=>{for(const k in t)t[k]+=l[k]});t.pct=t.qty?Math.round(t.ret/t.qty*1000)/10:0;return t};
const debt=(S,shop)=>total(lines(S).filter(l=>!shop||l.d.shop===shop)).sum-live(S.payments).filter(p=>!shop||p.shop===shop).reduce((s,p)=>s+p.sum,0);
function checkQty(S,did,pid,q){const d=S.deliveries.find(x=>x.id===did&&!x.del),i=d&&d.items.find(x=>x.pid===pid);
 if(!i)return'Поставка не найдена';if(d.closedAt)return'Поставка закрыта';if(!Number.isInteger(q)||q<=0)return'Введите целое число больше нуля';
 const max=i.qty-returned(S,did,pid);return q>max?'Можно вернуть не больше '+max:''}
if(typeof module!=='undefined')module.exports={returned,lines,total,debt,checkQty};
