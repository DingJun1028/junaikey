// 個人聖櫃階段 BT（2026-12-17）：觸發實跑與十一度週期存證交付執行
// BT 計畫：任一觸發依 BS executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十一度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十一度週期保存檢視執行／收尾紀錄層（包覆 BS）：十一度週期保存
// 檢視計畫唯讀、到期人類檢視（續存／維持／提議處置只登記不刪除）、
// 檢視後收尾紀錄，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBSSnapshot } from "./personal-vault-stage-bs.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBT{
 #bs;#now;#ledger=[];#seq=0;#eleventhReview=null;#eleventhCloseout=null;
 constructor({stageBS,now=()=>new Date()}={}){
  if(!stageBS)throw new Error("須注入 PersonalVaultStageBS");
  this.#bs=stageBS;this.#now=now;
  // 全鏈透傳 BS：原型方法/getter 與 BS 實例動態委派方法逐項透傳並記帳本；*Plan（保存排程除外）改回 BT 計畫，
  // 沿用歷階段「計畫唯讀回最新層」慣例。批次方法沿用 BS 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBT.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBS)),...Object.getOwnPropertyNames(stageBS)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBS,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBS),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBS[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.eleventhRetentionReviewPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBS[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get eleventhRetentionReviewed(){return this.#eleventhReview!==null;}
 get eleventhCloseoutRecorded(){return this.#eleventhCloseout!==null;}
 eleventhRetentionReviewPlan(opts={}){const p=this.#bs.eleventhDeliveryPlan(opts);const r=this.#bs.eleventhRetentionPlan();
  const due=r.reviewDue??p.eleventhRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"BT",eleventhRetentionReviewed:this.eleventhRetentionReviewed,eleventhRetentionDecision:this.#eleventhReview?.decision??null,eleventhCloseoutRecorded:this.eleventhCloseoutRecorded,eleventhRetentionStatus:r.status,eleventhRetentionReviewDue:due,eleventhNextReviewDue:this.#eleventhReview?.nextReviewDue??null,eleventhDueReached:dueReached,canReviewEleventhRetention:!!p.eleventhDeliveryVerified&&dueReached&&!this.eleventhRetentionReviewed,canEleventhCloseout:this.eleventhRetentionReviewed&&!this.eleventhCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.eleventhCloseoutRecorded?"十一度週期收尾紀錄已產出（收尾處置／十二度週期）":this.eleventhRetentionReviewed?"十一度週期保存檢視已登記，收尾紀錄可產出":p.eleventhDeliveryVerified?(dueReached?"人類執行十一度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`十一度週期保存檢視未到期（${due}），維持十一度週期運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bs.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 reviewEleventhRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("十一度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("十一度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#eleventhReview)return{...clone(this.#eleventhReview),idempotent:true};
  const plan=this.eleventhRetentionReviewPlan();
  if(!plan.eleventhDeliveryVerified)throw new Error("十一度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.eleventhDueReached)throw new Error(`十一度週期保存檢視未到期（${plan.eleventhRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.eleventhRetentionReviewDue;
  this.#eleventhReview={status:"eleventh-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.eleventhRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#eleventhReview.reviewHash=hashOf(this.#eleventhReview);
  this.#log(actor,"review-eleventh-retention",{result:"reviewed",decision,reviewHash:this.#eleventhReview.reviewHash});
  return clone(this.#eleventhReview);}
 eleventhCloseoutRecord(actor){if(!isHuman(actor))throw new Error("十一度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#eleventhCloseout)return{...clone(this.#eleventhCloseout),idempotent:true};
  if(!this.#eleventhReview)throw new Error("十一度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#eleventhCloseout={status:"eleventh-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#eleventhReview.decision,reviewHash:this.#eleventhReview.reviewHash,nextReviewDue:this.#eleventhReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#eleventhCloseout.recordHash=hashOf(this.#eleventhCloseout);
  this.#log(actor,"eleventh-closeout-record",{result:"recorded",recordHash:this.#eleventhCloseout.recordHash});
  return clone(this.#eleventhCloseout);}
 status(){const a=this.#bs.status();return{...a,stage:"BT",eleventhRetentionReviewed:this.eleventhRetentionReviewed,eleventhRetentionDecision:this.#eleventhReview?.decision??null,eleventhCloseoutRecorded:this.eleventhCloseoutRecorded,eleventhNextReviewDue:this.#eleventhReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BT",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBTSnapshot(snap);return snap;}
}
export function validateStageBTSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BT")throw new Error("快照 stage 須為 BT");
 for(const f of["eleventhCycleStarted","eleventhReviewed","eleventhCertificateIssued","eleventhSealed","eleventhPackageExported","eleventhDelivered","eleventhDeliveryVerified","eleventhRetentionReviewed","eleventhCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.eleventhCloseoutRecorded&&!snap.status.eleventhRetentionReviewed)throw new Error("快照不一致：十一度週期收尾紀錄但未保存檢視");
 if(snap.status.eleventhRetentionReviewed&&!snap.status.eleventhDeliveryVerified)throw new Error("快照不一致：已十一度週期保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBSSnapshot({...snap,stage:"BS",status:{...snap.status,stage:"BS"}});
 return{...base,eleventhRetentionReviewed:snap.status.eleventhRetentionReviewed,eleventhCloseoutRecorded:snap.status.eleventhCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
