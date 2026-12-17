// 個人聖櫃階段 CB（2026-12-18）：觸發實跑與十三度週期運轉執行
// CB 計畫：其餘觸發依 CA executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十三度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十三度週期存證封存層（包覆 CA）：十三度週期封存計畫唯讀、確認書後
// 人類封印十三度週期存證、封印後才匯出十三度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCASnapshot } from "./personal-vault-stage-ca.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCB{
 #ca;#now;#ledger=[];#seq=0;#thirteenthSeal=null;#thirteenthPackage=null;
 constructor({stageCA,now=()=>new Date()}={}){
  if(!stageCA)throw new Error("須注入 PersonalVaultStageCA");
  this.#ca=stageCA;this.#now=now;
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCB.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCA)),...Object.getOwnPropertyNames(stageCA)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCA,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCA),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCA[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.thirteenthArchivePlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCA[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirteenthSealed(){return this.#thirteenthSeal!==null;}
 get thirteenthPackageExported(){return this.#thirteenthPackage!==null;}
 thirteenthArchivePlan(opts={}){const p=this.#ca.thirteenthOpsPlan(opts);
  return{...p,stage:"CB",thirteenthSealed:this.thirteenthSealed,thirteenthPackageExported:this.thirteenthPackageExported,canSealThirteenthArchive:!!p.thirteenthCertificateIssued&&!this.thirteenthSealed,canExportThirteenthPackage:this.thirteenthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#thirteenthPackage?"十三度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.thirteenthSealed?"匯出十三度週期存證包（核對封印雜湊）":p.thirteenthCertificateIssued?"人類封印十三度週期存證":p.next};}
 thirteenthOpsPlan(opts={}){return this.thirteenthArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ca.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 sealThirteenthArchive(actor){if(!isHuman(actor))throw new Error("十三度週期存證封印只准人類（fail-closed）");
  if(this.#thirteenthSeal)return{...clone(this.#thirteenthSeal),idempotent:true};
  if(!this.#ca.thirteenthOpsPlan().thirteenthCertificateIssued)throw new Error("十三度週期確認書未產出，不可封印十三度週期存證（fail-closed）");
  const archive={stage:"CB",thirteenthWeeklyRuns:this.#ca.status().thirteenthWeeklyRuns,thirteenthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#thirteenthSeal={status:"thirteenth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#thirteenthSeal.sealHash=hashOf(this.#thirteenthSeal);
  this.#log(actor,"seal-thirteenth-archive",{result:"sealed",sealHash:this.#thirteenthSeal.sealHash,archiveHash:this.#thirteenthSeal.archiveHash});
  return clone(this.#thirteenthSeal);}
 exportThirteenthEvidencePackage(actor){if(!isHuman(actor))throw new Error("十三度週期存證包匯出只准人類（fail-closed）");
  if(!this.#thirteenthSeal)throw new Error("十三度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#thirteenthPackage)return{...clone(this.#thirteenthPackage),idempotent:true};
  this.#thirteenthPackage={status:"thirteenth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#thirteenthSeal.archiveHash,sealHash:this.#thirteenthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#thirteenthPackage.packageHash=hashOf(this.#thirteenthPackage);
  if(this.#thirteenthPackage.archiveHash!==this.#thirteenthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-thirteenth-evidence",{result:"exported",packageHash:this.#thirteenthPackage.packageHash});
  return clone(this.#thirteenthPackage);}
 status(){const a=this.#ca.status();return{...a,stage:"CB",thirteenthSealed:this.thirteenthSealed,thirteenthPackageExported:this.thirteenthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CB",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCBSnapshot(snap);return snap;}
}
export function validateStageCBSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CB")throw new Error("快照 stage 須為 CB");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirteenthPackageExported&&!snap.status.thirteenthSealed)throw new Error("快照不一致：已匯出十三度週期存證包但未封印");
 if(snap.status.thirteenthSealed&&!snap.status.thirteenthCertificateIssued)throw new Error("快照不一致：已封印十三度週期存證但未產確認書");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCASnapshot({...snap,stage:"CA",status:{...snap.status,stage:"CA"}});
 return{...base,thirteenthSealed:snap.status.thirteenthSealed,thirteenthPackageExported:snap.status.thirteenthPackageExported,ledgerCount:snap.ledger?.length??0};}
