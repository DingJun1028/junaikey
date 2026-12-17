// 個人聖櫃階段 CC（2026-12-18）：觸發實跑與十三度週期存證封存執行
// CC 計畫：任一觸發依 CB executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十三度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十三度週期存證交付／保存層（包覆 CB）：十三度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCBSnapshot } from "./personal-vault-stage-cb.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCC{
 #cb;#now;#ledger=[];#seq=0;#thirteenthDelivery=null;#thirteenthVerified=null;
 constructor({stageCB,now=()=>new Date()}={}){
  if(!stageCB)throw new Error("須注入 PersonalVaultStageCB");
  this.#cb=stageCB;this.#now=now;
  // 全鏈透傳 CB：原型方法/getter 與 CB 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CC 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCC.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCB)),...Object.getOwnPropertyNames(stageCB)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCB,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCB),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCB[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.thirteenthDeliveryPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCB[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirteenthDelivered(){return this.#thirteenthDelivery!==null;}
 get thirteenthDeliveryVerified(){return this.#thirteenthVerified!==null;}
 thirteenthDeliveryPlan(opts={}){const p=this.#cb.thirteenthArchivePlan(opts);
  return{...p,stage:"CC",thirteenthDelivered:this.thirteenthDelivered,thirteenthDeliveryVerified:this.thirteenthDeliveryVerified,thirteenthRetentionReviewDue:this.#thirteenthDelivery?.retentionReviewDue??null,canDeliverThirteenth:!!p.thirteenthPackageExported&&!this.thirteenthDelivered,canVerifyThirteenthDelivery:this.thirteenthDelivered&&!this.thirteenthDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.thirteenthDeliveryVerified?"十三度週期存證已交付驗證（90 天保存檢視）":this.thirteenthDelivered?"驗證十三度週期存證交付雜湊":p.thirteenthPackageExported?"登記十三度週期存證交付目的地":p.next};}
 thirteenthArchivePlan(opts={}){return this.thirteenthDeliveryPlan(opts);}
 thirteenthOpsPlan(opts={}){return this.thirteenthDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#cb.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 deliverThirteenthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("十三度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#thirteenthDelivery)return{...clone(this.#thirteenthDelivery),idempotent:true};
  if(!this.#cb.thirteenthArchivePlan().thirteenthPackageExported)throw new Error("十三度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#cb.exportThirteenthEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#thirteenthDelivery={status:"thirteenth-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#thirteenthDelivery.deliveryHash=hashOf(this.#thirteenthDelivery);
  this.#log(actor,"deliver-thirteenth-evidence",{result:"registered",deliveryHash:this.#thirteenthDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#thirteenthDelivery);}
 verifyThirteenthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("十三度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#thirteenthDelivery)throw new Error("十三度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#thirteenthVerified)return{...clone(this.#thirteenthVerified),idempotent:true};
  if(packageHash!==this.#thirteenthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#thirteenthVerified={status:"thirteenth-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#thirteenthDelivery.deliveryHash,retentionReviewDue:this.#thirteenthDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#thirteenthVerified.verificationHash=hashOf(this.#thirteenthVerified);
  this.#log(actor,"verify-thirteenth-delivery",{result:"verified",verificationHash:this.#thirteenthVerified.verificationHash});
  return clone(this.#thirteenthVerified);}
 thirteenthRetentionPlan(){if(!this.#thirteenthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"十三度週期存證交付後排 90 天保存檢視"};
  return{status:this.#thirteenthVerified?"active":"pending-verification",reviewDue:this.#thirteenthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#cb.status();return{...a,stage:"CC",thirteenthDelivered:this.thirteenthDelivered,thirteenthDeliveryVerified:this.thirteenthDeliveryVerified,thirteenthRetentionReviewDue:this.#thirteenthDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CC",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCCSnapshot(snap);return snap;}
}
export function validateStageCCSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CC")throw new Error("快照 stage 須為 BX");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirteenthDeliveryVerified&&!snap.status.thirteenthDelivered)throw new Error("快照不一致：已驗證十三度週期交付但未交付");
 if(snap.status.thirteenthDelivered&&!snap.status.thirteenthPackageExported)throw new Error("快照不一致：已交付十三度週期存證但未匯出");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCBSnapshot({...snap,stage:"CB",status:{...snap.status,stage:"CB"}});
 return{...base,thirteenthDelivered:snap.status.thirteenthDelivered,thirteenthDeliveryVerified:snap.status.thirteenthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
