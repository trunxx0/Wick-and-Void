/* the "Play without a connection" part of the front page */
(()=>{const B=document.getElementById('offl'),SW=navigator.serviceWorker;if(!B||!SW||!/^https?:$/.test(location.protocol)||!window.isSecureContext||!window.caches)return;
const b=B.querySelector('button.k'),x=B.querySelector('button.x'),s=B.querySelector('small'),MB=B.dataset.mb;let busy=false;
const show=(k,n)=>{busy=k==='saving';b.hidden=k==='saved';b.disabled=busy;x.hidden=k!=='saved';
  b.textContent=k==='saving'?`Saving, ${n||0}%`:k==='failed'?'Try again':`Save the game on this device, ${MB} MB`;
  s.textContent=k==='saved'?'Saved. Open this page any time, with or without a connection. New versions arrive by themselves when you’re online. Clearing the browser’s data removes it.':k==='saving'?'Keep this page open until it’s done.':k==='failed'?'That didn’t finish. What it has so far is kept, so trying again carries on from there.':'Then this page opens with no connection, for wars against the computer. A war for two still needs the internet to start.'};
const reg=()=>SW.getRegistration('./');
const look=async()=>{const r=await reg();if(r&&r.active)return show('saved');if(r&&r.installing)return show('saving');show('')};
SW.addEventListener('message',e=>{const m=e.data||{};if(m.wv==='saving'&&busy)show('saving',Math.floor(m.n/m.of*100));if(m.wv==='failed'&&busy)show('failed');if(m.wv==='saved')show('saved')});
b.addEventListener('click',async()=>{show('saving');try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  const r=await SW.register('sw.js'),w=r.installing||r.waiting;if(!w)return look();w.addEventListener('statechange',()=>{if(w.state==='redundant'&&busy)show('failed');if(w.state==='activated')show('saved')})}catch(e){show('failed')}});
x.addEventListener('click',async()=>{const r=await reg();if(r)await r.unregister();for(const n of await caches.keys())if(n.startsWith('wickvoid-'))await caches.delete(n);show('')});
B.hidden=false;look()})();
