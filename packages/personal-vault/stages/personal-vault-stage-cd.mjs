// 個人聖櫃階段 CD（2026-12-18）：觸發實跑與十三度週期存證交付執行
// CD 計畫：任一觸發依 CC executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十三度週期存證交付執行；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十三度週期保存檢視執行／收尾紀錄層（包覆 CC）：十三度週期保存
// 檢視計畫唯讀、到期人類檢視（續存／維持／提議處置只登記不刪除）、
// 檢視後收尾紀錄，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCCSnapshot } from "./personal-vault-stage-cc.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCD{
 #cc;#now;#ledger=[];#seq=0;#thirteenthReview=null;#thirteenthCloseout=null;
 constructor({stageCC,now=()=>new Date()}={}){
  if(!stageCC)throw new Error("須注入 PersonalVaultStageCC");
  this.#cc=stageCC;this.#now=now;
  // 全鏈透傳 CC：原型方法/getter 與 CC 實例動態委派方法逐項透傳並記帳本；*Plan（保存排程除外）改回 CD 計畫，
  // 沿用歷階段「計畫唯讀回最新層」慣例。批次方法沿用 CC 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCD.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCC)),...Object.getOwnPropertyNames(stageCC)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCC,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCC),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCC[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.thirteenthRetentionReviewPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCC[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirteenthRetentionReviewed(){return this.#thirteenthReview!==null;}
 get thirteenthCloseoutRecorded(){return this.#thirteenthCloseout!==null;}
 thirteenthRetentionReviewPlan(opts={}){const p=this.#cc.thirteenthDeliveryPlan(opts);const r=this.#cc.thirteenthRetentionPlan();
  const due=r.reviewDue??p.thirteenthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"CD",thirteenthRetentionReviewed:this.thirteenthRetentionReviewed,thirteenthRetentionDecision:this.#thirteenthReview?.decision??null,thirteenthCloseoutRecorded:this.thirteenthCloseoutRecorded,thirteenthRetentionStatus:r.status,thirteenthRetentionReviewDue:due,thirteenthNextReviewDue:this.#thirteenthReview?.nextReviewDue??null,thirteenthDueReached:dueReached,canReviewThirteenthRetention:!!p.thirteenthDeliveryVerified&&dueReached&&!this.thirteenthRetentionReviewed,canThirteenthCloseout:this.thirteenthRetentionReviewed&&!this.thirteenthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.thirteenthCloseoutRecorded?"十三度週期收尾紀錄已產出（收尾處置／十四度週期）":this.thirteenthRetentionReviewed?"十三度週期保存檢視已登記，收尾紀錄可產出":p.thirteenthDeliveryVerified?(dueReached?"人類執行十三度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`十三度週期保存檢視未到期（${due}），維持十三度週期運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#cc.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 reviewThirteenthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("十三度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("十三度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#thirteenthReview)return{...clone(this.#thirteenthReview),idempotent:true};
  const plan=this.thirteenthRetentionReviewPlan();
  if(!plan.thirteenthDeliveryVerified)throw new Error("十三度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.thirteenthDueReached)throw new Error(`十三度週期保存檢視未到期（${plan.thirteenthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.thirteenthRetentionReviewDue;
  this.#thirteenthReview={status:"thirteenth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.thirteenthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#thirteenthReview.reviewHash=hashOf(this.#thirteenthReview);
  this.#log(actor,"review-thirteenth-retention",{result:"reviewed",decision,reviewHash:this.#thirteenthReview.reviewHash});
  return clone(this.#thirteenthReview);}
 thirteenthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("十三度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#thirteenthCloseout)return{...clone(this.#thirteenthCloseout),idempotent:true};
  if(!this.#thirteenthReview)throw new Error("十三度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#thirteenthCloseout={status:"thirteenth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#thirteenthReview.decision,reviewHash:this.#thirteenthReview.reviewHash,nextReviewDue:this.#thirteenthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#thirteenthCloseout.recordHash=hashOf(this.#thirteenthCloseout);
  this.#log(actor,"thirteenth-closeout-record",{result:"recorded",recordHash:this.#thirteenthCloseout.recordHash});
  return clone(this.#thirteenthCloseout);}
 status(){const a=this.#cc.status();return{...a,stage:"CD",thirteenthRetentionReviewed:this.thirteenthRetentionReviewed,thirteenthRetentionDecision:this.#thirteenthReview?.decision??null,thirteenthCloseoutRecorded:this.thirteenthCloseoutRecorded,thirteenthNextReviewDue:this.#thirteenthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CD",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCDSnapshot(snap);return snap;}
}
export function validateStageCDSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CD")throw new Error("快照 stage 須為 CD");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirteenthCloseoutRecorded&&!snap.status.thirteenthRetentionReviewed)throw new Error("快照不一致：十三度週期收尾紀錄但未保存檢視");
 if(snap.status.thirteenthRetentionReviewed&&!snap.status.thirteenthDeliveryVerified)throw new Error("快照不一致：已十三度週期保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCCSnapshot({...snap,stage:"CC",status:{...snap.status,stage:"CC"}});
 return{...base,thirteenthRetentionReviewed:snap.status.thirteenthRetentionReviewed,thirteenthCloseoutRecorded:snap.status.thirteenthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
