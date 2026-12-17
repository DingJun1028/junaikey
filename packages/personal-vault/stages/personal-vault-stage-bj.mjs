// 個人聖櫃階段 BJ（2026-12-17）：觸發實跑與九度週期存證交付執行
// BJ 計畫：任一觸發依 BI executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至九度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是九度週期保存檢視執行／收尾紀錄層（包覆 BI）：九度週期保存
// 檢視計畫唯讀、到期人類檢視（續存／維持／提議處置只登記不刪除）、
// 檢視後收尾紀錄，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBISnapshot } from "./personal-vault-stage-bi.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBJ{
 #bi;#now;#ledger=[];#seq=0;#ninthReview=null;#ninthCloseout=null;
 constructor({stageBI,now=()=>new Date()}={}){
  if(!stageBI)throw new Error("須注入 PersonalVaultStageBI");
  this.#bi=stageBI;this.#now=now;
  // 全鏈透傳 BI：方法逐項委派並記帳本；*Plan（保存排程除外）改回 BJ 計畫，
  // 沿用歷階段「計畫唯讀回最新層」慣例。批次方法沿用 BI 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBJ.prototype));
  for(const name of Object.getOwnPropertyNames(Object.getPrototypeOf(stageBI))){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBI),name);
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBI[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.ninthRetentionReviewPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBI[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get ninthRetentionReviewed(){return this.#ninthReview!==null;}
 get ninthCloseoutRecorded(){return this.#ninthCloseout!==null;}
 ninthRetentionReviewPlan(opts={}){const p=this.#bi.ninthDeliveryPlan(opts);const r=this.#bi.ninthRetentionPlan();
  const due=r.reviewDue??p.ninthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"BJ",ninthRetentionReviewed:this.ninthRetentionReviewed,ninthRetentionDecision:this.#ninthReview?.decision??null,ninthCloseoutRecorded:this.ninthCloseoutRecorded,ninthRetentionStatus:r.status,ninthRetentionReviewDue:due,ninthNextReviewDue:this.#ninthReview?.nextReviewDue??null,ninthDueReached:dueReached,canReviewNinthRetention:!!p.ninthDeliveryVerified&&dueReached&&!this.ninthRetentionReviewed,canNinthCloseout:this.ninthRetentionReviewed&&!this.ninthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.ninthCloseoutRecorded?"九度週期收尾紀錄已產出（收尾處置／十度週期）":this.ninthRetentionReviewed?"九度週期保存檢視已登記，收尾紀錄可產出":p.ninthDeliveryVerified?(dueReached?"人類執行九度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`九度週期保存檢視未到期（${due}），維持九度週期運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bi.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 reviewNinthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("九度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("九度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#ninthReview)return{...clone(this.#ninthReview),idempotent:true};
  const plan=this.ninthRetentionReviewPlan();
  if(!plan.ninthDeliveryVerified)throw new Error("九度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.ninthDueReached)throw new Error(`九度週期保存檢視未到期（${plan.ninthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.ninthRetentionReviewDue;
  this.#ninthReview={status:"ninth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.ninthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#ninthReview.reviewHash=hashOf(this.#ninthReview);
  this.#log(actor,"review-ninth-retention",{result:"reviewed",decision,reviewHash:this.#ninthReview.reviewHash});
  return clone(this.#ninthReview);}
 ninthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("九度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#ninthCloseout)return{...clone(this.#ninthCloseout),idempotent:true};
  if(!this.#ninthReview)throw new Error("九度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#ninthCloseout={status:"ninth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#ninthReview.decision,reviewHash:this.#ninthReview.reviewHash,nextReviewDue:this.#ninthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#ninthCloseout.recordHash=hashOf(this.#ninthCloseout);
  this.#log(actor,"ninth-closeout-record",{result:"recorded",recordHash:this.#ninthCloseout.recordHash});
  return clone(this.#ninthCloseout);}
 status(){const a=this.#bi.status();return{...a,stage:"BJ",ninthRetentionReviewed:this.ninthRetentionReviewed,ninthRetentionDecision:this.#ninthReview?.decision??null,ninthCloseoutRecorded:this.ninthCloseoutRecorded,ninthNextReviewDue:this.#ninthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BJ",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBJSnapshot(snap);return snap;}
}
export function validateStageBJSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BJ")throw new Error("快照 stage 須為 BJ");
 for(const f of["ninthCycleStarted","ninthReviewed","ninthCertificateIssued","ninthSealed","ninthPackageExported","ninthDelivered","ninthDeliveryVerified","ninthRetentionReviewed","ninthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.ninthCloseoutRecorded&&!snap.status.ninthRetentionReviewed)throw new Error("快照不一致：九度週期收尾紀錄但未保存檢視");
 if(snap.status.ninthRetentionReviewed&&!snap.status.ninthDeliveryVerified)throw new Error("快照不一致：已九度週期保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBISnapshot({...snap,stage:"BI",status:{...snap.status,stage:"BI"}});
 return{...base,ninthRetentionReviewed:snap.status.ninthRetentionReviewed,ninthCloseoutRecorded:snap.status.ninthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
