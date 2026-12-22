{
const START=3,Q=[[[[57.954, 31.169], [70.519, 29.233], [69.962, 74.776], [57.73, 78.244]], [[74.47, 29.312], [88.214, 31.796], [87.128, 79.364], [73.804, 74.917]]], [[[57.965, 28.768], [70.547, 26.913], [69.962, 74.776], [57.73, 78.244]], [[74.504, 26.988], [88.269, 29.368], [87.128, 79.364], [73.804, 74.917]]], [[[57.958, 30.21], [70.53, 28.306], [69.962, 74.776], [57.73, 78.244]], [[74.483, 28.383], [88.236, 30.826], [87.128, 79.364], [73.804, 74.917]]], [[[57.97, 27.806], [70.559, 25.982], [69.962, 74.776], [57.73, 78.244]], [[74.517, 26.056], [88.292, 28.396], [87.128, 79.364], [73.804, 74.917]]], [[[57.952, 31.649], [70.513, 29.697], [69.962, 74.776], [57.73, 78.244]], [[74.463, 29.776], [88.203, 32.28], [87.128, 79.364], [73.804, 74.917]]], [[[57.963, 29.249], [70.542, 27.377], [69.962, 74.776], [57.73, 78.244]], [[74.497, 27.453], [88.258, 29.854], [87.128, 79.364], [73.804, 74.917]]], [[[57.956, 30.69], [70.525, 28.77], [69.962, 74.776], [57.73, 78.244]], [[74.477, 28.848], [88.225, 31.311], [87.128, 79.364], [73.804, 74.917]]]];
// Handyszene: rechte Buchseite je Band
const QH=[[[36.584, 52.549], [62.171, 54.349], [61.256, 98.225], [37.545, 94.5]], [[36.533, 50.304], [62.22, 51.991], [61.256, 98.225], [37.545, 94.5]], [[36.564, 51.653], [62.19, 53.408], [61.256, 98.225], [37.545, 94.5]], [[36.512, 49.401], [62.24, 51.043], [61.256, 98.225], [37.545, 94.5]], [[36.594, 52.996], [62.161, 54.819], [61.256, 98.225], [37.545, 94.5]], [[36.543, 50.754], [62.21, 52.464], [61.256, 98.225], [37.545, 94.5]], [[36.574, 52.102], [62.18, 53.879], [61.256, 98.225], [37.545, 94.5]]];

// Regal: das offene Buch geht zurück (Film "-zu"), das gewählte kommt heraus (Film), danach liegt der Text perspektivisch auf den Buchseiten
const B=document.querySelector('.baende'),raum=B.querySelector('.raum'),bild=raum.querySelector('img'),quelle=raum.querySelector('source'),filme=[...raum.querySelectorAll('video')],griffe=[...raum.querySelectorAll('.griff')],phasen=[...raum.querySelectorAll('.phase')];
const zurueck=B.querySelector('.zurueck'),weiter=B.querySelector('.weiter'),zahl=B.querySelector('.blaettern b');
const schmal=matchMedia('(max-width:1079px)'),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
const pfad=()=>schmal.matches?'img/regal/handy-':'img/regal/phase-';
let offen=schmal.matches?-1:START,wunsch=offen,laeuft=false;
// Rechteck w x h auf Viereck q abbilden
const matrix=(w,h,q)=>{const [[a,b],[c,d],[e,f],[g,i]]=q,x1=c-e,x2=g-e,x3=a-c+e-g,y1=d-f,y2=i-f,y3=b-d+f-i,n=x1*y2-x2*y1,k=(x3*y2-x2*y3)/n,l=(x1*y3-x3*y1)/n;
  return 'matrix3d('+[(c-a+k*c)/w,(d-b+k*d)/w,0,k/w,(g-a+l*g)/h,(i-b+l*i)/h,0,l/h,0,0,1,0,a,b,0,1].join()+')'};
const setz=(el,q,m)=>{if(!q){el.style.cssText='';return}q=q.map(([x,y])=>[x*raum.offsetWidth/100,y*raum.offsetHeight/100]);const w0=(q[1][0]-q[0][0]+q[2][0]-q[3][0])/2,h0=(q[3][1]-q[0][1]+q[2][1]-q[1][1])/2,z=m||(w0>360?w0/330:1)/Math.max(1,Math.min(1.25,285/w0)),w=w0/z,h=h0/z;el.style.cssText='width:'+w+'px;height:'+h+'px;transform:'+matrix(w,h,q)};
const legen=()=>{const eng=schmal.matches;
  phasen.forEach((p,i)=>{const [l,r]=p.children;p.classList.toggle('eine',eng);if(eng){setz(l);setz(r)}else{setz(p);setz(l,Q[i][0]);setz(r,Q[i][1])}});
  if(!eng)return;
  // größte Schrift, mit der alle sieben Texte auf die Seite passen
  const zu=phasen.map(p=>p.hidden);phasen.forEach(p=>p.hidden=false);
  for(let z=1.3;z>.7;z-=.03){phasen.forEach((p,i)=>setz(p,QH[i],z));if(phasen.every(p=>p.scrollHeight<=p.clientHeight+1&&p.scrollWidth<=p.clientWidth+1))break}
  phasen.forEach((p,i)=>p.hidden=zu[i])};
const zeigen=i=>{const n=i<0?'voll':i;quelle.srcset='img/regal/handy-'+n+'.webp';if(i>=0)bild.src='img/regal/phase-'+i+'.webp';return bild.decode().catch(()=>{})};
// Filme ganz laden und aus dem Speicher abspielen (Cloudflare Pages liefert keine Teilabrufe)
const lager=new Map();
const holen=n=>{if(!lager.has(n))lager.set(n,fetch(n).then(a=>{if(!a.ok)throw 0;return a.blob()}).then(b=>URL.createObjectURL(b)).catch(()=>{lager.delete(n);return null}));return lager.get(n)};
const vorrat=i=>{if(ruhig.matches||navigator.connection?.saveData)return;new Image().src=pfad()+i+'.webp';return Promise.all([holen(pfad()+i+'.mp4'),holen(pfad()+i+'-zu.mp4')])};
const frist=(p,ms)=>Promise.race([p,new Promise(k=>setTimeout(k,ms))]);
const laden=async(f,n)=>{const u=await holen(n);if(!u)return false;return new Promise(k=>{f.oncanplaythrough=()=>k(true);f.onerror=()=>k(false);f.src=u;f.load()})};
const spielen=(f,anderer)=>new Promise(k=>{f.onended=()=>k(true);f.onerror=()=>k(false);const vorn=()=>{f.classList.add('an');anderer.classList.remove('an')};
  if(f.requestVideoFrameCallback)f.requestVideoFrameCallback(vorn);else f.onplaying=vorn;f.play().catch(()=>k(false))});
const los=async()=>{if(laeuft)return;laeuft=true;B.classList.add('laeuft');
  while(offen!==wunsch){const z=wunsch,[a,b]=filme;let ok=false;
    if(!ruhig.matches){
      const auf=frist(laden(b,pfad()+z+'.mp4'),4000);
      if(offen>=0&&await frist(laden(a,pfad()+offen+'-zu.mp4'),4000))await frist(spielen(a,b),2500);
      ok=await auf&&await frist(spielen(b,a),3500)}
    await zeigen(z);offen=z;a.classList.remove('an');
    if(ok){await new Promise(k=>requestAnimationFrame(()=>requestAnimationFrame(k)));b.classList.remove('an')}else{b.classList.remove('an');if(!ruhig.matches)bild.animate([{opacity:.35},{opacity:1}],{duration:320,easing:'ease-out'})}}
  phasen.forEach((p,k)=>p.hidden=k!==offen);requestAnimationFrame(()=>requestAnimationFrame(()=>B.classList.remove('laeuft')));laeuft=false;
  if(schmal.matches){await vorrat((offen+1)%7);for(let i=0;i<7;i++)await vorrat(i)}};
const oeffnen=i=>{if(i<0||i>6||i===wunsch)return;wunsch=i;griffe.forEach((g,k)=>g.setAttribute('aria-expanded',k===i));zahl.textContent=i;zurueck.disabled=i===0;weiter.disabled=i===6;return los()};
griffe.forEach((g,i)=>{g.style.setProperty('--n',i);g.addEventListener('click',()=>oeffnen(i));g.addEventListener('pointerenter',()=>vorrat(i));g.addEventListener('focus',()=>vorrat(i))});
zurueck.addEventListener('click',()=>oeffnen(wunsch-1));weiter.addEventListener('click',()=>oeffnen(wunsch+1));
// Wischen auf dem Bild blättert weiter
let x0,y0;raum.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
raum.addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(schmal.matches&&Math.abs(dx)>45&&Math.abs(dx)>2*Math.abs(dy))oeffnen(wunsch+(dx<0?1:-1))},{passive:true});
// Handy: alle Bände stehen im Regal. Kommt es ins Bild, öffnet sich der erste von selbst, danach läuft ein Licht über die Rücken
if(offen<0){phasen.forEach(p=>p.hidden=true);griffe.forEach(g=>g.setAttribute('aria-expanded',false));
  new IntersectionObserver(([e],o)=>{if(!e.isIntersecting)return;o.disconnect();vorrat(0)},{rootMargin:'900px'}).observe(raum);
  new IntersectionObserver(async([e],o)=>{if(!e.isIntersecting)return;o.disconnect();if(wunsch>=0)return;await frist(oeffnen(0)||0,2600);B.classList.add('wink')},{threshold:.5}).observe(raum.parentNode)}
schmal.addEventListener('change',()=>{if(offen<0&&!schmal.matches)oeffnen(START);else zeigen(offen);legen()});
addEventListener('resize',legen);legen();document.fonts?.ready.then(legen)}
