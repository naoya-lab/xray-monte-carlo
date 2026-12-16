function roiMeasure(j,r){
 let N=j.detN,dx=j.dw/N,dy=j.dh/N,rad=r.d/20,factor=doseFactor(j),n=0,mean=[0,0,0,0],m2=[0,0,0,0];
 let x0=Math.max(0,Math.floor((r.x-rad+j.dw/2)/dx)),x1=Math.min(N-1,Math.floor((r.x+rad+j.dw/2)/dx)),y0=Math.max(0,Math.floor((r.y-rad+j.dh/2)/dy)),y1=Math.min(N-1,Math.floor((r.y+rad+j.dh/2)/dy));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let px=(x+.5)*dx-j.dw/2,py=(y+.5)*dy-j.dh/2;if((px-r.x)**2+(py-r.y)**2>rad*rad)continue;let i=y*N+x,p=primaryValue(j,i,true)*factor,s=j.ks[i]*factor,v=[p,s,p+s,p*j.tp+s*j.ts];n++;for(let k=0;k<4;k++){let d=v[k]-mean[k];mean[k]+=d/n;m2[k]+=d*(v[k]-mean[k]);}}
 return {n,mean:n?mean:mean.map(()=>null),sd:m2.map(v=>n>1?Math.sqrt(Math.max(0,v/(n-1))):null),sf:n&&mean[2]>0?100*mean[1]/mean[2]:null,sfg:n&&mean[3]>0?100*mean[1]*j.ts/mean[3]:null};
}

function cnrMetrics(a,b){return a.mean.map((v,k)=>{let bg=b.mean[k],sd=b.sd[k],ok=a.n>0&&b.n>0&&Number.isFinite(v)&&Number.isFinite(bg);return {contrast:ok&&bg>0?100*(bg-v)/bg:null,cnr:ok&&b.n>1&&Number.isFinite(sd)&&sd>0?Math.abs(v-bg)/sd:null};});}
// 1 keV = 1.602176634e-16 J; cm²/g and µGy conversion.
function realPhotonScale(j){return j.refK>0&&j.inc>0?j.refK*(j.refD/j.sid)**2*j.fw*j.fh/(1.602176634e-7*j.inc):0;}
function poissonSample(lambda,r){if(!(lambda>0))return 0;if(lambda<30){let limit=Math.exp(-lambda),p=1,k=0;do{k++;p*=r();}while(p>limit);return k-1;}let z=Math.sqrt(-2*Math.log(Math.max(Number.MIN_VALUE,r())))*Math.cos(2*Math.PI*r());return Math.max(0,Math.round(lambda+Math.sqrt(lambda)*z));}
function quantumMap(j,map,eff,seed,noisy){let scale=realPhotonScale(j)*eff,r=rng(seed),a=new Float64Array(j.detN*j.detN);for(let i=0;i<a.length;i++){let p=primaryValue(j,i,false)*scale,s=j.s[i]*scale;if(map==="g"){p*=j.tp;s*=j.ts;}let v=map==="p"?p:map==="s"?s:p+s;a[i]=noisy?poissonSample(v,r):v;}return a;}
function fpdMoments(j,i,map,eff){let scale=realPhotonScale(j)*eff,p=map==="s"?0:map==="g"?j.tp:1,s=map==="p"?0:map==="g"?j.ts:1;return [scale*(p*(j.hybrid?j.ae[i]*j.done:j.pe[i])+s*j.se[i]),scale*(p*(j.hybrid?j.ae2[i]*j.done:j.pe2[i])+s*j.se2[i])];}
function gaussianKernel(s){if(!(s>0))return [1];let r=Math.min(64,Math.ceil(4*s)),k=Array.from({length:2*r+1},(_,i)=>Math.exp(-.5*((i-r)/s)**2)),sum=k.reduce((a,b)=>a+b,0);return k.map(v=>v/sum);}
function blurAxis(a,N,k,vertical){if(k.length===1)return a;let b=new Float64Array(a.length),r=(k.length-1)/2;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(let t=-r;t<=r;t++){let xx=vertical?x:x+t,yy=vertical?y+t:y;if(xx>=0&&xx<N&&yy>=0&&yy<N)v+=a[yy*N+xx]*k[t+r];}b[y*N+x]=v;}return b;}
function blurParams(j,f){let dx=j.dw*10/j.detN,dy=j.dh*10/j.detN,s=Math.sqrt(Math.log(2))/(Math.SQRT2*Math.PI*f);return {dx,dy,s,sx:Math.sqrt(Math.max(0,s*s-dx*dx/12))/dx,sy:Math.sqrt(Math.max(0,s*s-dy*dy/12))/dy};}
function blurFPD(a,j,f){if(!(f>=.1&&f<=20))return a;let p=blurParams(j,f);return blurAxis(blurAxis(a,j.detN,gaussianKernel(p.sx),false),j.detN,gaussianKernel(p.sy),true);}
function mtfCross(f,v){if(!Array.isArray(f)||!Array.isArray(v)||f.length!==v.length)return null;for(let i=1;i<f.length;i++)if(v[i-1]>=.5&&v[i]<=.5&&v[i-1]>v[i])return f[i-1]+(f[i]-f[i-1])*(v[i-1]-.5)/(v[i-1]-v[i]);return null;}
function blurKey(){return [$("blurMode").value,$("mtf50").value].join(":");}
function fpdMap(j,map,eff,seed,noisy,gain){let r=rng(seed),a=new Float64Array(j.detN*j.detN);for(let i=0;i<a.length;i++){let [m,v]=fpdMoments(j,i,map,eff),x=m;if(noisy&&m>0&&v>0){let lambda=m*m/v;x=poissonSample(lambda,r)*v/m;}a[i]=x*gain;}return a;}