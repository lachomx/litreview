{
const START=3,Q=[[[[57.954, 31.169], [70.519, 29.233], [69.962, 74.776], [57.73, 78.244]], [[74.47, 29.312], [88.214, 31.796], [87.128, 79.364], [73.804, 74.917]]], [[[57.965, 28.768], [70.547, 26.913], [69.962, 74.776], [57.73, 78.244]], [[74.504, 26.988], [88.269, 29.368], [87.128, 79.364], [73.804, 74.917]]], [[[57.958, 30.21], [70.53, 28.306], [69.962, 74.776], [57.73, 78.244]], [[74.483, 28.383], [88.236, 30.826], [87.128, 79.364], [73.804, 74.917]]], [[[57.97, 27.806], [70.559, 25.982], [69.962, 74.776], [57.73, 78.244]], [[74.517, 26.056], [88.292, 28.396], [87.128, 79.364], [73.804, 74.917]]], [[[57.952, 31.649], [70.513, 29.697], [69.962, 74.776], [57.73, 78.244]], [[74.463, 29.776], [88.203, 32.28], [87.128, 79.364], [73.804, 74.917]]], [[[57.963, 29.249], [70.542, 27.377], [69.962, 74.776], [57.73, 78.244]], [[74.497, 27.453], [88.258, 29.854], [87.128, 79.364], [73.804, 74.917]]], [[[57.956, 30.69], [70.525, 28.77], [69.962, 74.776], [57.73, 78.244]], [[74.477, 28.848], [88.225, 31.311], [87.128, 79.364], [73.804, 74.917]]]];
const S=[0,1,2,3,4,5,6].map(i=>`img/regal/phase-${i}.webp`),F=S.map(p=>p.replace("webp","mp4"));

// Regal: Klick zieht den Band heraus (Film), danach liegt der Text perspektivisch auf den Buchseiten
const B=document.querySelector('.baende'),bilder=[...B.querySelectorAll('.raum>img')],film=B.querySelector('video'),griffe=[...B.querySelectorAll('.griff')],phasen=[...B.querySelectorAll('.phase')],halter=B.querySelector('.phasen'),raeume=[...B.querySelectorAll('.raum')];
const schmal=matchMedia('(max-width:1079px)'),handy=matchMedia('(max-width:699px)'),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
let auf=START,lauf=0;
// Rechteck w x h auf Viereck q abbilden
const matrix=(w,h,q)=>{const [[a,b],[c,d],[e,f],[g,i]]=q,x1=c-e,x2=g-e,x3=a-c+e-g,y1=d-f,y2=i-f,y3=b-d+f-i,n=x1*y2-x2*y1,k=(x3*y2-x2*y3)/n,l=(x1*y3-x3*y1)/n;
  return 'matrix3d('+[(c-a+k*c)/w,(d-b+k*d)/w,0,k/w,(g-a+l*g)/h,(i-b+l*i)/h,0,l/h,0,0,1,0,a,b,0,1].join()+')'};
const legen=()=>{const raum=raeume[schmal.matches?1:0];if(halter.parentNode!==raum)raum.append(halter);
  const W=raum.offsetWidth,H=raum.offsetHeight,px=q=>q.map(([x,y])=>[x*W/100,y*H/100]);
  const setz=(el,q)=>{if(!q){el.style.cssText='';return}q=px(q);const w0=(q[1][0]-q[0][0]+q[2][0]-q[3][0])/2,h0=(q[3][1]-q[0][1]+q[2][1]-q[1][1])/2,m=Math.max(1,Math.min(1.25,285/w0)),z=w0>360?w0/330:1,w=w0*m/z,h=h0*m/z;el.style.cssText='width:'+w+'px;height:'+h+'px;transform:'+matrix(w,h,q)};
  phasen.forEach((p,i)=>{const [l,r]=p.children;p.classList.toggle('eine',handy.matches);if(handy.matches){setz(p,Q[i][1]);setz(l);setz(r)}else{setz(p);setz(l,Q[i][0]);setz(r,Q[i][1])}})};
const stand=i=>{bilder.forEach(b=>b.src=S[i]);return bilder[0].decode().catch(()=>{})};
// Bild und Film erst laden, wenn jemand auf ein Buch zeigt
const geholt=new Set(),filme=[];
// Film ganz laden und aus dem Speicher abspielen: unabhängig von Teilabrufen (Range), die Cloudflare Pages nicht liefert
const filmHolen=i=>filme[i]||(filme[i]=fetch(F[i]).then(a=>{if(!a.ok)throw 0;return a.blob()}).then(b=>URL.createObjectURL(b)).catch(()=>{filme[i]=null;return null}));
const holen=i=>{if(geholt.has(i))return;geholt.add(i);new Image().src=S[i];if(!schmal.matches&&!ruhig.matches)filmHolen(i)};
const spielen=(i,n)=>new Promise(fertig=>{const uhr=setTimeout(fertig,3000),ende=()=>{clearTimeout(uhr);fertig()};film.onended=ende;film.onerror=ende;film.oncanplay=()=>{film.oncanplay=null;if(n!==lauf)return;film.classList.add('an');film.play().catch(ende)};filmHolen(i).then(u=>{if(n!==lauf||!u)return ende();film.src=u;film.load()})});
const oeffnen=async i=>{if(i===auf)return;auf=i;const n=++lauf;griffe.forEach((g,k)=>g.setAttribute('aria-expanded',k===i));B.classList.add('laeuft');
  if(!schmal.matches&&!ruhig.matches)await spielen(i,n);if(n!==lauf)return;
  await stand(i);if(n!==lauf)return;film.classList.remove('an');phasen.forEach((p,k)=>p.hidden=k!==i);requestAnimationFrame(()=>B.classList.remove('laeuft'))};
griffe.forEach((g,i)=>{g.addEventListener('click',()=>oeffnen(i));g.addEventListener('pointerenter',()=>holen(i));g.addEventListener('focus',()=>holen(i))});
addEventListener('resize',legen);legen()}
