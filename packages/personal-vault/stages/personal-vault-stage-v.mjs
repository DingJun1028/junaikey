// 個人聖櫃階段 V（2026-12-17）：觸發實跑與次週期存證交付執行
// V 計畫：任一觸發依 U executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾紀錄、
// 收尾處置與次週期啟動、次週期運轉檢視與確認書、次週期存證封印與
// 匯出、次週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是次週期保存檢視執行／收尾紀錄層（包覆 U）：檢視計畫唯讀、
// 到期檢視只准人類且須次週期交付驗證後（續存 90 天／維持／提議處置
// 只登記不刪除）、未到期拒檢視、次週期收尾紀錄須檢視完成後產出，
// 不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
export class PersonalVaultStageV{
 #u;#now;#ledger=[];#seq=0;#cycleReview=null;#cycleCloseout=null;
 constructor({stageU,now=()=>new Date()}={}){if(!stageU)throw new Error("須注入 PersonalVaultStageU");this.#u=stageU;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get cycleRetentionReviewed(){return this.#cycleReview!==null;}
 get cycleCloseoutRecorded(){return this.#cycleCloseout!==null;}
 cycleRetentionReviewPlan(opts={}){const p=this.#u.cycleDeliveryPlan(opts);const r=this.#u.cycleRetentionPlan();
  const due=r.reviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{at:this.#now().toISOString(),stage:"V",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:p.delivered,verified:p.verified,retentionReviewed:p.retentionReviewed,retentionDecision:p.retentionDecision,closeoutRecorded:p.closeoutRecorded,dispositionExecuted:p.dispositionExecuted,dispositionStatus:p.dispositionStatus,disposalApproved:p.disposalApproved,nextCycleStarted:p.nextCycleStarted,cycleWeeklyRuns:p.cycleWeeklyRuns,cycleReviewed:p.cycleReviewed,certificateIssued:p.certificateIssued,cycleSealed:p.cycleSealed,cyclePackageExported:p.cyclePackageExported,cycleDelivered:p.cycleDelivered,cycleDeliveryVerified:p.cycleDeliveryVerified,cycleRetentionReviewed:this.cycleRetentionReviewed,cycleRetentionDecision:this.#cycleReview?.decision??null,cycleCloseoutRecorded:this.cycleCloseoutRecorded,cycleRetentionStatus:r.status,cycleRetentionReviewDue:due,cycleNextReviewDue:this.#cycleReview?.nextReviewDue??null,cycleDueReached:dueReached,canReviewCycleRetention:p.cycleDeliveryVerified&&dueReached&&!this.cycleRetentionReviewed,canCycleCloseout:this.cycleRetentionReviewed&&!this.cycleCloseoutRecorded,nextReviewDue:p.nextReviewDue,canRunCycleOps:p.canRunCycleOps,canCycleReview:p.canCycleReview,canSealCycleArchive:p.canSealCycleArchive,canExportCyclePackage:p.canExportCyclePackage,canDeliverCycle:p.canDeliverCycle,canVerifyCycleDelivery:p.canVerifyCycleDelivery,canExecuteDisposition:p.canExecuteDisposition,canStartNextCycle:p.canStartNextCycle,canConfirmActivation:p.canConfirmActivation,canSeal:p.canSeal,canDeliver:p.canDeliver,canReviewRetention:p.canReviewRetention,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.cycleCloseoutRecorded?"次週期收尾紀錄已產出（收尾處置／再次週期）":this.cycleRetentionReviewed?"次週期保存檢視已登記，收尾紀錄可產出":p.cycleDeliveryVerified?(dueReached?"人類執行次週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`次週期保存檢視未到期（${due}），維持次週期運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#u.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#u.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#u.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#u.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run});return out;}
 anomalyDrafts(){return this.#u.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#u.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#u.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){const out=this.#u.sealArchive(actor);this.#log(actor,"seal-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportEvidencePackage(actor){const out=this.#u.exportEvidencePackage(actor);this.#log(actor,"export-evidence",{result:"exported",packageHash:out.packageHash});return out;}
 deliverEvidence(actor,opts={}){const out=this.#u.deliverEvidence(actor,opts);this.#log(actor,"deliver-evidence",{result:out.idempotent?"idempotent":"registered",deliveryHash:out.deliveryHash});return out;}
 verifyDelivery(actor,opts={}){const out=this.#u.verifyDelivery(actor,opts);this.#log(actor,"verify-delivery",{result:out.idempotent?"idempotent":"verified",verificationHash:out.verificationHash});return out;}
 retentionPlan(){return this.#u.retentionPlan();}
 retentionReviewPlan(opts={}){return this.#u.retentionReviewPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.#u.closeoutExecutionPlan(opts);}
 cycleOpsPlan(opts={}){return this.#u.cycleOpsPlan(opts);}
 cycleArchivePlan(opts={}){return this.#u.cycleArchivePlan(opts);}
 cycleDeliveryPlan(opts={}){return this.#u.cycleDeliveryPlan(opts);}
 reviewRetention(actor,opts={}){const out=this.#u.reviewRetention(actor,opts);this.#log(actor,"review-retention",{result:out.idempotent?"idempotent":"reviewed",decision:out.decision,reviewHash:out.reviewHash});return out;}
 closeoutRecord(actor){const out=this.#u.closeoutRecord(actor);this.#log(actor,"closeout-record",{result:"recorded",recordHash:out.recordHash});return out;}
 executeDisposition(actor){const out=this.#u.executeDisposition(actor);this.#log(actor,"execute-disposition",{result:out.idempotent?"idempotent":out.status,decision:out.decision,dispositionHash:out.dispositionHash});return out;}
 approveDisposalProposal(actor,opts={}){const out=this.#u.approveDisposalProposal(actor,opts);this.#log(actor,"approve-disposal-proposal",{result:out.idempotent?"idempotent":"approved-not-deleted",approvalHash:out.approvalHash});return out;}
 startNextCycle(actor){const out=this.#u.startNextCycle(actor);this.#log(actor,"start-next-cycle",{result:out.idempotent?"idempotent":"active",cycleHash:out.cycleHash});return out;}
 cycleWeeklyOps(actor,opts={}){const out=this.#u.cycleWeeklyOps(actor,opts);this.#log(actor,"cycle-weekly-ops",{result:out.notify?"notify":"quiet",cycleRun:out.cycleRun,receiptHash:out.receiptHash});return out;}
 cycleOpsReview(actor,opts={}){const out=this.#u.cycleOpsReview(actor,opts);this.#log(actor,"cycle-ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 cycleCertificate(actor){const out=this.#u.cycleCertificate(actor);this.#log(actor,"cycle-certificate",{result:out.idempotent?"idempotent":"issued",certificateHash:out.certificateHash});return out;}
 sealCycleArchive(actor){const out=this.#u.sealCycleArchive(actor);this.#log(actor,"seal-cycle-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportCycleEvidencePackage(actor){const out=this.#u.exportCycleEvidencePackage(actor);this.#log(actor,"export-cycle-evidence",{result:out.idempotent?"idempotent":"exported",packageHash:out.packageHash});return out;}
 deliverCycleEvidence(actor,opts={}){const out=this.#u.deliverCycleEvidence(actor,opts);this.#log(actor,"deliver-cycle-evidence",{result:out.idempotent?"idempotent":"registered",deliveryHash:out.deliveryHash,retentionReviewDue:out.retentionReviewDue});return out;}
 verifyCycleDelivery(actor,opts={}){const out=this.#u.verifyCycleDelivery(actor,opts);this.#log(actor,"verify-cycle-delivery",{result:out.idempotent?"idempotent":"verified",verificationHash:out.verificationHash});return out;}
 cycleRetentionPlan(){return this.#u.cycleRetentionPlan();}
 reviewCycleRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("次週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("次週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#cycleReview)return{...clone(this.#cycleReview),idempotent:true};
  const plan=this.cycleRetentionReviewPlan();
  if(!plan.cycleDeliveryVerified)throw new Error("次週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.cycleDueReached)throw new Error(`次週期保存檢視未到期（${plan.cycleRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.cycleRetentionReviewDue;
  this.#cycleReview={status:"cycle-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.cycleRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#cycleReview.reviewHash=hashOf(this.#cycleReview);
  this.#log(actor,"review-cycle-retention",{result:"reviewed",decision,reviewHash:this.#cycleReview.reviewHash});
  return clone(this.#cycleReview);}
 cycleCloseoutRecord(actor){if(!isHuman(actor))throw new Error("次週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#cycleCloseout)return{...clone(this.#cycleCloseout),idempotent:true};
  if(!this.#cycleReview)throw new Error("次週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#cycleCloseout={status:"cycle-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#cycleReview.decision,reviewHash:this.#cycleReview.reviewHash,nextReviewDue:this.#cycleReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#cycleCloseout.recordHash=hashOf(this.#cycleCloseout);
  this.#log(actor,"cycle-closeout-record",{result:"recorded",recordHash:this.#cycleCloseout.recordHash});
  return clone(this.#cycleCloseout);}
 status(){const r=this.#u.status();return{stage:"V",phase:r.phase,confirmed:r.confirmed,reviewed:r.reviewed,sealed:r.sealed,delivered:r.delivered,verified:r.verified,retentionReviewed:r.retentionReviewed,retentionDecision:r.retentionDecision,closeoutRecorded:r.closeoutRecorded,dispositionExecuted:r.dispositionExecuted,disposalApproved:r.disposalApproved,nextCycleStarted:r.nextCycleStarted,cycleWeeklyRuns:r.cycleWeeklyRuns,cycleReviewed:r.cycleReviewed,certificateIssued:r.certificateIssued,cycleSealed:r.cycleSealed,cyclePackageExported:r.cyclePackageExported,cycleDelivered:r.cycleDelivered,cycleDeliveryVerified:r.cycleDeliveryVerified,cycleRetentionReviewed:this.cycleRetentionReviewed,cycleRetentionDecision:this.#cycleReview?.decision??null,cycleCloseoutRecorded:this.cycleCloseoutRecorded,cycleRetentionReviewDue:r.cycleRetentionReviewDue,cycleNextReviewDue:this.#cycleReview?.nextReviewDue??null,retentionReviewDue:r.retentionReviewDue,pendingAnomalyDrafts:r.pendingAnomalyDrafts,anomalyDrafts:r.anomalyDrafts,weeklyReceipts:r.weeklyReceipts,gate:r.gate,syncStatus:r.syncStatus,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"V",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageVSnapshot(snap);return snap;}
}
export function validateStageVSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="V")throw new Error("快照 stage 須為 V");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.cycleCloseoutRecorded&&!snap.status.cycleRetentionReviewed)throw new Error("快照不一致：次週期收尾紀錄但未保存檢視");
 if(snap.status.cycleRetentionReviewed&&!snap.status.cycleDeliveryVerified)throw new Error("快照不一致：已次週期保存檢視但未交付驗證");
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
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,cycleSealed:snap.status.cycleSealed,cycleDelivered:snap.status.cycleDelivered,cycleDeliveryVerified:snap.status.cycleDeliveryVerified,cycleRetentionReviewed:snap.status.cycleRetentionReviewed,cycleCloseoutRecorded:snap.status.cycleCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
