// 個人聖櫃階段 BR（2026-12-17）：觸發實跑與十一度週期運轉執行
// BR 計畫：任一觸發依 BQ executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十一度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十一度週期存證封存層（包覆 BQ）：十一度週期封存計畫唯讀、確認書後
// 人類封印十一度週期存證、封印後才匯出十一度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBQSnapshot } from "./personal-vault-stage-bq.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBR{
 #bq;#now;#ledger=[];#seq=0;#eleventhSeal=null;#eleventhPackage=null;
 constructor({stageBQ,now=()=>new Date()}={}){
  if(!stageBQ)throw new Error("須注入 PersonalVaultStageBQ");
  this.#bq=stageBQ;this.#now=now;
  // 全鏈透傳 BQ：原型方法/getter 與 BQ 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BR 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBR.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBQ)),...Object.getOwnPropertyNames(stageBQ)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBQ,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBQ),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBQ[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.eleventhArchivePlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBQ[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get eleventhSealed(){return this.#eleventhSeal!==null;}
 get eleventhPackageExported(){return this.#eleventhPackage!==null;}
 eleventhArchivePlan(opts={}){const p=this.#bq.eleventhOpsPlan(opts);
  return{...p,stage:"BR",eleventhSealed:this.eleventhSealed,eleventhPackageExported:this.eleventhPackageExported,canSealEleventhArchive:!!p.eleventhCertificateIssued&&!this.eleventhSealed,canExportEleventhPackage:this.eleventhSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#eleventhPackage?"十一度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.eleventhSealed?"匯出十一度週期存證包（核對封印雜湊）":p.eleventhCertificateIssued?"人類封印十一度週期存證":p.next};}
 eleventhOpsPlan(opts={}){return this.eleventhArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bq.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 sealEleventhArchive(actor){if(!isHuman(actor))throw new Error("十一度週期存證封印只准人類（fail-closed）");
  if(this.#eleventhSeal)return{...clone(this.#eleventhSeal),idempotent:true};
  if(!this.#bq.eleventhOpsPlan().eleventhCertificateIssued)throw new Error("十一度週期確認書未產出，不可封印十一度週期存證（fail-closed）");
  const archive={stage:"BR",eleventhWeeklyRuns:this.#bq.status().eleventhWeeklyRuns,eleventhCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#eleventhSeal={status:"eleventh-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#eleventhSeal.sealHash=hashOf(this.#eleventhSeal);
  this.#log(actor,"seal-eleventh-archive",{result:"sealed",sealHash:this.#eleventhSeal.sealHash,archiveHash:this.#eleventhSeal.archiveHash});
  return clone(this.#eleventhSeal);}
 exportEleventhEvidencePackage(actor){if(!isHuman(actor))throw new Error("十一度週期存證包匯出只准人類（fail-closed）");
  if(!this.#eleventhSeal)throw new Error("十一度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#eleventhPackage)return{...clone(this.#eleventhPackage),idempotent:true};
  this.#eleventhPackage={status:"eleventh-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#eleventhSeal.archiveHash,sealHash:this.#eleventhSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#eleventhPackage.packageHash=hashOf(this.#eleventhPackage);
  if(this.#eleventhPackage.archiveHash!==this.#eleventhSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-eleventh-evidence",{result:"exported",packageHash:this.#eleventhPackage.packageHash});
  return clone(this.#eleventhPackage);}
 status(){const a=this.#bq.status();return{...a,stage:"BR",eleventhSealed:this.eleventhSealed,eleventhPackageExported:this.eleventhPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BR",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBRSnapshot(snap);return snap;}
}
export function validateStageBRSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BR")throw new Error("快照 stage 須為 BR");
 for(const f of["tenthCycleStarted","tenthReviewed","tenthCertificateIssued","tenthSealed","tenthPackageExported","tenthDelivered","tenthDeliveryVerified","tenthRetentionReviewed","tenthCloseoutRecorded","tenthDispositionExecuted","tenthDisposalApproved","eleventhCycleStarted","eleventhReviewed","eleventhCertificateIssued","eleventhSealed","eleventhPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.eleventhPackageExported&&!snap.status.eleventhSealed)throw new Error("快照不一致：已匯出十一度週期存證包但未封印");
 if(snap.status.eleventhSealed&&!snap.status.eleventhCertificateIssued)throw new Error("快照不一致：已封印十一度週期存證但未產確認書");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBQSnapshot({...snap,stage:"BQ",status:{...snap.status,stage:"BQ"}});
 return{...base,eleventhSealed:snap.status.eleventhSealed,eleventhPackageExported:snap.status.eleventhPackageExported,ledgerCount:snap.ledger?.length??0};}
