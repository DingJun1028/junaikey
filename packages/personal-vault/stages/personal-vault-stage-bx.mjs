// 個人聖櫃階段 BX（2026-12-18）：觸發實跑與十二度週期存證封存執行
// BX 計畫：任一觸發依 BW executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十二度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十二度週期存證交付／保存層（包覆 BW）：十二度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBWSnapshot } from "./personal-vault-stage-bw.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBX{
 #bw;#now;#ledger=[];#seq=0;#twelfthDelivery=null;#twelfthVerified=null;
 constructor({stageBW,now=()=>new Date()}={}){
  if(!stageBW)throw new Error("須注入 PersonalVaultStageBW");
  this.#bw=stageBW;this.#now=now;
  // 全鏈透傳 BW：原型方法/getter 與 BW 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BX 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBX.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBW)),...Object.getOwnPropertyNames(stageBW)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBW,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBW),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBW[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.twelfthDeliveryPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBW[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get twelfthDelivered(){return this.#twelfthDelivery!==null;}
 get twelfthDeliveryVerified(){return this.#twelfthVerified!==null;}
 twelfthDeliveryPlan(opts={}){const p=this.#bw.twelfthArchivePlan(opts);
  return{...p,stage:"BX",twelfthDelivered:this.twelfthDelivered,twelfthDeliveryVerified:this.twelfthDeliveryVerified,twelfthRetentionReviewDue:this.#twelfthDelivery?.retentionReviewDue??null,canDeliverTwelfth:!!p.twelfthPackageExported&&!this.twelfthDelivered,canVerifyTwelfthDelivery:this.twelfthDelivered&&!this.twelfthDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.twelfthDeliveryVerified?"十二度週期存證已交付驗證（90 天保存檢視）":this.twelfthDelivered?"驗證十二度週期存證交付雜湊":p.twelfthPackageExported?"登記十二度週期存證交付目的地":p.next};}
 twelfthArchivePlan(opts={}){return this.twelfthDeliveryPlan(opts);}
 twelfthOpsPlan(opts={}){return this.twelfthDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bw.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 deliverTwelfthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("十二度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#twelfthDelivery)return{...clone(this.#twelfthDelivery),idempotent:true};
  if(!this.#bw.twelfthArchivePlan().twelfthPackageExported)throw new Error("十二度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#bw.exportTwelfthEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#twelfthDelivery={status:"twelfth-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#twelfthDelivery.deliveryHash=hashOf(this.#twelfthDelivery);
  this.#log(actor,"deliver-twelfth-evidence",{result:"registered",deliveryHash:this.#twelfthDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#twelfthDelivery);}
 verifyTwelfthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("十二度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#twelfthDelivery)throw new Error("十二度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#twelfthVerified)return{...clone(this.#twelfthVerified),idempotent:true};
  if(packageHash!==this.#twelfthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#twelfthVerified={status:"twelfth-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#twelfthDelivery.deliveryHash,retentionReviewDue:this.#twelfthDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#twelfthVerified.verificationHash=hashOf(this.#twelfthVerified);
  this.#log(actor,"verify-twelfth-delivery",{result:"verified",verificationHash:this.#twelfthVerified.verificationHash});
  return clone(this.#twelfthVerified);}
 twelfthRetentionPlan(){if(!this.#twelfthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"十二度週期存證交付後排 90 天保存檢視"};
  return{status:this.#twelfthVerified?"active":"pending-verification",reviewDue:this.#twelfthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#bw.status();return{...a,stage:"BX",twelfthDelivered:this.twelfthDelivered,twelfthDeliveryVerified:this.twelfthDeliveryVerified,twelfthRetentionReviewDue:this.#twelfthDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BX",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBXSnapshot(snap);return snap;}
}
export function validateStageBXSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BX")throw new Error("快照 stage 須為 BX");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.twelfthDeliveryVerified&&!snap.status.twelfthDelivered)throw new Error("快照不一致：已驗證十二度週期交付但未交付");
 if(snap.status.twelfthDelivered&&!snap.status.twelfthPackageExported)throw new Error("快照不一致：已交付十二度週期存證但未匯出");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBWSnapshot({...snap,stage:"BW",status:{...snap.status,stage:"BW"}});
 return{...base,twelfthDelivered:snap.status.twelfthDelivered,twelfthDeliveryVerified:snap.status.twelfthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
