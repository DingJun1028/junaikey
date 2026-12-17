// 個人聖櫃階段 CG（2026-12-18）：觸發實跑與十四度週期運轉執行
// CG 計畫：其餘觸發依 CF executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十四度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十四度週期存證封存層（包覆 CF）：十四度週期封存計畫唯讀、確認書後
// 人類封印十四度週期存證、封印後才匯出十四度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCFSnapshot } from "./personal-vault-stage-cf.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCG{
 #cf;#now;#ledger=[];#seq=0;#fourteenthSeal=null;#fourteenthPackage=null;
 constructor({stageCF,now=()=>new Date()}={}){
  if(!stageCF)throw new Error("須注入 PersonalVaultStageCF");
  this.#cf=stageCF;this.#now=now;
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCG.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCF)),...Object.getOwnPropertyNames(stageCF)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCF,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCF),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCF[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fourteenthArchivePlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCF[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourteenthSealed(){return this.#fourteenthSeal!==null;}
 get fourteenthPackageExported(){return this.#fourteenthPackage!==null;}
 fourteenthArchivePlan(opts={}){const p=this.#cf.fourteenthOpsPlan(opts);
  return{...p,stage:"CG",fourteenthSealed:this.fourteenthSealed,fourteenthPackageExported:this.fourteenthPackageExported,canSealFourteenthArchive:!!p.fourteenthCertificateIssued&&!this.fourteenthSealed,canExportFourteenthPackage:this.fourteenthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#fourteenthPackage?"十四度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.fourteenthSealed?"匯出十四度週期存證包（核對封印雜湊）":p.fourteenthCertificateIssued?"人類封印十四度週期存證":p.next};}
 fourteenthOpsPlan(opts={}){return this.fourteenthArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#cf.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 sealFourteenthArchive(actor){if(!isHuman(actor))throw new Error("十四度週期存證封印只准人類（fail-closed）");
  if(this.#fourteenthSeal)return{...clone(this.#fourteenthSeal),idempotent:true};
  if(!this.#cf.fourteenthOpsPlan().fourteenthCertificateIssued)throw new Error("十四度週期確認書未產出，不可封印十四度週期存證（fail-closed）");
  const archive={stage:"CG",fourteenthWeeklyRuns:this.#cf.status().fourteenthWeeklyRuns,fourteenthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#fourteenthSeal={status:"fourteenth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#fourteenthSeal.sealHash=hashOf(this.#fourteenthSeal);
  this.#log(actor,"seal-fourteenth-archive",{result:"sealed",sealHash:this.#fourteenthSeal.sealHash,archiveHash:this.#fourteenthSeal.archiveHash});
  return clone(this.#fourteenthSeal);}
 exportFourteenthEvidencePackage(actor){if(!isHuman(actor))throw new Error("十四度週期存證包匯出只准人類（fail-closed）");
  if(!this.#fourteenthSeal)throw new Error("十四度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#fourteenthPackage)return{...clone(this.#fourteenthPackage),idempotent:true};
  this.#fourteenthPackage={status:"fourteenth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#fourteenthSeal.archiveHash,sealHash:this.#fourteenthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#fourteenthPackage.packageHash=hashOf(this.#fourteenthPackage);
  if(this.#fourteenthPackage.archiveHash!==this.#fourteenthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-fourteenth-evidence",{result:"exported",packageHash:this.#fourteenthPackage.packageHash});
  return clone(this.#fourteenthPackage);}
 status(){const a=this.#cf.status();return{...a,stage:"CG",fourteenthSealed:this.fourteenthSealed,fourteenthPackageExported:this.fourteenthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CG",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCGSnapshot(snap);return snap;}
}
export function validateStageCGSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CG")throw new Error("快照 stage 須為 CG");
 for(const f of["thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourteenthPackageExported&&!snap.status.fourteenthSealed)throw new Error("快照不一致：已匯出十四度週期存證包但未封印");
 if(snap.status.fourteenthSealed&&!snap.status.fourteenthCertificateIssued)throw new Error("快照不一致：已封印十四度週期存證但未產確認書");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCFSnapshot({...snap,stage:"CF",status:{...snap.status,stage:"CF"}});
 return{...base,fourteenthSealed:snap.status.fourteenthSealed,fourteenthPackageExported:snap.status.fourteenthPackageExported,ledgerCount:snap.ledger?.length??0};}
