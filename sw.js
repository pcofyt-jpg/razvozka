const C='razvozka-v9',F=['./','index.html','app.js','calc.js','img.js','xlsx.full.min.js','manifest.json','icon-192.png','icon-512.png'];
oninstall=e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)));
onfetch=e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
