// 個人聖櫃階段 AQ（2026-12-17）：觸發實跑與五度週期保存檢視執行
// AQ 計畫：任一觸發依 AP executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至五度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是五度週期收尾處置執行／六度週期層（包覆 AP）：處置計畫唯讀、
// 收尾處置只准人類且須五度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、六度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAQ{
 #ap;#now;#ledger=[];#seq=0;#review=null;#record=null;#disposition=null;#disposalApproval=null;#sixth=null;
 constructor({stageAP,now=()=>new Date()}={}){if(!stageAP)throw new Error("須注入 PersonalVaultStageAP");this.#ap=stageAP;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fifthSealed(){return this.#ap.fifthSealed;}
 get fifthPackageExported(){return this.#ap.fifthPackageExported;}
 get fifthDelivered(){return this.#ap.fifthDelivered;}
 get fifthDeliveryVerified(){return this.#ap.fifthDeliveryVerified;}
 get fifthRetentionReviewed(){return this.#ap.fifthRetentionReviewed;}
 get fifthCloseoutRecorded(){return this.#ap.fifthCloseoutRecorded;}
 get fifthDispositionExecuted(){return this.#disposition!==null;}
 get fifthDisposalApproved(){return this.#disposalApproval!==null;}
 get sixthCycleStarted(){return this.#sixth!==null;}
 fifthCloseoutExecutionPlan(opts={}){const p=this.#ap.fifthRetentionReviewPlan(opts);
  return{...p,stage:"AQ",fifthDispositionExecuted:this.fifthDispositionExecuted,fifthDispositionStatus:this.#disposition?.status??null,fifthDisposalApproved:this.fifthDisposalApproved,sixthCycleStarted:this.sixthCycleStarted,canExecuteFifthDisposition:p.fifthCloseoutRecorded&&!this.fifthDispositionExecuted,canApproveFifthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.fifthDisposalApproved,canStartSixthCycle:this.fifthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.sixthCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.sixthCycleStarted?"六度週期已啟動（每週健康＋90 天輪換）":this.fifthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"五度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動六度週期"):p.fifthCloseoutRecorded?"人類執行五度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 fifthRetentionReviewPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fifthArchivePlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fifthOpsPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fourthArchivePlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 fourthOpsPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 thirdArchivePlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 thirdOpsPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 renewedArchivePlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 renewedOpsPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 retentionReviewPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 cycleOpsPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 cycleArchivePlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.fifthCloseoutExecutionPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ap.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 retentionPlan(){return this.#ap.retentionPlan();}
 cycleRetentionPlan(){return this.#ap.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#ap.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#ap.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#ap.fourthRetentionPlan();}
 anomalyDrafts(...a){const out=this.#ap.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ap.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ap.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ap.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ap.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ap.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ap.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ap.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ap.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ap.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ap.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ap.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ap.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ap.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ap.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ap.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ap.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ap.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ap.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ap.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ap.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ap.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ap.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ap.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ap.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ap.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ap.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ap.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ap.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ap.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ap.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ap.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ap.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ap.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ap.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ap.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ap.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ap.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ap.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ap.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ap.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ap.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ap.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ap.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ap.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ap.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#ap.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#ap.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#ap.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#ap.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#ap.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#ap.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#ap.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#ap.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#ap.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#ap.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#ap.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#ap.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#ap.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#ap.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#ap.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#ap.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#ap.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#ap.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#ap.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#ap.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#ap.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#ap.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#ap.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#ap.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 fifthRetentionPlan(){return this.#ap.fifthRetentionPlan();}
 reviewFifthRetention(actor,opts={}){const out=this.#ap.reviewFifthRetention(actor,opts);if(!this.#review)this.#review=clone(out);this.#log(actor,"review-fifth-retention",{result:out.idempotent?"idempotent":"reviewed",decision:this.#review.decision,reviewHash:out.reviewHash});return out;}
 fifthCloseoutRecord(actor){const out=this.#ap.fifthCloseoutRecord(actor);const idem=!!this.#record;if(!this.#record)this.#record=clone(out);this.#log(actor,"fifth-closeout-record",{result:idem?"idempotent":"recorded",recordHash:this.#record.recordHash});return idem?{...clone(this.#record),idempotent:true}:clone(this.#record);}
 executeFifthDisposition(actor){if(!isHuman(actor))throw new Error("五度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#record||!this.#review)throw new Error("五度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const d=this.#review.decision;
  this.#disposition={status:d==="renew-90"?"fifth-renewed-90-scheduled":d==="keep"?"fifth-kept":"fifth-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:this.#record.recordHash,reviewHash:this.#review.reviewHash,nextReviewDue:this.#review.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-fifth-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveFifthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("五度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准五度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("五度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"fifth-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-fifth-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startSixthCycle(actor){if(!isHuman(actor))throw new Error("六度週期啟動只准人類（fail-closed）");
  if(this.#sixth)return{...clone(this.#sixth),idempotent:true};
  if(!this.#disposition)throw new Error("五度週期收尾處置未執行，不可啟動六度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("五度週期提議處置未結案，不可啟動六度週期（fail-closed）");
  this.#sixth={status:"sixth-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#sixth.cycleHash=hashOf(this.#sixth);
  this.#log(actor,"start-sixth-cycle",{result:"active",cycleHash:this.#sixth.cycleHash});
  return clone(this.#sixth);}
 status(){const a=this.#ap.status();return{...a,stage:"AQ",fifthDispositionExecuted:this.fifthDispositionExecuted,fifthDispositionStatus:this.#disposition?.status??null,fifthDisposalApproved:this.fifthDisposalApproved,sixthCycleStarted:this.sixthCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AQ",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAQSnapshot(snap);return snap;}
}
export function validateStageAQSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AQ")throw new Error("快照 stage 須為 AQ");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.sixthCycleStarted&&!snap.status.fifthDispositionExecuted)throw new Error("快照不一致：六度週期已啟動但五度週期處置未執行");
 if(snap.status.fifthDispositionExecuted&&!snap.status.fifthCloseoutRecorded)throw new Error("快照不一致：五度週期處置已執行但無五度週期收尾紀錄");
 if(snap.status.fifthCloseoutRecorded&&!snap.status.fifthRetentionReviewed)throw new Error("快照不一致：五度週期收尾紀錄但未保存檢視");
 if(snap.status.fifthRetentionReviewed&&!snap.status.fifthDeliveryVerified)throw new Error("快照不一致：已五度週期保存檢視但未交付驗證");
 if(snap.status.fifthDeliveryVerified&&!snap.status.fifthDelivered)throw new Error("快照不一致：已驗證五度週期交付但未交付");
 if(snap.status.fifthDelivered&&!snap.status.fifthPackageExported)throw new Error("快照不一致：已交付五度週期存證但未匯出");
 if(snap.status.fifthPackageExported&&!snap.status.fifthSealed)throw new Error("快照不一致：已匯出五度週期存證包但未封印");
 if(snap.status.fifthSealed&&!snap.status.fifthCertificateIssued)throw new Error("快照不一致：已封印五度週期存證但未產確認書");
 if(snap.status.fifthCertificateIssued&&!snap.status.fifthReviewed)throw new Error("快照不一致：已產五度週期確認書但未五度週期檢視");
 if(snap.status.fifthReviewed&&!snap.status.fifthCycleStarted)throw new Error("快照不一致：已五度週期檢視但五度週期未啟動");
 if(snap.status.fifthCycleStarted&&!snap.status.fourthDispositionExecuted)throw new Error("快照不一致：五度週期已啟動但四度週期處置未執行");
 if(snap.status.fourthDispositionExecuted&&!snap.status.fourthCloseoutRecorded)throw new Error("快照不一致：四度週期處置已執行但無四度週期收尾紀錄");
 if(snap.status.fourthCloseoutRecorded&&!snap.status.fourthRetentionReviewed)throw new Error("快照不一致：四度週期收尾紀錄但未保存檢視");
 if(snap.status.fourthRetentionReviewed&&!snap.status.fourthDeliveryVerified)throw new Error("快照不一致：已四度週期保存檢視但未交付驗證");
 if(snap.status.fourthDeliveryVerified&&!snap.status.fourthDelivered)throw new Error("快照不一致：已驗證四度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,fourthDelivered:snap.status.fourthDelivered,fourthDeliveryVerified:snap.status.fourthDeliveryVerified,fourthRetentionReviewed:snap.status.fourthRetentionReviewed,fourthCloseoutRecorded:snap.status.fourthCloseoutRecorded,fourthDispositionExecuted:snap.status.fourthDispositionExecuted,fifthCycleStarted:snap.status.fifthCycleStarted,fifthReviewed:snap.status.fifthReviewed,fifthCertificateIssued:snap.status.fifthCertificateIssued,fifthSealed:snap.status.fifthSealed,fifthPackageExported:snap.status.fifthPackageExported,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,ledgerCount:snap.ledger?.length??0};}

