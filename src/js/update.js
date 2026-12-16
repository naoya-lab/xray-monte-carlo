function setUpdateStatus(t){$("updateStatus").textContent=t;}
function applyUpdate(){
 if(!pendingVersion)return;
 if(active){setUpdateStatus("新バージョン "+pendingVersion+"：計算終了後に更新可能");return;}
 if(job&&job.done>0){setUpdateStatus("新バージョン "+pendingVersion+"：結果を保存後、アプリ更新を押してください");return;}
 if(!storageOK){setUpdateStatus("設定保存に失敗しました。手動更新前に設定を控えてください");return;}
 reloadLatest();
}
function reloadLatest(){
 saveSettings();
 if(!storageOK){setUpdateStatus("設定を保存できないため更新を中止しました");return;}
 let url=new URL("./index.html",location.href);url.searchParams.set("update",Date.now().toString());location.replace(url.href);
}
async function checkUpdate(manual=false){
 if(checking)return;checking=true;
 try{
 let url=new URL("./index.html",location.href);url.searchParams.set("version-check",Date.now().toString());
 let res=await fetch(url,{cache:"no-store"});if(!res.ok)throw Error("HTTP "+res.status);
 let doc=new DOMParser().parseFromString(await res.text(),"text/html");
 let v=doc.querySelector('meta[name="app-version"]')?.content;
 if(!v||!/^\d+\.\d+(\.\d+)?$/.test(v))throw Error("version");
 pendingVersion=v===APP_VERSION?null:v;
 if(navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{});
 if(!pendingVersion){setUpdateStatus("最新版 v"+APP_VERSION);if(manual&&!active&&(!job||!job.done))reloadLatest();return;}
 if(active){setUpdateStatus("新バージョン "+v+"：計算終了後に更新可能");return;}
 if(manual){if(job&&job.done>0&&!confirm("計算結果は消えます。CSV保存済みですか？ 更新しますか？"))return;reloadLatest();}
 else applyUpdate();
 }catch(e){setUpdateStatus("更新確認できません（通信状態を確認）");}finally{checking=false;}
}
$("updateApp").onclick=()=>{if(active){setUpdateStatus("計算中は更新できません");return;}checkUpdate(true);};
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(()=>{});
window.addEventListener("pageshow",()=>checkUpdate());
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkUpdate();});
setInterval(()=>{if(!document.hidden)checkUpdate();},60000);
