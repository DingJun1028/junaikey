// 個人聖櫃階段 Q（2026-12-17）：觸發實跑與常態運轉存證交付執行
// Q 計畫：任一觸發依 P executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 之後每週 weeklyOpsExecute、異常逐項處置、opsReview、sealArchive、
// deliverEvidence 登記交付並 verifyDelivery 驗證，依 retentionPlan 90 天
// 保存檢視；未觸發維持 waiting-triggers，不開 PR。
// 本模組是保存檢視執行／收尾紀錄層（包覆 P）：檢視計畫唯讀、到期檢視
// 只准人類且須交付驗證後（續存 90 天／維持／提議處置只登記不刪除）、
// 未到期拒檢視、收尾紀錄須檢視完成後產出，不假造完成、不收密鑰值。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
export class PersonalVaultStageQ{
 #p;#now;#ledger=[];#seq=0;#review=null;
 constructor({stageP,now=()=>new Date()}={}){if(!stageP)throw new Error("須注入 PersonalVaultStageP");this.#p=stageP;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get retentionReviewed(){return this.#review!==null;}
 retentionReviewPlan(opts={}){const p=this.#p.deliveryPlan(opts);const r=this.#p.retentionPlan();
  const due=r.reviewDue;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{at:this.#now().toISOString(),stage:"Q",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:p.delivered,verified:p.verified,retentionReviewed:this.retentionReviewed,retentionStatus:r.status,retentionReviewDue:due,dueReached,canReviewRetention:p.verified&&dueReached&&!this.retentionReviewed,canConfirmActivation:p.canConfirmActivation,canSeal:p.canSeal,canDeliver:p.canDeliver,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,secretsTouched:false,
  next:this.retentionReviewed?"保存檢視已登記，收尾紀錄可產出":p.verified?(dueReached?"人類執行 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`保存檢視未到期（${due}），維持常態運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#p.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#p.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#p.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#p.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run});return out;}
 anomalyDrafts(){return this.#p.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#p.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#p.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){const out=this.#p.sealArchive(actor);this.#log(actor,"seal-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportEvidencePackage(actor){const out=this.#p.exportEvidencePackage(actor);this.#log(actor,"export-evidence",{result:"exported",packageHash:out.packageHash});return out;}
 deliverEvidence(actor,opts={}){const out=this.#p.deliverEvidence(actor,opts);this.#log(actor,"deliver-evidence",{result:out.idempotent?"idempotent":"registered",deliveryHash:out.deliveryHash});return out;}
 verifyDelivery(actor,opts={}){const out=this.#p.verifyDelivery(actor,opts);this.#log(actor,"verify-delivery",{result:out.idempotent?"idempotent":"verified",verificationHash:out.verificationHash});return out;}
 retentionPlan(){return this.#p.retentionPlan();}
 reviewRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#review)return{...clone(this.#review),idempotent:true};
  const plan=this.retentionReviewPlan();
  if(!plan.verified)throw new Error("存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.dueReached)throw new Error(`保存檢視未到期（${plan.retentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.retentionReviewDue;
  this.#review={status:"retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.retentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#review.reviewHash=hashOf(this.#review);
  this.#log(actor,"review-retention",{result:"reviewed",decision,reviewHash:this.#review.reviewHash});
  return clone(this.#review);}
 closeoutRecord(actor){if(!isHuman(actor))throw new Error("收尾紀錄只准人類產出（fail-closed）");
  if(!this.#review)throw new Error("保存檢視未完成，不可產收尾紀錄（fail-closed）");
  const rec={status:"closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#review.decision,reviewHash:this.#review.reviewHash,nextReviewDue:this.#review.nextReviewDue,deleted:false,secretsTouched:false};
  rec.recordHash=hashOf(rec);this.#log(actor,"closeout-record",{result:"recorded",recordHash:rec.recordHash});return rec;}
 status(){const p=this.#p.status();return{stage:"Q",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:p.delivered,verified:p.verified,retentionReviewed:this.retentionReviewed,retentionReviewDue:this.#p.retentionPlan().reviewDue,pendingAnomalyDrafts:p.pendingAnomalyDrafts,anomalyDrafts:p.anomalyDrafts,weeklyReceipts:p.weeklyReceipts,gate:p.gate,syncStatus:p.syncStatus,ledgerCount:this.#ledger.length,secretsTouched:false};}
 snapshot(){const snap={stage:"Q",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageQSnapshot(snap);return snap;}
}
export function validateStageQSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="Q")throw new Error("快照 stage 須為 Q");
 if(typeof snap.status?.verified!=="boolean"||typeof snap.status?.retentionReviewed!=="boolean")throw new Error("快照 verified/retentionReviewed 須為布林");
 if(snap.status.retentionReviewed&&!snap.status.verified)throw new Error("快照不一致：已保存檢視但未交付驗證");
 if(snap.status.verified&&!snap.status.delivered)throw new Error("快照不一致：已驗證但未交付");
 if(snap.status.delivered&&!snap.status.sealed)throw new Error("快照不一致：已交付但未封印");
 return{ok:true,verified:snap.status.verified,retentionReviewed:snap.status.retentionReviewed,ledgerCount:snap.ledger?.length??0};}
