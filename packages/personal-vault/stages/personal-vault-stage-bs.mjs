// 個人聖櫃階段 BS（2026-12-17）：觸發實跑與十一度週期存證封存執行
// BS 計畫：任一觸發依 BR executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十一度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十一度週期存證交付／保存層（包覆 BR）：十一度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBRSnapshot } from "./personal-vault-stage-br.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBS{
 #br;#now;#ledger=[];#seq=0;#eleventhDelivery=null;#eleventhVerified=null;
 constructor({stageBR,now=()=>new Date()}={}){
  if(!stageBR)throw new Error("須注入 PersonalVaultStageBR");
  this.#br=stageBR;this.#now=now;
  // 全鏈透傳 BR：原型方法/getter 與 BR 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BS 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBS.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBR)),...Object.getOwnPropertyNames(stageBR)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBR,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBR),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBR[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.eleventhDeliveryPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBR[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get eleventhDelivered(){return this.#eleventhDelivery!==null;}
 get eleventhDeliveryVerified(){return this.#eleventhVerified!==null;}
 eleventhDeliveryPlan(opts={}){const p=this.#br.eleventhArchivePlan(opts);
  return{...p,stage:"BS",eleventhDelivered:this.eleventhDelivered,eleventhDeliveryVerified:this.eleventhDeliveryVerified,eleventhRetentionReviewDue:this.#eleventhDelivery?.retentionReviewDue??null,canDeliverEleventh:!!p.eleventhPackageExported&&!this.eleventhDelivered,canVerifyEleventhDelivery:this.eleventhDelivered&&!this.eleventhDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.eleventhDeliveryVerified?"十一度週期存證已交付驗證（90 天保存檢視）":this.eleventhDelivered?"驗證十一度週期存證交付雜湊":p.eleventhPackageExported?"登記十一度週期存證交付目的地":p.next};}
 eleventhArchivePlan(opts={}){return this.eleventhDeliveryPlan(opts);}
 eleventhOpsPlan(opts={}){return this.eleventhDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#br.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 deliverEleventhEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("十一度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#eleventhDelivery)return{...clone(this.#eleventhDelivery),idempotent:true};
  if(!this.#br.eleventhArchivePlan().eleventhPackageExported)throw new Error("十一度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#br.exportEleventhEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#eleventhDelivery={status:"eleventh-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#eleventhDelivery.deliveryHash=hashOf(this.#eleventhDelivery);
  this.#log(actor,"deliver-eleventh-evidence",{result:"registered",deliveryHash:this.#eleventhDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#eleventhDelivery);}
 verifyEleventhDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("十一度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#eleventhDelivery)throw new Error("十一度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#eleventhVerified)return{...clone(this.#eleventhVerified),idempotent:true};
  if(packageHash!==this.#eleventhDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#eleventhVerified={status:"eleventh-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#eleventhDelivery.deliveryHash,retentionReviewDue:this.#eleventhDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#eleventhVerified.verificationHash=hashOf(this.#eleventhVerified);
  this.#log(actor,"verify-eleventh-delivery",{result:"verified",verificationHash:this.#eleventhVerified.verificationHash});
  return clone(this.#eleventhVerified);}
 eleventhRetentionPlan(){if(!this.#eleventhDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"十一度週期存證交付後排 90 天保存檢視"};
  return{status:this.#eleventhVerified?"active":"pending-verification",reviewDue:this.#eleventhDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#br.status();return{...a,stage:"BS",eleventhDelivered:this.eleventhDelivered,eleventhDeliveryVerified:this.eleventhDeliveryVerified,eleventhRetentionReviewDue:this.#eleventhDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BS",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBSSnapshot(snap);return snap;}
}
export function validateStageBSSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BS")throw new Error("快照 stage 須為 BS");
 for(const f of["eleventhCycleStarted","eleventhReviewed","eleventhCertificateIssued","eleventhSealed","eleventhPackageExported","eleventhDelivered","eleventhDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.eleventhDeliveryVerified&&!snap.status.eleventhDelivered)throw new Error("快照不一致：已驗證十一度週期交付但未交付");
 if(snap.status.eleventhDelivered&&!snap.status.eleventhPackageExported)throw new Error("快照不一致：已交付十一度週期存證但未匯出");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBRSnapshot({...snap,stage:"BR",status:{...snap.status,stage:"BR"}});
 return{...base,eleventhDelivered:snap.status.eleventhDelivered,eleventhDeliveryVerified:snap.status.eleventhDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
