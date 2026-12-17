// 個人聖櫃階段 BN（2026-12-17）：觸發實跑與十度週期存證封存執行
// BN 計畫：任一觸發依 BM executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十度週期存證交付／保存層（包覆 BM）：十度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBMSnapshot } from "./personal-vault-stage-bm.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBN{
 #bm;#now;#ledger=[];#seq=0;#tenthDelivery=null;#tenthVerified=null;
 constructor({stageBM,now=()=>new Date()}={}){
  if(!stageBM)throw new Error("須注入 PersonalVaultStageBM");
  this.#bm=stageBM;this.#now=now;
  // 全鏈透傳 BM：原型方法/getter 與 BM 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BN 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBN.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBM)),...Object.getOwnPropertyNames(stageBM)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBM,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBM),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBM[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.tenthDeliveryPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBM[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get tenthDelivered(){return this.#tenthDelivery!==null;}
 get tenthDeliveryVerified(){return this.#tenthVerified!==null;}
 tenthDeliveryPlan(opts={}){const p=this.#bm.tenthArchivePlan(opts);
  return{...p,stage:"BN",tenthDelivered:this.tenthDelivered,tenthDeliveryVerified:this.tenthDeliveryVerified,tenthRetentionReviewDue:this.#tenthDelivery?.retentionReviewDue??null,canDeliverTenth:!!p.tenthPackageExported&&!this.tenthDelivered,canVerifyTenthDelivery:this.tenthDelivered&&!this.tenthDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.tenthDeliveryVerified?"十度週期存證已交付驗證（90 天保存檢視）":this.tenthDelivered?"驗證十度週期存證交付雜湊":p.tenthPackageExported?"登記十度週期存證交付目的地":p.next};}
 tenthArchivePlan(opts={}){return this.tenthDeliveryPlan(opts);}
 tenthOpsPlan(opts={}){return this.tenthDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bm.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 deliverTenthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("十度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#tenthDelivery)return{...clone(this.#tenthDelivery),idempotent:true};
  if(!this.#bm.tenthArchivePlan().tenthPackageExported)throw new Error("十度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#bm.exportTenthEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#tenthDelivery={status:"tenth-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#tenthDelivery.deliveryHash=hashOf(this.#tenthDelivery);
  this.#log(actor,"deliver-tenth-evidence",{result:"registered",deliveryHash:this.#tenthDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#tenthDelivery);}
 verifyTenthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("十度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#tenthDelivery)throw new Error("十度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#tenthVerified)return{...clone(this.#tenthVerified),idempotent:true};
  if(packageHash!==this.#tenthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#tenthVerified={status:"tenth-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#tenthDelivery.deliveryHash,retentionReviewDue:this.#tenthDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#tenthVerified.verificationHash=hashOf(this.#tenthVerified);
  this.#log(actor,"verify-tenth-delivery",{result:"verified",verificationHash:this.#tenthVerified.verificationHash});
  return clone(this.#tenthVerified);}
 tenthRetentionPlan(){if(!this.#tenthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"十度週期存證交付後排 90 天保存檢視"};
  return{status:this.#tenthVerified?"active":"pending-verification",reviewDue:this.#tenthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#bm.status();return{...a,stage:"BN",tenthDelivered:this.tenthDelivered,tenthDeliveryVerified:this.tenthDeliveryVerified,tenthRetentionReviewDue:this.#tenthDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BN",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBNSnapshot(snap);return snap;}
}
export function validateStageBNSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BN")throw new Error("快照 stage 須為 BN");
 for(const f of["tenthCycleStarted","tenthReviewed","tenthCertificateIssued","tenthSealed","tenthPackageExported","tenthDelivered","tenthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.tenthDeliveryVerified&&!snap.status.tenthDelivered)throw new Error("快照不一致：已驗證十度週期交付但未交付");
 if(snap.status.tenthDelivered&&!snap.status.tenthPackageExported)throw new Error("快照不一致：已交付十度週期存證但未匯出");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBMSnapshot({...snap,stage:"BM",status:{...snap.status,stage:"BM"}});
 return{...base,tenthDelivered:snap.status.tenthDelivered,tenthDeliveryVerified:snap.status.tenthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
