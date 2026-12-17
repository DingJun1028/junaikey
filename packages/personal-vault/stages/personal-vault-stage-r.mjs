// 個人聖櫃階段 R（2026-12-17）：觸發實跑與常態運轉保存檢視執行
// R 計畫：任一觸發依 Q executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週 weeklyOpsExecute、異常逐項處置、opsReview、sealArchive、
// deliverEvidence／verifyDelivery，到期 reviewRetention 並產 closeoutRecord；
// 未觸發維持 waiting-triggers，不開 PR。
// 本模組是收尾處置執行／次週期層（包覆 Q）：處置計畫唯讀、收尾後依
// 保存檢視決定執行（renew-90 續存排程／keep 維持／propose-dispose 只產
// 處置提案草稿不刪除），處置提案另須人類逐項核准且核准≠刪除，
// 次週期啟動只准人類，不假造完成、不收密鑰值。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageR{
 #q;#now;#ledger=[];#seq=0;#review=null;#record=null;#disposition=null;#disposalApproval=null;#cycle=null;
 constructor({stageQ,now=()=>new Date()}={}){if(!stageQ)throw new Error("須注入 PersonalVaultStageQ");this.#q=stageQ;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get dispositionExecuted(){return this.#disposition!==null;}
 get nextCycleStarted(){return this.#cycle!==null;}
 closeoutExecutionPlan(opts={}){const p=this.#q.retentionReviewPlan(opts);
  return{at:this.#now().toISOString(),stage:"R",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:p.delivered,verified:p.verified,retentionReviewed:p.retentionReviewed,retentionDecision:this.#review?.decision??null,closeoutRecorded:this.#record!==null,dispositionExecuted:this.dispositionExecuted,dispositionStatus:this.#disposition?.status??null,disposalApproved:this.#disposalApproval!==null,nextCycleStarted:this.nextCycleStarted,nextReviewDue:this.#review?.nextReviewDue??p.retentionReviewDue,canExecuteDisposition:this.#record!==null&&!this.dispositionExecuted,canStartNextCycle:this.dispositionExecuted&&this.#disposition?.decision!=="propose-dispose"&&!this.nextCycleStarted,canConfirmActivation:p.canConfirmActivation,canSeal:p.canSeal,canDeliver:p.canDeliver,canReviewRetention:p.canReviewRetention,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.nextCycleStarted?"次週期常態運轉中（每週健康＋90 天輪換／保存檢視）":this.dispositionExecuted?(this.#disposition.decision==="propose-dispose"?"處置提案待人類逐項核准（核准≠刪除，實際處置另行核准）":"人類啟動次週期常態運轉"):this.#record?"人類執行收尾處置（依保存檢視決定，不自動刪除）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#q.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#q.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#q.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#q.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run});return out;}
 anomalyDrafts(){return this.#q.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#q.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#q.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){const out=this.#q.sealArchive(actor);this.#log(actor,"seal-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportEvidencePackage(actor){const out=this.#q.exportEvidencePackage(actor);this.#log(actor,"export-evidence",{result:"exported",packageHash:out.packageHash});return out;}
 deliverEvidence(actor,opts={}){const out=this.#q.deliverEvidence(actor,opts);this.#log(actor,"deliver-evidence",{result:out.idempotent?"idempotent":"registered",deliveryHash:out.deliveryHash});return out;}
 verifyDelivery(actor,opts={}){const out=this.#q.verifyDelivery(actor,opts);this.#log(actor,"verify-delivery",{result:out.idempotent?"idempotent":"verified",verificationHash:out.verificationHash});return out;}
 retentionPlan(){return this.#q.retentionPlan();}
 retentionReviewPlan(opts={}){return this.#q.retentionReviewPlan(opts);}
 reviewRetention(actor,opts={}){const out=this.#q.reviewRetention(actor,opts);if(!this.#review)this.#review=clone(out);this.#log(actor,"review-retention",{result:out.idempotent?"idempotent":"reviewed",decision:this.#review.decision,reviewHash:out.reviewHash});return out;}
 closeoutRecord(actor){const out=this.#q.closeoutRecord(actor);if(!this.#record)this.#record=clone(out);this.#log(actor,"closeout-record",{result:"recorded",recordHash:this.#record.recordHash});return clone(this.#record);}
 executeDisposition(actor){if(!isHuman(actor))throw new Error("收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#record||!this.#review)throw new Error("收尾紀錄未產出，不可執行處置（fail-closed）");
  const d=this.#review.decision;
  this.#disposition={status:d==="renew-90"?"renewed-90-scheduled":d==="keep"?"kept":"disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:this.#record.recordHash,reviewHash:this.#review.reviewHash,nextReviewDue:this.#review.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startNextCycle(actor){if(!isHuman(actor))throw new Error("次週期啟動只准人類（fail-closed）");
  if(this.#cycle)return{...clone(this.#cycle),idempotent:true};
  if(!this.#disposition)throw new Error("收尾處置未執行，不可啟動次週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("提議處置未結案，不可啟動次週期（fail-closed）");
  this.#cycle={status:"next-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#cycle.cycleHash=hashOf(this.#cycle);
  this.#log(actor,"start-next-cycle",{result:"active",cycleHash:this.#cycle.cycleHash});
  return clone(this.#cycle);}
 status(){const q=this.#q.status();return{stage:"R",phase:q.phase,confirmed:q.confirmed,reviewed:q.reviewed,sealed:q.sealed,delivered:q.delivered,verified:q.verified,retentionReviewed:q.retentionReviewed,retentionDecision:this.#review?.decision??null,closeoutRecorded:this.#record!==null,dispositionExecuted:this.dispositionExecuted,disposalApproved:this.#disposalApproval!==null,nextCycleStarted:this.nextCycleStarted,retentionReviewDue:this.#review?.nextReviewDue??q.retentionReviewDue,pendingAnomalyDrafts:q.pendingAnomalyDrafts,anomalyDrafts:q.anomalyDrafts,weeklyReceipts:q.weeklyReceipts,gate:q.gate,syncStatus:q.syncStatus,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"R",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageRSnapshot(snap);return snap;}
}
export function validateStageRSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="R")throw new Error("快照 stage 須為 R");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.nextCycleStarted&&!snap.status.dispositionExecuted)throw new Error("快照不一致：次週期已啟動但處置未執行");
 if(snap.status.dispositionExecuted&&!snap.status.closeoutRecorded)throw new Error("快照不一致：處置已執行但無收尾紀錄");
 if(snap.status.closeoutRecorded&&!snap.status.retentionReviewed)throw new Error("快照不一致：收尾紀錄但未保存檢視");
 if(snap.status.retentionReviewed&&!snap.status.verified)throw new Error("快照不一致：已保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,verified:snap.status.verified,dispositionExecuted:snap.status.dispositionExecuted,nextCycleStarted:snap.status.nextCycleStarted,ledgerCount:snap.ledger?.length??0};}
