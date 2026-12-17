// 個人聖櫃階段 T（2026-12-17）：觸發實跑與次週期運轉執行
// T 計畫：任一觸發依 S executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週 weeklyOpsExecute、異常逐項處置、opsReview、sealArchive、
// deliverEvidence／verifyDelivery，到期 reviewRetention 產 closeoutRecord，
// executeDisposition、startNextCycle，次週期 cycleWeeklyOps／
// cycleOpsReview／cycleCertificate；未觸發維持 waiting-triggers，不開 PR。
// 本模組是次週期存證封存層（包覆 S）：次週期封存計畫唯讀、確認書後
// 人類封印次週期存證、封印後才匯出次週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageT{
 #s;#now;#ledger=[];#seq=0;#cycleSeal=null;#cyclePackage=null;
 constructor({stageS,now=()=>new Date()}={}){if(!stageS)throw new Error("須注入 PersonalVaultStageS");this.#s=stageS;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get cycleSealed(){return this.#cycleSeal!==null;}
 cycleArchivePlan(opts={}){const p=this.#s.cycleOpsPlan(opts);
  return{at:this.#now().toISOString(),stage:"T",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:p.delivered,verified:p.verified,retentionReviewed:p.retentionReviewed,retentionDecision:p.retentionDecision,closeoutRecorded:p.closeoutRecorded,dispositionExecuted:p.dispositionExecuted,dispositionStatus:p.dispositionStatus,disposalApproved:p.disposalApproved,nextCycleStarted:p.nextCycleStarted,cycleWeeklyRuns:p.cycleWeeklyRuns,cycleReviewed:p.cycleReviewed,certificateIssued:p.certificateIssued,cycleSealed:this.cycleSealed,cyclePackageExported:this.#cyclePackage!==null,nextReviewDue:p.nextReviewDue,canRunCycleOps:p.canRunCycleOps,canCycleReview:p.canCycleReview,canSealCycleArchive:p.certificateIssued&&!this.cycleSealed,canExportCyclePackage:this.cycleSealed,canExecuteDisposition:p.canExecuteDisposition,canStartNextCycle:p.canStartNextCycle,canConfirmActivation:p.canConfirmActivation,canSeal:p.canSeal,canDeliver:p.canDeliver,canReviewRetention:p.canReviewRetention,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#cyclePackage?"次週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.cycleSealed?"匯出次週期存證包（核對封印雜湊）":p.certificateIssued?"人類封印次週期存證":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#s.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#s.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#s.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#s.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run});return out;}
 anomalyDrafts(){return this.#s.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#s.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#s.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){const out=this.#s.sealArchive(actor);this.#log(actor,"seal-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportEvidencePackage(actor){const out=this.#s.exportEvidencePackage(actor);this.#log(actor,"export-evidence",{result:"exported",packageHash:out.packageHash});return out;}
 deliverEvidence(actor,opts={}){const out=this.#s.deliverEvidence(actor,opts);this.#log(actor,"deliver-evidence",{result:out.idempotent?"idempotent":"registered",deliveryHash:out.deliveryHash});return out;}
 verifyDelivery(actor,opts={}){const out=this.#s.verifyDelivery(actor,opts);this.#log(actor,"verify-delivery",{result:out.idempotent?"idempotent":"verified",verificationHash:out.verificationHash});return out;}
 retentionPlan(){return this.#s.retentionPlan();}
 retentionReviewPlan(opts={}){return this.#s.retentionReviewPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.#s.closeoutExecutionPlan(opts);}
 cycleOpsPlan(opts={}){return this.#s.cycleOpsPlan(opts);}
 reviewRetention(actor,opts={}){const out=this.#s.reviewRetention(actor,opts);this.#log(actor,"review-retention",{result:out.idempotent?"idempotent":"reviewed",decision:out.decision,reviewHash:out.reviewHash});return out;}
 closeoutRecord(actor){const out=this.#s.closeoutRecord(actor);this.#log(actor,"closeout-record",{result:"recorded",recordHash:out.recordHash});return out;}
 executeDisposition(actor){const out=this.#s.executeDisposition(actor);this.#log(actor,"execute-disposition",{result:out.idempotent?"idempotent":out.status,decision:out.decision,dispositionHash:out.dispositionHash});return out;}
 approveDisposalProposal(actor,opts={}){const out=this.#s.approveDisposalProposal(actor,opts);this.#log(actor,"approve-disposal-proposal",{result:out.idempotent?"idempotent":"approved-not-deleted",approvalHash:out.approvalHash});return out;}
 startNextCycle(actor){const out=this.#s.startNextCycle(actor);this.#log(actor,"start-next-cycle",{result:out.idempotent?"idempotent":"active",cycleHash:out.cycleHash});return out;}
 cycleWeeklyOps(actor,opts={}){const out=this.#s.cycleWeeklyOps(actor,opts);this.#log(actor,"cycle-weekly-ops",{result:out.notify?"notify":"quiet",cycleRun:out.cycleRun,receiptHash:out.receiptHash});return out;}
 cycleOpsReview(actor,opts={}){const out=this.#s.cycleOpsReview(actor,opts);this.#log(actor,"cycle-ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 cycleCertificate(actor){const out=this.#s.cycleCertificate(actor);this.#log(actor,"cycle-certificate",{result:out.idempotent?"idempotent":"issued",certificateHash:out.certificateHash});return out;}
 sealCycleArchive(actor){if(!isHuman(actor))throw new Error("次週期存證封印只准人類（fail-closed）");
  if(this.#cycleSeal)return{...clone(this.#cycleSeal),idempotent:true};
  if(!this.#s.cycleOpsPlan().certificateIssued)throw new Error("次週期確認書未產出，不可封印次週期存證（fail-closed）");
  const archive={stage:"T",cycleWeeklyRuns:this.#s.status().cycleWeeklyRuns,certificateIssued:true,deleted:false,secretsTouched:false};
  this.#cycleSeal={status:"cycle-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#cycleSeal.sealHash=hashOf(this.#cycleSeal);
  this.#log(actor,"seal-cycle-archive",{result:"sealed",sealHash:this.#cycleSeal.sealHash,archiveHash:this.#cycleSeal.archiveHash});
  return clone(this.#cycleSeal);}
 exportCycleEvidencePackage(actor){if(!isHuman(actor))throw new Error("次週期存證包匯出只准人類（fail-closed）");
  if(!this.#cycleSeal)throw new Error("次週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#cyclePackage)return{...clone(this.#cyclePackage),idempotent:true};
  this.#cyclePackage={status:"cycle-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#cycleSeal.archiveHash,sealHash:this.#cycleSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#cyclePackage.packageHash=hashOf(this.#cyclePackage);
  if(this.#cyclePackage.archiveHash!==this.#cycleSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-cycle-evidence",{result:"exported",packageHash:this.#cyclePackage.packageHash});
  return clone(this.#cyclePackage);}
 status(){const r=this.#s.status();return{stage:"T",phase:r.phase,confirmed:r.confirmed,reviewed:r.reviewed,sealed:r.sealed,delivered:r.delivered,verified:r.verified,retentionReviewed:r.retentionReviewed,retentionDecision:r.retentionDecision,closeoutRecorded:r.closeoutRecorded,dispositionExecuted:r.dispositionExecuted,disposalApproved:r.disposalApproved,nextCycleStarted:r.nextCycleStarted,cycleWeeklyRuns:r.cycleWeeklyRuns,cycleReviewed:r.cycleReviewed,certificateIssued:r.certificateIssued,cycleSealed:this.cycleSealed,cyclePackageExported:this.#cyclePackage!==null,retentionReviewDue:r.retentionReviewDue,pendingAnomalyDrafts:r.pendingAnomalyDrafts,anomalyDrafts:r.anomalyDrafts,weeklyReceipts:r.weeklyReceipts,gate:r.gate,syncStatus:r.syncStatus,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"T",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageTSnapshot(snap);return snap;}
}
export function validateStageTSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="T")throw new Error("快照 stage 須為 T");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.cyclePackageExported&&!snap.status.cycleSealed)throw new Error("快照不一致：已匯出次週期存證包但未封印");
 if(snap.status.cycleSealed&&!snap.status.certificateIssued)throw new Error("快照不一致：已封印次週期存證但未產確認書");
 if(snap.status.certificateIssued&&!snap.status.cycleReviewed)throw new Error("快照不一致：已產確認書但未次週期檢視");
 if(snap.status.cycleReviewed&&!snap.status.nextCycleStarted)throw new Error("快照不一致：已次週期檢視但次週期未啟動");
 if(snap.status.nextCycleStarted&&!snap.status.dispositionExecuted)throw new Error("快照不一致：次週期已啟動但處置未執行");
 if(snap.status.dispositionExecuted&&!snap.status.closeoutRecorded)throw new Error("快照不一致：處置已執行但無收尾紀錄");
 if(snap.status.closeoutRecorded&&!snap.status.retentionReviewed)throw new Error("快照不一致：收尾紀錄但未保存檢視");
 if(snap.status.retentionReviewed&&!snap.status.verified)throw new Error("快照不一致：已保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,cycleSealed:snap.status.cycleSealed,ledgerCount:snap.ledger?.length??0};}
