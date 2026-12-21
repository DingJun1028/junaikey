// 個人聖櫃階段 CH（2026-12-18）：觸發實跑與十四度週期存證封存執行
// CH 計畫：任一觸發依 CG executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十四度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十四度週期存證交付／保存層（包覆 CG）：十四度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCGSnapshot } from "./personal-vault-stage-cg.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
// Asia/Taipei 日曆日（YYYY-MM-DD）：90 天保存檢視到期日以台北日曆日為準，
// 不用 UTC 日期（台北清晨交付時 UTC 仍前一日，舊算法閘門提前約一天開啟）。
export function taipeiDate(d){const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);
 const get=(t)=>parts.find(p=>p.type===t).value;return `${get("year")}-${get("month")}-${get("day")}`;}
export function addCalendarDays(dateStr,days){const[y,m,d]=dateStr.split("-").map(Number);
 return new Date(Date.UTC(y,m-1,d+days)).toISOString().slice(0,10);}
export function taipeiRetentionReviewDue(d){return addCalendarDays(taipeiDate(d),90);}
export class PersonalVaultStageCH{
 #cg;#now;#ledger=[];#seq=0;#fourteenthDelivery=null;#fourteenthVerified=null;
 constructor({stageCG,now=()=>new Date()}={}){
  if(!stageCG)throw new Error("須注入 PersonalVaultStageCG");
  this.#cg=stageCG;this.#now=now;
  // 全鏈透傳 CG：原型方法/getter 與 CB 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CH 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCH.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCG)),...Object.getOwnPropertyNames(stageCG)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCG,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCG),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCG[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fourteenthDeliveryPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCG[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourteenthDelivered(){return this.#fourteenthDelivery!==null;}
 get fourteenthDeliveryVerified(){return this.#fourteenthVerified!==null;}
 fourteenthDeliveryPlan(opts={}){const p=this.#cg.fourteenthArchivePlan(opts);
  return{...p,stage:"CH",fourteenthDelivered:this.fourteenthDelivered,fourteenthDeliveryVerified:this.fourteenthDeliveryVerified,fourteenthRetentionReviewDue:this.#fourteenthDelivery?.retentionReviewDue??null,canDeliverFourteenth:!!p.fourteenthPackageExported&&!this.fourteenthDelivered,canVerifyFourteenthDelivery:this.fourteenthDelivered&&!this.fourteenthDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fourteenthDeliveryVerified?"十四度週期存證已交付驗證（90 天保存檢視）":this.fourteenthDelivered?"驗證十四度週期存證交付雜湊":p.fourteenthPackageExported?"登記十四度週期存證交付目的地":p.next};}
 fourteenthArchivePlan(opts={}){return this.fourteenthDeliveryPlan(opts);}
 fourteenthOpsPlan(opts={}){return this.fourteenthDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#cg.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 deliverFourteenthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("十四度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#fourteenthDelivery)return{...clone(this.#fourteenthDelivery),idempotent:true};
  if(!this.#cg.fourteenthArchivePlan().fourteenthPackageExported)throw new Error("十四度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#cg.exportFourteenthEvidencePackage(actor);
  const reviewDue=taipeiRetentionReviewDue(this.#now());
  this.#fourteenthDelivery={status:"fourteenth-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#fourteenthDelivery.deliveryHash=hashOf(this.#fourteenthDelivery);
  this.#log(actor,"deliver-fourteenth-evidence",{result:"registered",deliveryHash:this.#fourteenthDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#fourteenthDelivery);}
 verifyFourteenthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("十四度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#fourteenthDelivery)throw new Error("十四度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#fourteenthVerified)return{...clone(this.#fourteenthVerified),idempotent:true};
  if(packageHash!==this.#fourteenthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#fourteenthVerified={status:"fourteenth-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#fourteenthDelivery.deliveryHash,retentionReviewDue:this.#fourteenthDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#fourteenthVerified.verificationHash=hashOf(this.#fourteenthVerified);
  this.#log(actor,"verify-fourteenth-delivery",{result:"verified",verificationHash:this.#fourteenthVerified.verificationHash});
  return clone(this.#fourteenthVerified);}
 fourteenthRetentionPlan(){if(!this.#fourteenthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"十四度週期存證交付後排 90 天保存檢視"};
  return{status:this.#fourteenthVerified?"active":"pending-verification",reviewDue:this.#fourteenthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#cg.status();return{...a,stage:"CH",fourteenthDelivered:this.fourteenthDelivered,fourteenthDeliveryVerified:this.fourteenthDeliveryVerified,fourteenthRetentionReviewDue:this.#fourteenthDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CH",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCHSnapshot(snap);return snap;}
}
export function validateStageCHSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CH")throw new Error("快照 stage 須為 CH");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourteenthDeliveryVerified&&!snap.status.fourteenthDelivered)throw new Error("快照不一致：已驗證十四度週期交付但未交付");
 if(snap.status.fourteenthDelivered&&!snap.status.fourteenthPackageExported)throw new Error("快照不一致：已交付十四度週期存證但未匯出");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCGSnapshot({...snap,stage:"CG",status:{...snap.status,stage:"CG"}});
 return{...base,fourteenthDelivered:snap.status.fourteenthDelivered,fourteenthDeliveryVerified:snap.status.fourteenthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
