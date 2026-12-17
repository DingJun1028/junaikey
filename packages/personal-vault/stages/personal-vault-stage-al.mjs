// 個人聖櫃階段 AL（2026-12-17）：觸發實跑與四度週期保存檢視執行
// AL 計畫：任一觸發依 AK executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至四度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是四度週期收尾處置執行／五度週期層（包覆 AK）：處置計畫唯讀、
// 收尾處置只准人類且須四度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、五度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAL{
 #ak;#now;#ledger=[];#seq=0;#review=null;#record=null;#disposition=null;#disposalApproval=null;#fifth=null;
 constructor({stageAK,now=()=>new Date()}={}){if(!stageAK)throw new Error("須注入 PersonalVaultStageAK");this.#ak=stageAK;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourthDispositionExecuted(){return this.#disposition!==null;}
 get fourthDisposalApproved(){return this.#disposalApproval!==null;}
 get fifthCycleStarted(){return this.#fifth!==null;}
 fourthCloseoutExecutionPlan(opts={}){const p=this.#ak.fourthRetentionReviewPlan(opts);
  return{...p,stage:"AL",fourthDispositionExecuted:this.fourthDispositionExecuted,fourthDispositionStatus:this.#disposition?.status??null,fourthDisposalApproved:this.fourthDisposalApproved,fifthCycleStarted:this.fifthCycleStarted,canExecuteFourthDisposition:p.fourthCloseoutRecorded&&!this.fourthDispositionExecuted,canApproveFourthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.fourthDisposalApproved,canStartFifthCycle:this.fourthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.fifthCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fifthCycleStarted?"五度週期已啟動（每週健康＋90 天輪換）":this.fourthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"四度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動五度週期"):p.fourthCloseoutRecorded?"人類執行四度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 fourthRetentionReviewPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 fourthArchivePlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 fourthOpsPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 thirdArchivePlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 thirdOpsPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 renewedArchivePlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 renewedOpsPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.fourthCloseoutExecutionPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ak.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ak.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ak.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ak.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ak.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ak.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ak.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ak.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ak.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ak.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ak.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#ak.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#ak.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#ak.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#ak.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#ak.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#ak.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#ak.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ak.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ak.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ak.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ak.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ak.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ak.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ak.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ak.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ak.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ak.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ak.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ak.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#ak.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ak.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ak.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ak.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ak.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ak.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ak.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ak.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ak.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ak.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ak.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ak.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ak.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#ak.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ak.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ak.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ak.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ak.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ak.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ak.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ak.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ak.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ak.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ak.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ak.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ak.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#ak.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#ak.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#ak.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#ak.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#ak.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 thirdRetentionPlan(){return this.#ak.thirdRetentionPlan();}
 fourthWeeklyOps(...a){const out=this.#ak.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#ak.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#ak.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#ak.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#ak.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#ak.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#ak.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 fourthRetentionPlan(){return this.#ak.fourthRetentionPlan();}
 reviewFourthRetention(actor,opts={}){const out=this.#ak.reviewFourthRetention(actor,opts);if(!this.#review)this.#review=clone(out);this.#log(actor,"review-fourth-retention",{result:out.idempotent?"idempotent":"reviewed",decision:this.#review.decision,reviewHash:out.reviewHash});return out;}
 fourthCloseoutRecord(actor){const out=this.#ak.fourthCloseoutRecord(actor);const idem=!!this.#record;if(!this.#record)this.#record=clone(out);this.#log(actor,"fourth-closeout-record",{result:idem?"idempotent":"recorded",recordHash:this.#record.recordHash});return idem?{...clone(this.#record),idempotent:true}:clone(this.#record);}
 executeFourthDisposition(actor){if(!isHuman(actor))throw new Error("四度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#record||!this.#review)throw new Error("四度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const d=this.#review.decision;
  this.#disposition={status:d==="renew-90"?"fourth-renewed-90-scheduled":d==="keep"?"fourth-kept":"fourth-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:this.#record.recordHash,reviewHash:this.#review.reviewHash,nextReviewDue:this.#review.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-fourth-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveFourthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("四度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准四度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("四度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"fourth-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-fourth-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startFifthCycle(actor){if(!isHuman(actor))throw new Error("五度週期啟動只准人類（fail-closed）");
  if(this.#fifth)return{...clone(this.#fifth),idempotent:true};
  if(!this.#disposition)throw new Error("四度週期收尾處置未執行，不可啟動五度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("四度週期提議處置未結案，不可啟動五度週期（fail-closed）");
  this.#fifth={status:"fifth-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#fifth.cycleHash=hashOf(this.#fifth);
  this.#log(actor,"start-fifth-cycle",{result:"active",cycleHash:this.#fifth.cycleHash});
  return clone(this.#fifth);}
 status(){const a=this.#ak.status();return{...a,stage:"AL",fourthDispositionExecuted:this.fourthDispositionExecuted,fourthDispositionStatus:this.#disposition?.status??null,fourthDisposalApproved:this.fourthDisposalApproved,fifthCycleStarted:this.fifthCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AL",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageALSnapshot(snap);return snap;}
}
export function validateStageALSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AL")throw new Error("快照 stage 須為 AL");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fifthCycleStarted&&!snap.status.fourthDispositionExecuted)throw new Error("快照不一致：五度週期已啟動但四度週期處置未執行");
 if(snap.status.fourthDispositionExecuted&&!snap.status.fourthCloseoutRecorded)throw new Error("快照不一致：四度週期處置已執行但無四度週期收尾紀錄");
 if(snap.status.fourthCloseoutRecorded&&!snap.status.fourthRetentionReviewed)throw new Error("快照不一致：四度週期收尾紀錄但未保存檢視");
 if(snap.status.fourthRetentionReviewed&&!snap.status.fourthDeliveryVerified)throw new Error("快照不一致：已四度週期保存檢視但未交付驗證");
 if(snap.status.fourthDeliveryVerified&&!snap.status.fourthDelivered)throw new Error("快照不一致：已驗證四度週期交付但未交付");
 if(snap.status.fourthDelivered&&!snap.status.fourthPackageExported)throw new Error("快照不一致：已交付四度週期存證但未匯出");
 if(snap.status.fourthPackageExported&&!snap.status.fourthSealed)throw new Error("快照不一致：已匯出四度週期存證包但未封印");
 if(snap.status.fourthSealed&&!snap.status.fourthCertificateIssued)throw new Error("快照不一致：已封印四度週期存證但未產確認書");
 if(snap.status.fourthCertificateIssued&&!snap.status.fourthReviewed)throw new Error("快照不一致：已產四度週期確認書但未四度週期檢視");
 if(snap.status.fourthReviewed&&!snap.status.fourthCycleStarted)throw new Error("快照不一致：已四度週期檢視但四度週期未啟動");
 if(snap.status.fourthCycleStarted&&!snap.status.thirdDispositionExecuted)throw new Error("快照不一致：四度週期已啟動但三度週期處置未執行");
 if(snap.status.thirdDispositionExecuted&&!snap.status.thirdCloseoutRecorded)throw new Error("快照不一致：三度週期處置已執行但無三度週期收尾紀錄");
 if(snap.status.thirdCloseoutRecorded&&!snap.status.thirdRetentionReviewed)throw new Error("快照不一致：三度週期收尾紀錄但未保存檢視");
 if(snap.status.thirdRetentionReviewed&&!snap.status.thirdDeliveryVerified)throw new Error("快照不一致：已三度週期保存檢視但未交付驗證");
 if(snap.status.thirdDeliveryVerified&&!snap.status.thirdDelivered)throw new Error("快照不一致：已驗證三度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,thirdDelivered:snap.status.thirdDelivered,thirdDeliveryVerified:snap.status.thirdDeliveryVerified,thirdRetentionReviewed:snap.status.thirdRetentionReviewed,thirdCloseoutRecorded:snap.status.thirdCloseoutRecorded,thirdDispositionExecuted:snap.status.thirdDispositionExecuted,fourthCycleStarted:snap.status.fourthCycleStarted,fourthReviewed:snap.status.fourthReviewed,fourthCertificateIssued:snap.status.fourthCertificateIssued,fourthSealed:snap.status.fourthSealed,fourthPackageExported:snap.status.fourthPackageExported,fourthDelivered:snap.status.fourthDelivered,fourthDeliveryVerified:snap.status.fourthDeliveryVerified,ledgerCount:snap.ledger?.length??0,fourthRetentionReviewed:snap.status.fourthRetentionReviewed,fourthCloseoutRecorded:snap.status.fourthCloseoutRecorded,fourthDispositionExecuted:snap.status.fourthDispositionExecuted,fifthCycleStarted:snap.status.fifthCycleStarted};}
