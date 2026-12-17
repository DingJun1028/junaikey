// 個人聖櫃階段 U（2026-12-17）：觸發實跑與次週期存證封存執行
// U 計畫：任一觸發依 T executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾紀錄、
// 收尾處置與次週期啟動、次週期運轉檢視與確認書、次週期存證封印與
// 匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是次週期存證交付／保存層（包覆 T）：次週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageU{
 #t;#now;#ledger=[];#seq=0;#cycleDelivery=null;#cycleVerified=null;
 constructor({stageT,now=()=>new Date()}={}){if(!stageT)throw new Error("須注入 PersonalVaultStageT");this.#t=stageT;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get cycleDelivered(){return this.#cycleDelivery!==null;}
 get cycleDeliveryVerified(){return this.#cycleVerified!==null;}
 cycleDeliveryPlan(opts={}){const p=this.#t.cycleArchivePlan(opts);
  return{at:this.#now().toISOString(),stage:"U",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:p.delivered,verified:p.verified,retentionReviewed:p.retentionReviewed,retentionDecision:p.retentionDecision,closeoutRecorded:p.closeoutRecorded,dispositionExecuted:p.dispositionExecuted,dispositionStatus:p.dispositionStatus,disposalApproved:p.disposalApproved,nextCycleStarted:p.nextCycleStarted,cycleWeeklyRuns:p.cycleWeeklyRuns,cycleReviewed:p.cycleReviewed,certificateIssued:p.certificateIssued,cycleSealed:p.cycleSealed,cyclePackageExported:p.cyclePackageExported,cycleDelivered:this.cycleDelivered,cycleDeliveryVerified:this.cycleDeliveryVerified,cycleRetentionReviewDue:this.#cycleDelivery?.retentionReviewDue??null,nextReviewDue:p.nextReviewDue,canRunCycleOps:p.canRunCycleOps,canCycleReview:p.canCycleReview,canSealCycleArchive:p.canSealCycleArchive,canExportCyclePackage:p.canExportCyclePackage,canDeliverCycle:p.cyclePackageExported&&!this.cycleDelivered,canVerifyCycleDelivery:this.cycleDelivered&&!this.cycleDeliveryVerified,canExecuteDisposition:p.canExecuteDisposition,canStartNextCycle:p.canStartNextCycle,canConfirmActivation:p.canConfirmActivation,canSeal:p.canSeal,canDeliver:p.canDeliver,canReviewRetention:p.canReviewRetention,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.cycleDeliveryVerified?"次週期存證已交付驗證（90 天保存檢視）":this.cycleDelivered?"驗證次週期存證交付雜湊":p.cyclePackageExported?"登記次週期存證交付目的地":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#t.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#t.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#t.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#t.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run});return out;}
 anomalyDrafts(){return this.#t.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#t.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#t.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){const out=this.#t.sealArchive(actor);this.#log(actor,"seal-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportEvidencePackage(actor){const out=this.#t.exportEvidencePackage(actor);this.#log(actor,"export-evidence",{result:"exported",packageHash:out.packageHash});return out;}
 deliverEvidence(actor,opts={}){const out=this.#t.deliverEvidence(actor,opts);this.#log(actor,"deliver-evidence",{result:out.idempotent?"idempotent":"registered",deliveryHash:out.deliveryHash});return out;}
 verifyDelivery(actor,opts={}){const out=this.#t.verifyDelivery(actor,opts);this.#log(actor,"verify-delivery",{result:out.idempotent?"idempotent":"verified",verificationHash:out.verificationHash});return out;}
 retentionPlan(){return this.#t.retentionPlan();}
 retentionReviewPlan(opts={}){return this.#t.retentionReviewPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.#t.closeoutExecutionPlan(opts);}
 cycleOpsPlan(opts={}){return this.#t.cycleOpsPlan(opts);}
 cycleArchivePlan(opts={}){return this.#t.cycleArchivePlan(opts);}
 reviewRetention(actor,opts={}){const out=this.#t.reviewRetention(actor,opts);this.#log(actor,"review-retention",{result:out.idempotent?"idempotent":"reviewed",decision:out.decision,reviewHash:out.reviewHash});return out;}
 closeoutRecord(actor){const out=this.#t.closeoutRecord(actor);this.#log(actor,"closeout-record",{result:"recorded",recordHash:out.recordHash});return out;}
 executeDisposition(actor){const out=this.#t.executeDisposition(actor);this.#log(actor,"execute-disposition",{result:out.idempotent?"idempotent":out.status,decision:out.decision,dispositionHash:out.dispositionHash});return out;}
 approveDisposalProposal(actor,opts={}){const out=this.#t.approveDisposalProposal(actor,opts);this.#log(actor,"approve-disposal-proposal",{result:out.idempotent?"idempotent":"approved-not-deleted",approvalHash:out.approvalHash});return out;}
 startNextCycle(actor){const out=this.#t.startNextCycle(actor);this.#log(actor,"start-next-cycle",{result:out.idempotent?"idempotent":"active",cycleHash:out.cycleHash});return out;}
 cycleWeeklyOps(actor,opts={}){const out=this.#t.cycleWeeklyOps(actor,opts);this.#log(actor,"cycle-weekly-ops",{result:out.notify?"notify":"quiet",cycleRun:out.cycleRun,receiptHash:out.receiptHash});return out;}
 cycleOpsReview(actor,opts={}){const out=this.#t.cycleOpsReview(actor,opts);this.#log(actor,"cycle-ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 cycleCertificate(actor){const out=this.#t.cycleCertificate(actor);this.#log(actor,"cycle-certificate",{result:out.idempotent?"idempotent":"issued",certificateHash:out.certificateHash});return out;}
 sealCycleArchive(actor){const out=this.#t.sealCycleArchive(actor);this.#log(actor,"seal-cycle-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportCycleEvidencePackage(actor){const out=this.#t.exportCycleEvidencePackage(actor);this.#log(actor,"export-cycle-evidence",{result:out.idempotent?"idempotent":"exported",packageHash:out.packageHash});return out;}
 deliverCycleEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("次週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#cycleDelivery)return{...clone(this.#cycleDelivery),idempotent:true};
  if(!this.#t.cycleArchivePlan().cyclePackageExported)throw new Error("次週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#t.exportCycleEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#cycleDelivery={status:"cycle-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#cycleDelivery.deliveryHash=hashOf(this.#cycleDelivery);
  this.#log(actor,"deliver-cycle-evidence",{result:"registered",deliveryHash:this.#cycleDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#cycleDelivery);}
 verifyCycleDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("次週期存證交付驗證只准人類（fail-closed）");
  if(!this.#cycleDelivery)throw new Error("次週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#cycleVerified)return{...clone(this.#cycleVerified),idempotent:true};
  if(packageHash!==this.#cycleDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#cycleVerified={status:"cycle-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#cycleDelivery.deliveryHash,retentionReviewDue:this.#cycleDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#cycleVerified.verificationHash=hashOf(this.#cycleVerified);
  this.#log(actor,"verify-cycle-delivery",{result:"verified",verificationHash:this.#cycleVerified.verificationHash});
  return clone(this.#cycleVerified);}
 cycleRetentionPlan(){if(!this.#cycleDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"次週期存證交付後排 90 天保存檢視"};
  return{status:this.#cycleVerified?"active":"pending-verification",reviewDue:this.#cycleDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const r=this.#t.status();return{stage:"U",phase:r.phase,confirmed:r.confirmed,reviewed:r.reviewed,sealed:r.sealed,delivered:r.delivered,verified:r.verified,retentionReviewed:r.retentionReviewed,retentionDecision:r.retentionDecision,closeoutRecorded:r.closeoutRecorded,dispositionExecuted:r.dispositionExecuted,disposalApproved:r.disposalApproved,nextCycleStarted:r.nextCycleStarted,cycleWeeklyRuns:r.cycleWeeklyRuns,cycleReviewed:r.cycleReviewed,certificateIssued:r.certificateIssued,cycleSealed:r.cycleSealed,cyclePackageExported:r.cyclePackageExported,cycleDelivered:this.cycleDelivered,cycleDeliveryVerified:this.cycleDeliveryVerified,cycleRetentionReviewDue:this.#cycleDelivery?.retentionReviewDue??null,retentionReviewDue:r.retentionReviewDue,pendingAnomalyDrafts:r.pendingAnomalyDrafts,anomalyDrafts:r.anomalyDrafts,weeklyReceipts:r.weeklyReceipts,gate:r.gate,syncStatus:r.syncStatus,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"U",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageUSnapshot(snap);return snap;}
}
export function validateStageUSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="U")throw new Error("快照 stage 須為 U");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.cycleDeliveryVerified&&!snap.status.cycleDelivered)throw new Error("快照不一致：已驗證次週期交付但未交付");
 if(snap.status.cycleDelivered&&!snap.status.cyclePackageExported)throw new Error("快照不一致：已交付次週期存證但未匯出");
 if(snap.status.cyclePackageExported&&!snap.status.cycleSealed)throw new Error("快照不一致：已匯出次週期存證包但未封印");
 if(snap.status.cycleSealed&&!snap.status.certificateIssued)throw new Error("快照不一致：已封印次週期存證但未產確認書");
 if(snap.status.certificateIssued&&!snap.status.cycleReviewed)throw new Error("快照不一致：已產確認書但未次週期檢視");
 if(snap.status.cycleReviewed&&!snap.status.nextCycleStarted)throw new Error("快照不一致：已次週期檢視但次週期未啟動");
 if(snap.status.nextCycleStarted&&!snap.status.dispositionExecuted)throw new Error("快照不一致：次週期已啟動但處置未執行");
 if(snap.status.dispositionExecuted&&!snap.status.closeoutRecorded)throw new Error("快照不一致：處置已執行但無收尾紀錄");
 if(snap.status.closeoutRecorded&&!snap.status.retentionReviewed)throw new Error("快照不一致：收尾紀錄但未保存檢視");
 if(snap.status.retentionReviewed&&!snap.status.verified)throw new Error("快照不一致：已保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,cycleSealed:snap.status.cycleSealed,cycleDelivered:snap.status.cycleDelivered,cycleDeliveryVerified:snap.status.cycleDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
