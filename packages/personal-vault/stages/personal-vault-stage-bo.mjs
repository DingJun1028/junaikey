// 個人聖櫃階段 BO（2026-12-17）：觸發實跑與十度週期存證交付執行
// BO 計畫：任一觸發依 BN executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十度週期保存檢視執行／收尾紀錄層（包覆 BN）：十度週期保存
// 檢視計畫唯讀、到期人類檢視（續存／維持／提議處置只登記不刪除）、
// 檢視後收尾紀錄，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBNSnapshot } from "./personal-vault-stage-bn.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBO{
 #bn;#now;#ledger=[];#seq=0;#tenthReview=null;#tenthCloseout=null;
 constructor({stageBN,now=()=>new Date()}={}){
  if(!stageBN)throw new Error("須注入 PersonalVaultStageBN");
  this.#bn=stageBN;this.#now=now;
  // 全鏈透傳 BN：原型方法/getter 與 BN 實例動態委派方法逐項透傳並記帳本；*Plan（保存排程除外）改回 BO 計畫，
  // 沿用歷階段「計畫唯讀回最新層」慣例。批次方法沿用 BN 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBO.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBN)),...Object.getOwnPropertyNames(stageBN)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBN,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBN),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBN[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.tenthRetentionReviewPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBN[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get tenthRetentionReviewed(){return this.#tenthReview!==null;}
 get tenthCloseoutRecorded(){return this.#tenthCloseout!==null;}
 tenthRetentionReviewPlan(opts={}){const p=this.#bn.tenthDeliveryPlan(opts);const r=this.#bn.tenthRetentionPlan();
  const due=r.reviewDue??p.tenthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"BO",tenthRetentionReviewed:this.tenthRetentionReviewed,tenthRetentionDecision:this.#tenthReview?.decision??null,tenthCloseoutRecorded:this.tenthCloseoutRecorded,tenthRetentionStatus:r.status,tenthRetentionReviewDue:due,tenthNextReviewDue:this.#tenthReview?.nextReviewDue??null,tenthDueReached:dueReached,canReviewTenthRetention:!!p.tenthDeliveryVerified&&dueReached&&!this.tenthRetentionReviewed,canTenthCloseout:this.tenthRetentionReviewed&&!this.tenthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.tenthCloseoutRecorded?"十度週期收尾紀錄已產出（收尾處置／十一度週期）":this.tenthRetentionReviewed?"十度週期保存檢視已登記，收尾紀錄可產出":p.tenthDeliveryVerified?(dueReached?"人類執行十度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`十度週期保存檢視未到期（${due}），維持十度週期運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bn.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 reviewTenthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("十度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("十度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#tenthReview)return{...clone(this.#tenthReview),idempotent:true};
  const plan=this.tenthRetentionReviewPlan();
  if(!plan.tenthDeliveryVerified)throw new Error("十度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.tenthDueReached)throw new Error(`十度週期保存檢視未到期（${plan.tenthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.tenthRetentionReviewDue;
  this.#tenthReview={status:"tenth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.tenthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#tenthReview.reviewHash=hashOf(this.#tenthReview);
  this.#log(actor,"review-tenth-retention",{result:"reviewed",decision,reviewHash:this.#tenthReview.reviewHash});
  return clone(this.#tenthReview);}
 tenthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("十度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#tenthCloseout)return{...clone(this.#tenthCloseout),idempotent:true};
  if(!this.#tenthReview)throw new Error("十度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#tenthCloseout={status:"tenth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#tenthReview.decision,reviewHash:this.#tenthReview.reviewHash,nextReviewDue:this.#tenthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#tenthCloseout.recordHash=hashOf(this.#tenthCloseout);
  this.#log(actor,"tenth-closeout-record",{result:"recorded",recordHash:this.#tenthCloseout.recordHash});
  return clone(this.#tenthCloseout);}
 status(){const a=this.#bn.status();return{...a,stage:"BO",tenthRetentionReviewed:this.tenthRetentionReviewed,tenthRetentionDecision:this.#tenthReview?.decision??null,tenthCloseoutRecorded:this.tenthCloseoutRecorded,tenthNextReviewDue:this.#tenthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BO",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBOSnapshot(snap);return snap;}
}
export function validateStageBOSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BO")throw new Error("快照 stage 須為 BO");
 for(const f of["tenthCycleStarted","tenthReviewed","tenthCertificateIssued","tenthSealed","tenthPackageExported","tenthDelivered","tenthDeliveryVerified","tenthRetentionReviewed","tenthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.tenthCloseoutRecorded&&!snap.status.tenthRetentionReviewed)throw new Error("快照不一致：十度週期收尾紀錄但未保存檢視");
 if(snap.status.tenthRetentionReviewed&&!snap.status.tenthDeliveryVerified)throw new Error("快照不一致：已十度週期保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBNSnapshot({...snap,stage:"BN",status:{...snap.status,stage:"BN"}});
 return{...base,tenthRetentionReviewed:snap.status.tenthRetentionReviewed,tenthCloseoutRecorded:snap.status.tenthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
