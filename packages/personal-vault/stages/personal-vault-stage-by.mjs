// 個人聖櫃階段 BY（2026-12-18）：觸發實跑與十二度週期存證交付執行
// BY 計畫：任一觸發依 BX executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十二度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十二度週期保存檢視執行／收尾紀錄層（包覆 BX）：十二度週期保存
// 檢視計畫唯讀、到期人類檢視（續存／維持／提議處置只登記不刪除）、
// 檢視後收尾紀錄，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBXSnapshot } from "./personal-vault-stage-bx.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBY{
 #bx;#now;#ledger=[];#seq=0;#twelfthReview=null;#twelfthCloseout=null;
 constructor({stageBX,now=()=>new Date()}={}){
  if(!stageBX)throw new Error("須注入 PersonalVaultStageBX");
  this.#bx=stageBX;this.#now=now;
  // 全鏈透傳 BX：原型方法/getter 與 BX 實例動態委派方法逐項透傳並記帳本；*Plan（保存排程除外）改回 BY 計畫，
  // 沿用歷階段「計畫唯讀回最新層」慣例。批次方法沿用 BX 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBY.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBX)),...Object.getOwnPropertyNames(stageBX)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBX,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBX),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBX[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.twelfthRetentionReviewPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBX[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get twelfthRetentionReviewed(){return this.#twelfthReview!==null;}
 get twelfthCloseoutRecorded(){return this.#twelfthCloseout!==null;}
 twelfthRetentionReviewPlan(opts={}){const p=this.#bx.twelfthDeliveryPlan(opts);const r=this.#bx.twelfthRetentionPlan();
  const due=r.reviewDue??p.twelfthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"BY",twelfthRetentionReviewed:this.twelfthRetentionReviewed,twelfthRetentionDecision:this.#twelfthReview?.decision??null,twelfthCloseoutRecorded:this.twelfthCloseoutRecorded,twelfthRetentionStatus:r.status,twelfthRetentionReviewDue:due,twelfthNextReviewDue:this.#twelfthReview?.nextReviewDue??null,twelfthDueReached:dueReached,canReviewTwelfthRetention:!!p.twelfthDeliveryVerified&&dueReached&&!this.twelfthRetentionReviewed,canTwelfthCloseout:this.twelfthRetentionReviewed&&!this.twelfthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.twelfthCloseoutRecorded?"十二度週期收尾紀錄已產出（收尾處置／十三度週期）":this.twelfthRetentionReviewed?"十二度週期保存檢視已登記，收尾紀錄可產出":p.twelfthDeliveryVerified?(dueReached?"人類執行十二度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`十二度週期保存檢視未到期（${due}），維持十二度週期運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bx.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 reviewTwelfthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("十二度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("十二度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#twelfthReview)return{...clone(this.#twelfthReview),idempotent:true};
  const plan=this.twelfthRetentionReviewPlan();
  if(!plan.twelfthDeliveryVerified)throw new Error("十二度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.twelfthDueReached)throw new Error(`十二度週期保存檢視未到期（${plan.twelfthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.twelfthRetentionReviewDue;
  this.#twelfthReview={status:"twelfth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.twelfthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#twelfthReview.reviewHash=hashOf(this.#twelfthReview);
  this.#log(actor,"review-twelfth-retention",{result:"reviewed",decision,reviewHash:this.#twelfthReview.reviewHash});
  return clone(this.#twelfthReview);}
 twelfthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("十二度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#twelfthCloseout)return{...clone(this.#twelfthCloseout),idempotent:true};
  if(!this.#twelfthReview)throw new Error("十二度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#twelfthCloseout={status:"twelfth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#twelfthReview.decision,reviewHash:this.#twelfthReview.reviewHash,nextReviewDue:this.#twelfthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#twelfthCloseout.recordHash=hashOf(this.#twelfthCloseout);
  this.#log(actor,"twelfth-closeout-record",{result:"recorded",recordHash:this.#twelfthCloseout.recordHash});
  return clone(this.#twelfthCloseout);}
 status(){const a=this.#bx.status();return{...a,stage:"BY",twelfthRetentionReviewed:this.twelfthRetentionReviewed,twelfthRetentionDecision:this.#twelfthReview?.decision??null,twelfthCloseoutRecorded:this.twelfthCloseoutRecorded,twelfthNextReviewDue:this.#twelfthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BY",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBYSnapshot(snap);return snap;}
}
export function validateStageBYSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BY")throw new Error("快照 stage 須為 BY");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.twelfthCloseoutRecorded&&!snap.status.twelfthRetentionReviewed)throw new Error("快照不一致：十二度週期收尾紀錄但未保存檢視");
 if(snap.status.twelfthRetentionReviewed&&!snap.status.twelfthDeliveryVerified)throw new Error("快照不一致：已十二度週期保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBXSnapshot({...snap,stage:"BX",status:{...snap.status,stage:"BX"}});
 return{...base,twelfthRetentionReviewed:snap.status.twelfthRetentionReviewed,twelfthCloseoutRecorded:snap.status.twelfthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
