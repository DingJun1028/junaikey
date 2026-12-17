// 個人聖櫃階段 BW（2026-12-18）：觸發實跑與十二度週期運轉執行
// BW 計畫：任一觸發依 BV executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十二度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十二度週期存證封存層（包覆 BV）：十二度週期封存計畫唯讀、確認書後
// 人類封印十二度週期存證、封印後才匯出十二度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBVSnapshot } from "./personal-vault-stage-bv.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBW{
 #bv;#now;#ledger=[];#seq=0;#twelfthSeal=null;#twelfthPackage=null;
 constructor({stageBV,now=()=>new Date()}={}){
  if(!stageBV)throw new Error("須注入 PersonalVaultStageBV");
  this.#bv=stageBV;this.#now=now;
  // 全鏈透傳 BV：原型方法/getter 與 BV 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BW 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBW.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBV)),...Object.getOwnPropertyNames(stageBV)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBV,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBV),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBV[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.twelfthArchivePlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBV[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get twelfthSealed(){return this.#twelfthSeal!==null;}
 get twelfthPackageExported(){return this.#twelfthPackage!==null;}
 twelfthArchivePlan(opts={}){const p=this.#bv.twelfthOpsPlan(opts);
  return{...p,stage:"BW",twelfthSealed:this.twelfthSealed,twelfthPackageExported:this.twelfthPackageExported,canSealTwelfthArchive:!!p.twelfthCertificateIssued&&!this.twelfthSealed,canExportTwelfthPackage:this.twelfthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#twelfthPackage?"十二度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.twelfthSealed?"匯出十二度週期存證包（核對封印雜湊）":p.twelfthCertificateIssued?"人類封印十二度週期存證":p.next};}
 twelfthOpsPlan(opts={}){return this.twelfthArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bv.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 sealTwelfthArchive(actor){if(!isHuman(actor))throw new Error("十二度週期存證封印只准人類（fail-closed）");
  if(this.#twelfthSeal)return{...clone(this.#twelfthSeal),idempotent:true};
  if(!this.#bv.twelfthOpsPlan().twelfthCertificateIssued)throw new Error("十二度週期確認書未產出，不可封印十二度週期存證（fail-closed）");
  const archive={stage:"BW",twelfthWeeklyRuns:this.#bv.status().twelfthWeeklyRuns,twelfthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#twelfthSeal={status:"twelfth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#twelfthSeal.sealHash=hashOf(this.#twelfthSeal);
  this.#log(actor,"seal-twelfth-archive",{result:"sealed",sealHash:this.#twelfthSeal.sealHash,archiveHash:this.#twelfthSeal.archiveHash});
  return clone(this.#twelfthSeal);}
 exportTwelfthEvidencePackage(actor){if(!isHuman(actor))throw new Error("十二度週期存證包匯出只准人類（fail-closed）");
  if(!this.#twelfthSeal)throw new Error("十二度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#twelfthPackage)return{...clone(this.#twelfthPackage),idempotent:true};
  this.#twelfthPackage={status:"twelfth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#twelfthSeal.archiveHash,sealHash:this.#twelfthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#twelfthPackage.packageHash=hashOf(this.#twelfthPackage);
  if(this.#twelfthPackage.archiveHash!==this.#twelfthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-twelfth-evidence",{result:"exported",packageHash:this.#twelfthPackage.packageHash});
  return clone(this.#twelfthPackage);}
 status(){const a=this.#bv.status();return{...a,stage:"BW",twelfthSealed:this.twelfthSealed,twelfthPackageExported:this.twelfthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BW",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBWSnapshot(snap);return snap;}
}
export function validateStageBWSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BW")throw new Error("快照 stage 須為 BW");
 for(const f of["eleventhCycleStarted","eleventhReviewed","eleventhCertificateIssued","eleventhSealed","eleventhPackageExported","eleventhDelivered","eleventhDeliveryVerified","eleventhRetentionReviewed","eleventhCloseoutRecorded","eleventhDispositionExecuted","eleventhDisposalApproved","twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.twelfthPackageExported&&!snap.status.twelfthSealed)throw new Error("快照不一致：已匯出十二度週期存證包但未封印");
 if(snap.status.twelfthSealed&&!snap.status.twelfthCertificateIssued)throw new Error("快照不一致：已封印十二度週期存證但未產確認書");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBVSnapshot({...snap,stage:"BV",status:{...snap.status,stage:"BV"}});
 return{...base,twelfthSealed:snap.status.twelfthSealed,twelfthPackageExported:snap.status.twelfthPackageExported,ledgerCount:snap.ledger?.length??0};}
