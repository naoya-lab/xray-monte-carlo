function preparePrimary(j){
 let energies=j.mono?[{e:j.mono,p:1}]:j.cdf.map((v,i)=>({e:10+i,p:(v-(i?j.cdf[i-1]:0))/j.cdf.at(-1)})).filter(v=>v.p>0);
 j.spectrum=energies.map(({e,p})=>({e,p,k:e*interp(e,airEn),mu:[0,interp(e,water),.3*interp(e,water),1.92*interp(e,bone),...j.media.map(l=>interp(e,l.coeff)*l.rho)]}));
 j.ap=new Float64Array(j.detN*j.detN);j.ak=new Float64Array(j.detN*j.detN);j.ae=new Float64Array(j.detN*j.detN);j.ae2=new Float64Array(j.detN*j.detN);j.primaryDone=0;
}
function primaryPixel(j,i){
 let N=j.detN,w=j.dw/N,h=j.dh/N,x0=(i%N)*w-j.dw/2,y0=Math.floor(i/N)*h-j.dh/2;
 let l=Math.max(x0,-j.fw/2),r=Math.min(x0+w,j.fw/2),t=Math.max(y0,-j.fh/2),b=Math.min(y0+h,j.fh/2);
 if(r<=l||b<=t)return;
 let samples=2,weight=(r-l)*(b-t)/(j.fw*j.fh*samples*samples),p=0,k=0,ee=0,ee2=0,de=0,de2=0;
 for(let a=0;a<samples;a++)for(let q=0;q<samples;q++){let x=l+(a+.5)*(r-l)/samples,y=t+(q+.5)*(b-t)/samples,lengths=[...rayLengths(j,x,y)],stretch=Math.hypot(x/j.sid,y/j.sid,1);
 for(let sp of j.spectrum){let tau=0;for(let [m,len] of lengths)tau+=sp.mu[m]*len;let v=sp.p*Math.exp(-tau)*weight;p+=v;k+=v*sp.k*stretch;ee+=v*sp.e;ee2+=v*sp.e*sp.e;if(j.fpdMaterial!=="ideal"){let [m,m2]=detectorResponse(j,sp.e,1/stretch);de+=v*m;de2+=v*m2;}}}
 j.ap[i]=p;j.ak[i]=k;j.ae[i]=j.fpdMaterial==="ideal"?ee:de;j.ae2[i]=j.fpdMaterial==="ideal"?ee2:de2;
}
function primaryValue(j,i,dose){return j.hybrid?(dose?j.ak[i]:j.ap[i])*j.done:(dose?j.kp[i]:j.p[i]);}

