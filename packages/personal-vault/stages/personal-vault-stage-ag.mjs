// 個人聖櫃階段 AG（2026-12-17）：觸發實跑與三度週期保存檢視執行
// AG 計畫：任一觸發依 AF executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至三度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是三度週期收尾處置執行／四度週期層（包覆 AF）：處置計畫唯讀、
// 收尾處置只准人類且須三度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、四度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAG{
 #af;#now;#ledger=[];#seq=0;#review=null;#record=null;#disposition=null;#disposalApproval=null;#fourth=null;
 constructor({stageAF,now=()=>new Date()}={}){if(!stageAF)throw new Error("須注入 PersonalVaultStageAF");this.#af=stageAF;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirdDispositionExecuted(){return this.#disposition!==null;}
 get thirdDisposalApproved(){return this.#disposalApproval!==null;}
 get fourthCycleStarted(){return this.#fourth!==null;}
 thirdCloseoutExecutionPlan(opts={}){const p=this.#af.thirdRetentionReviewPlan(opts);
  return{...p,stage:"AG",thirdDispositionExecuted:this.thirdDispositionExecuted,thirdDispositionStatus:this.#disposition?.status??null,thirdDisposalApproved:this.thirdDisposalApproved,fourthCycleStarted:this.fourthCycleStarted,canExecuteThirdDisposition:p.thirdCloseoutRecorded&&!this.thirdDispositionExecuted,canApproveThirdDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.thirdDisposalApproved,canStartFourthCycle:this.thirdDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.fourthCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fourthCycleStarted?"四度週期已啟動（每週健康＋90 天輪換）":this.thirdDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"三度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動四度週期"):p.thirdCloseoutRecorded?"人類執行三度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 thirdRetentionReviewPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 thirdArchivePlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 thirdOpsPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 renewedArchivePlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 renewedOpsPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.thirdCloseoutExecutionPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#af.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#af.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#af.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#af.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#af.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#af.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#af.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#af.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#af.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#af.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#af.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#af.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#af.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#af.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#af.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#af.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#af.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#af.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#af.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#af.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#af.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#af.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#af.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#af.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#af.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#af.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#af.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#af.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#af.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#af.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#af.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#af.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#af.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#af.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#af.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#af.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#af.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#af.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#af.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#af.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#af.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#af.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#af.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#af.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#af.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#af.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#af.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#af.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#af.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#af.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#af.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#af.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#af.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#af.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#af.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#af.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 thirdRetentionPlan(){return this.#af.thirdRetentionPlan();}
 reviewThirdRetention(actor,opts={}){const out=this.#af.reviewThirdRetention(actor,opts);if(!this.#review)this.#review=clone(out);this.#log(actor,"review-third-retention",{result:out.idempotent?"idempotent":"reviewed",decision:this.#review.decision,reviewHash:out.reviewHash});return out;}
 thirdCloseoutRecord(actor){const out=this.#af.thirdCloseoutRecord(actor);const idem=!!this.#record;if(!this.#record)this.#record=clone(out);this.#log(actor,"third-closeout-record",{result:idem?"idempotent":"recorded",recordHash:this.#record.recordHash});return idem?{...clone(this.#record),idempotent:true}:clone(this.#record);}
 executeThirdDisposition(actor){if(!isHuman(actor))throw new Error("三度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#record||!this.#review)throw new Error("三度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const d=this.#review.decision;
  this.#disposition={status:d==="renew-90"?"third-renewed-90-scheduled":d==="keep"?"third-kept":"third-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:this.#record.recordHash,reviewHash:this.#review.reviewHash,nextReviewDue:this.#review.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-third-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveThirdDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("三度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准三度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("三度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"third-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-third-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startFourthCycle(actor){if(!isHuman(actor))throw new Error("四度週期啟動只准人類（fail-closed）");
  if(this.#fourth)return{...clone(this.#fourth),idempotent:true};
  if(!this.#disposition)throw new Error("三度週期收尾處置未執行，不可啟動四度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("三度週期提議處置未結案，不可啟動四度週期（fail-closed）");
  this.#fourth={status:"fourth-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#fourth.cycleHash=hashOf(this.#fourth);
  this.#log(actor,"start-fourth-cycle",{result:"active",cycleHash:this.#fourth.cycleHash});
  return clone(this.#fourth);}
 status(){const a=this.#af.status();return{...a,stage:"AG",thirdDispositionExecuted:this.thirdDispositionExecuted,thirdDispositionStatus:this.#disposition?.status??null,thirdDisposalApproved:this.thirdDisposalApproved,fourthCycleStarted:this.fourthCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AG",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAGSnapshot(snap);return snap;}
}
export function validateStageAGSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AG")throw new Error("快照 stage 須為 AG");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourthCycleStarted&&!snap.status.thirdDispositionExecuted)throw new Error("快照不一致：四度週期已啟動但三度週期處置未執行");
 if(snap.status.thirdDispositionExecuted&&!snap.status.thirdCloseoutRecorded)throw new Error("快照不一致：三度週期處置已執行但無三度週期收尾紀錄");
 if(snap.status.thirdCloseoutRecorded&&!snap.status.thirdRetentionReviewed)throw new Error("快照不一致：三度週期收尾紀錄但未保存檢視");
 if(snap.status.thirdRetentionReviewed&&!snap.status.thirdDeliveryVerified)throw new Error("快照不一致：已三度週期保存檢視但未交付驗證");
 if(snap.status.thirdDeliveryVerified&&!snap.status.thirdDelivered)throw new Error("快照不一致：已驗證三度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,thirdDelivered:snap.status.thirdDelivered,thirdDeliveryVerified:snap.status.thirdDeliveryVerified,thirdRetentionReviewed:snap.status.thirdRetentionReviewed,thirdCloseoutRecorded:snap.status.thirdCloseoutRecorded,thirdDispositionExecuted:snap.status.thirdDispositionExecuted,fourthCycleStarted:snap.status.fourthCycleStarted,ledgerCount:snap.ledger?.length??0};}
