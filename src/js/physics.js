
const $=id=>document.getElementById(id),es=[10,15,20,30,40,50,60,80,100,150],water=[5.329,1.673,.8096,.3756,.2683,.2269,.2059,.1837,.1707,.1505],bone=[28.51,9.032,4.001,1.331,.6655,.4242,.3148,.2229,.1855,.148];let job=null,active=false;
function interp(e,a){let i=0;while(i<es.length-2&&e>es[i+1])i++;let f=Math.log(e/es[i])/Math.log(es[i+1]/es[i]);return Math.exp(Math.log(a[i])+f*Math.log(a[i+1]/a[i]));}
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function kn(e,c){let q=1/(1+e/511*(1-c));return q*q*(q+1/q-1+c*c);}
const knTable=Array.from({length:151},(_,e)=>{let sum=0;for(let i=0;i<64;i++)sum+=kn(e,-1+(i+.5)/32);return Math.PI*7.94079e-26*sum/32*6.02214076e23;});
function mat(x,y,z,j){if(j.model==="stack"){let k=j.layers.findIndex(l=>z>=l.z0&&z<l.z1&&Math.abs(x)<=l.w/2&&Math.abs(y)<=l.h/2);if(k<0)return 0;let l=j.layers[k];for(let g of (j.signals||[])){if(z>=g.z0&&z<g.z1&&(x-g.x)**2+(y-g.y)**2<=g.r*g.r)return g.index+4;}if(l.insert&&z>=l.insert.z0&&z<l.insert.z1&&Math.abs(x)<=l.insert.w/2&&Math.abs(y)<=l.insert.h/2)return l.insert.index+4;return k+4;}let u=x/j.a,v=(z-j.center)/j.b,w=y/j.h;if(j.model==='water')return Math.abs(u)<=1&&Math.abs(v)<=1&&Math.abs(w)<=1?1:0;if(u*u+v*v>1||Math.abs(w)>1)return 0;if(u*u+(v+.76)**2<.045||u*u+(v-.82)**2<.012)return 3;let r=Math.hypot(u,v);if(r>.81&&r<.93&&Math.abs(Math.sin(y*1.6))<.38)return 3;if((u-.43)**2/.32**2+v*v/.72**2<1||(u+.43)**2/.32**2+v*v/.72**2<1){if(!((u-.12)**2/.30**2+(v-.18)**2/.48**2<1&&Math.abs(w)<.65))return 2;}return 1;}
function exit(p,d,j){let t=Infinity;for(let k=0;k<3;k++){if(d[k]>1e-12)t=Math.min(t,(j.hi[k]-p[k])/d[k]);else if(d[k]<-1e-12)t=Math.min(t,(j.lo[k]-p[k])/d[k]);}return Math.max(0,t);}
function enter(p,d,j){let a=0,b=Infinity;for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-12){if(p[k]<j.lo[k]||p[k]>j.hi[k])return null;continue;}let t=(j.lo[k]-p[k])/d[k],u=(j.hi[k]-p[k])/d[k];a=Math.max(a,Math.min(t,u));b=Math.min(b,Math.max(t,u));}return b>a?a:null;}
function energy(j){if(j.mono)return j.mono;let u=j.r()*j.cdf.at(-1);let i=j.cdf.findIndex(v=>v>=u);return 10+i;}
const airEn=[4.742,1.334,.5389,.1537,.06833,.04098,.03041,.02407,.02325,.02496];
function kermaWeight(e,cos){return e*interp(e,airEn)/Math.max(cos,1e-12);}
function patientDose(j,bsf){let ssd=j.lo[2],area=j.fw*j.fh*(ssd/j.sid)**2,valid=j.refK>0&&ssd>0&&j.refD>0,ki=valid?j.refK*(j.refD/ssd)**2:null,kap=valid?ki*area/1e6:null;return {ssd,area,ki,kap,bsf:bsf>=1&&bsf<=5?bsf:null,esak:valid&&bsf>=1&&bsf<=5?ki*bsf:null};}
function showPatientDose(){let el=$("patientDose");if(!job){el.textContent="計算開始後に表示します。";return;}let d=patientDose(job,+$("bsf").value),fmt=x=>x===null?"未設定":x.toPrecision(5);el.textContent=["焦点–入射面距離: "+fmt(d.ssd)+" cm","入射面照射野: "+fmt(d.area)+" cm²","入射空気カーマ Ki: "+fmt(d.ki)+" µGy","入射表面空気カーマ Ke: "+fmt(d.esak)+" µGy","BSF: "+fmt(d.bsf),"KAP / DAP: "+fmt(d.kap)+" Gy·cm²",job.estimated?"線量校正：簡易推定（未校正）":"線量校正：実測入力（0の場合は絶対値なし）","現在の計算条件に基づく値。グリッド透過率は入射線量に影響しません。"].join("\n");}
function doseFactor(j){return j.inc>0?j.fw*j.fh/(j.dw*j.dh)*j.detN*j.detN/j.inc*(j.refK>0?j.refK*(j.refD/j.sid)**2:1):0;}
const alMu=[26.23,7.955,3.441,1.128,.5685,.3681,.2778,.2018,.1704,.1378];
function spectrumWeight(e,kv,fil){return Math.max(0,(kv-e)/e)*Math.exp(-interp(e,alMu)*2.699*fil/10);}
function spectrumKerma(kv,fil){let a=0;for(let e=10;e<=kv;e++)a+=spectrumWeight(e,kv,fil)*e*interp(e,airEn);return a;}
function estimateOutput(kv,fil,base){return base*(kv/70)**2*spectrumKerma(kv,fil)/spectrumKerma(kv,3);}
function history(j){let r=j.r,e=energy(j),x=(r()-.5)*j.fw,y=(r()-.5)*j.fh,d=[x,y,j.sid],norm=Math.hypot(...d);d=d.map(v=>v/norm);j.inc+=kermaWeight(e,d[2]);let p=[0,0,0],sc=false,trace=j.done<120,tt=enter(p,d,j);function go(t){let q=p.map((v,i)=>v+d[i]*t);if(trace)j.lines.push([p,q,sc]);p=q;}if(tt!==null){go(tt+1e-8);for(let step=0;step<20000;step++){if(e<10){j.cut++;return;}let mw=interp(e,water),mb=interp(e,bone)*1.92,coeff=j.media.map(l=>interp(e,l.coeff)*l.rho),maj=j.model==="stack"?Math.max(...coeff):Math.max(mw,mb),l=-Math.log(Math.max(1e-15,r()))/maj,b=exit(p,d,j);if(l>=b){go(b);break;}go(l);let m=mat(...p,j),mu=m>=4?coeff[m-4]:m===3?mb:m===2?mw*.3:m===1?mw:0;if(r()*maj>=mu){if(step===19999){j.cut++;return;}continue;}let dens=m>=4?j.media[m-4].rho:m===3?1.92:m===2?.3:1,comp=knTable[Math.min(150,Math.round(e))]*(m>=4?j.media[m-4].za:m===3?.51478:.55508)*dens;if(r()*mu>=Math.min(mu,comp)){j.abs++;return;}sc=true;let c;do{c=2*r()-1;}while(r()*2>kn(e,c));let ph=2*Math.PI*r(),s=Math.sqrt(1-c*c),u=Math.abs(d[2])<.9?[-d[1],d[0],0]:[0,-d[2],d[1]],un=Math.hypot(...u);u=u.map(v=>v/un);let v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];d=d.map((a,i)=>a*c+s*(u[i]*Math.cos(ph)+v[i]*Math.sin(ph)));e/=1+e/511*(1-c);if(step===19999){j.cut++;return;}}}let t=(j.sid-p[2])/d[2];if(d[2]>0&&p[2]<=j.sid+1e-8){go(Math.max(0,t));let N=j.detN,ix=Math.floor((p[0]/j.dw+.5)*N),iy=Math.floor((p[1]/j.dh+.5)*N);if(ix>=0&&ix<N&&iy>=0&&iy<N){(sc?j.s:j.p)[iy*N+ix]++;(sc?j.ks:j.kp)[iy*N+ix]+=kermaWeight(e,d[2]);let response=detectorResponse(j,e,d[2]);(sc?j.se:j.pe)[iy*N+ix]+=response[0];(sc?j.se2:j.pe2)[iy*N+ix]+=response[1];return;}}j.escape++;}

