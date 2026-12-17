// 個人聖櫃階段 BM（2026-12-17）：觸發實跑與十度週期運轉執行
// BM 計畫：任一觸發依 BL executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十度週期存證封存層（包覆 BL）：十度週期封存計畫唯讀、確認書後
// 人類封印十度週期存證、封印後才匯出十度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBLSnapshot } from "./personal-vault-stage-bl.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBM{
 #bl;#now;#ledger=[];#seq=0;#tenthSeal=null;#tenthPackage=null;
 constructor({stageBL,now=()=>new Date()}={}){
  if(!stageBL)throw new Error("須注入 PersonalVaultStageBL");
  this.#bl=stageBL;this.#now=now;
  // 全鏈透傳 BL：原型方法/getter 與 BL 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BM 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBM.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBL)),...Object.getOwnPropertyNames(stageBL)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBL,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBL),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBL[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.tenthArchivePlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBL[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get tenthSealed(){return this.#tenthSeal!==null;}
 get tenthPackageExported(){return this.#tenthPackage!==null;}
 tenthArchivePlan(opts={}){const p=this.#bl.tenthOpsPlan(opts);
  return{...p,stage:"BM",tenthSealed:this.tenthSealed,tenthPackageExported:this.tenthPackageExported,canSealTenthArchive:!!p.tenthCertificateIssued&&!this.tenthSealed,canExportTenthPackage:this.tenthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#tenthPackage?"十度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.tenthSealed?"匯出十度週期存證包（核對封印雜湊）":p.tenthCertificateIssued?"人類封印十度週期存證":p.next};}
 tenthOpsPlan(opts={}){return this.tenthArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bl.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 sealTenthArchive(actor){if(!isHuman(actor))throw new Error("十度週期存證封印只准人類（fail-closed）");
  if(this.#tenthSeal)return{...clone(this.#tenthSeal),idempotent:true};
  if(!this.#bl.tenthOpsPlan().tenthCertificateIssued)throw new Error("十度週期確認書未產出，不可封印十度週期存證（fail-closed）");
  const archive={stage:"BM",tenthWeeklyRuns:this.#bl.status().tenthWeeklyRuns,tenthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#tenthSeal={status:"tenth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#tenthSeal.sealHash=hashOf(this.#tenthSeal);
  this.#log(actor,"seal-tenth-archive",{result:"sealed",sealHash:this.#tenthSeal.sealHash,archiveHash:this.#tenthSeal.archiveHash});
  return clone(this.#tenthSeal);}
 exportTenthEvidencePackage(actor){if(!isHuman(actor))throw new Error("十度週期存證包匯出只准人類（fail-closed）");
  if(!this.#tenthSeal)throw new Error("十度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#tenthPackage)return{...clone(this.#tenthPackage),idempotent:true};
  this.#tenthPackage={status:"tenth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#tenthSeal.archiveHash,sealHash:this.#tenthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#tenthPackage.packageHash=hashOf(this.#tenthPackage);
  if(this.#tenthPackage.archiveHash!==this.#tenthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-tenth-evidence",{result:"exported",packageHash:this.#tenthPackage.packageHash});
  return clone(this.#tenthPackage);}
 status(){const a=this.#bl.status();return{...a,stage:"BM",tenthSealed:this.tenthSealed,tenthPackageExported:this.tenthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BM",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBMSnapshot(snap);return snap;}
}
export function validateStageBMSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BM")throw new Error("快照 stage 須為 BM");
 for(const f of["tenthCycleStarted","tenthReviewed","tenthCertificateIssued","tenthSealed","tenthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.tenthPackageExported&&!snap.status.tenthSealed)throw new Error("快照不一致：已匯出十度週期存證包但未封印");
 if(snap.status.tenthSealed&&!snap.status.tenthCertificateIssued)throw new Error("快照不一致：已封印十度週期存證但未產確認書");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBLSnapshot({...snap,stage:"BL",status:{...snap.status,stage:"BL"}});
 return{...base,tenthSealed:snap.status.tenthSealed,tenthPackageExported:snap.status.tenthPackageExported,ledgerCount:snap.ledger?.length??0};}
