const APP_VERSION=document.querySelector('meta[name="app-version"]').content;
const SAVE_KEY="xray-mc-settings-v1";
const settingIds=["model","kv","mono","sid","depth","oid","fw","fh","n","seed","tp","ts","dw","dh","map","detN","quantity","refK","refD","calMode","mas","filtration","baseOutput","windowMode","winLow","winHigh","invert","transport","roiDiameter","qEff","fpdGain","fpdMaterial","seThickness","csiThickness","csiDensity","blurMode","mtf50","nativePitch","bsf"];
const layerKeys=["material","th","lw","lh","rho","za","coef","insert","iw","ih","it","iz","ir"];
let storageOK=true,restoring=false,pendingVersion=null,checking=false;
function saveSettings(){
 if(restoring)return;
 try{
 const fields=Object.fromEntries(settingIds.map(k=>[k,$(k).value]));
 const layers=[...document.querySelectorAll(".layer")].map(el=>Object.fromEntries(layerKeys.map(k=>{let v=el.querySelector("."+k);return [k,v.type==="checkbox"?v.checked:v.value]})));
 localStorage.setItem(SAVE_KEY,JSON.stringify({fields,layers,signals:[...document.querySelectorAll(".signal")].map(el=>Object.fromEntries(signalKeys.map(k=>[k,el.querySelector("."+k).value])))}));storageOK=true;
 }catch(e){storageOK=false;}
}
function restoreSettings(){
 restoring=true;
 try{let data=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");if(!data)return;
 let fields=data.fields||{};
 if(fields.model&&[...$("model").options].some(o=>o.value===fields.model))$("model").value=fields.model;
 $("model").onchange();
 if(Array.isArray(data.layers)&&data.layers.length<=100){
 $("layers").replaceChildren();
 for(let l of data.layers){
 let type=Object.hasOwn(materials,l.material)?l.material:"pmma";
 addLayer(type,Number(l.th)>0?Number(l.th):1,!!l.insert);
 let el=$("layers").lastElementChild;
 for(let k of layerKeys){let v=el.querySelector("."+k);if(k!=="material"&&Object.hasOwn(l,k)){if(v.type==="checkbox")v.checked=!!l[k];else v.value=String(l[k]);}}
 el.querySelector(".insert").onchange();
 }}
 for(let k of settingIds){if(k!=="model"&&Object.hasOwn(fields,k))$(k).value=String(fields[k]);}
 if($("model").value==="stack")total();
 if(Array.isArray(data.signals)){ $("signals").replaceChildren();for(let g of data.signals)addSignal(g); }preview();
 }catch(e){storageOK=false;}finally{restoring=false;}
}
restoreSettings();
$("bsf").addEventListener("input",showPatientDose);showPatientDose();
$("patientDoseCSV").onclick=()=>{if(!job)return alert("先に計算してください");let d=patientDose(job,+$("bsf").value);if(d.ki===null)return alert("絶対線量を校正してください");let rows=["ssd_cm,field_area_cm2,incident_air_kerma_uGy,bsf,entrance_surface_air_kerma_uGy,kap_Gy_cm2,calibration",[d.ssd,d.area,d.ki,d.bsf??"",d.esak??"",d.kap,job.estimated?"estimated":"input"].join(",")];let a=document.createElement("a");a.href=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"}));a.download="patient-entrance-dose.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);};