function rayLengths(j,x,y){
 const dx=x/j.sid,dy=y/j.sid,stretch=Math.hypot(dx,dy,1),cuts=[j.lo[2],j.hi[2]];
 function cut(z){if(z>j.lo[2]&&z<j.hi[2])cuts.push(z);}
 function box(z0,z1,w,h){cut(z0);cut(z1);if(dx){cut(-w/2/dx);cut(w/2/dx);}if(dy){cut(-h/2/dy);cut(h/2/dy);}}
 if(j.model==="water")box(j.lo[2],j.hi[2],2*j.a,2*j.h);
 else {for(let l of j.layers){box(l.z0,l.z1,l.w,l.h);if(l.insert){let g=l.insert;box(g.z0,g.z1,g.w,g.h);}}
 for(let g of j.signals){cut(g.z0);cut(g.z1);let A=dx*dx+dy*dy,B=-2*(dx*g.x+dy*g.y),C=g.x*g.x+g.y*g.y-g.r*g.r,D=B*B-4*A*C;if(A>0&&D>=0){cut((-B-Math.sqrt(D))/(2*A));cut((-B+Math.sqrt(D))/(2*A));}}}
 cuts.sort((a,b)=>a-b);let lengths=new Map();
 for(let i=1;i<cuts.length;i++){let a=cuts[i-1],b=cuts[i];if(b-a<1e-10)continue;let z=(a+b)/2,m=mat(dx*z,dy*z,z,j);if(m)lengths.set(m,(lengths.get(m)||0)+(b-a)*stretch);}
 return lengths;
}