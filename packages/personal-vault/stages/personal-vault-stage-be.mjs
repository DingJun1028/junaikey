// 個人聖櫃階段 BE（2026-12-17）：觸發實跑與九度週期存證交付執行
// BE 計畫：任一觸發依 BD executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至九度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是九度週期保存檢視執行／收尾紀錄層（包覆 BD）：九度週期保存
// 檢視計畫唯讀、到期人類檢視（續存／維持／提議處置只登記不刪除）、
// 檢視後收尾紀錄，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBE{
 #bd;#now;#ledger=[];#seq=0;#eighthReview=null;#eighthCloseout=null;
 constructor({stageBD,now=()=>new Date()}={}){if(!stageBD)throw new Error("須注入 PersonalVaultStageBD");this.#bd=stageBD;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#bd.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#bd.sixthDisposalApproved;}
 get eighthCycleStarted(){return this.#bd.eighthCycleStarted;}
 get eighthReviewed(){return this.#bd.eighthReviewed;}
 get eighthCertificateIssued(){return this.#bd.eighthCertificateIssued;}
 get eighthSealed(){return this.#bd.eighthSealed;}
 get eighthPackageExported(){return this.#bd.eighthPackageExported;}
 get eighthDelivered(){return this.#bd.eighthDelivered;}
 get eighthDeliveryVerified(){return this.#bd.eighthDeliveryVerified;}
 get eighthRetentionReviewed(){return this.#eighthReview!==null;}
 get eighthCloseoutRecorded(){return this.#eighthCloseout!==null;}
 eighthRetentionReviewPlan(opts={}){const p=this.#bd.eighthDeliveryPlan(opts);const r=this.#bd.eighthRetentionPlan();
  const due=r.reviewDue??p.eighthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"BE",eighthRetentionReviewed:this.eighthRetentionReviewed,eighthRetentionDecision:this.#eighthReview?.decision??null,eighthCloseoutRecorded:this.eighthCloseoutRecorded,eighthRetentionStatus:r.status,eighthRetentionReviewDue:due,eighthNextReviewDue:this.#eighthReview?.nextReviewDue??null,eighthDueReached:dueReached,canReviewEighthRetention:!!p.eighthDeliveryVerified&&dueReached&&!this.eighthRetentionReviewed,canEighthCloseout:this.eighthRetentionReviewed&&!this.eighthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.eighthCloseoutRecorded?"八度週期收尾紀錄已產出（收尾處置／九度週期）":this.eighthRetentionReviewed?"八度週期保存檢視已登記，收尾紀錄可產出":p.eighthDeliveryVerified?(dueReached?"人類執行八度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`八度週期保存檢視未到期（${due}），維持八度週期運轉`):p.next};}
 eighthDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}

 eighthArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 eighthOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 sixthCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 sixthDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 sixthArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 sixthOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fifthArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fifthOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fourthArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 fourthOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 thirdArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 thirdOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 renewedArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 renewedOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 retentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 cycleOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 cycleArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 retentionPlan(){return this.#bd.retentionPlan();}
 cycleRetentionPlan(){return this.#bd.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#bd.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#bd.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#bd.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#bd.fifthRetentionPlan();}
 sixthRetentionPlan(){return this.#bd.sixthRetentionPlan();}
 eighthRetentionPlan(){return this.#bd.eighthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bd.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#bd.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#bd.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#bd.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#bd.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#bd.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#bd.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#bd.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#bd.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#bd.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#bd.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#bd.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#bd.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#bd.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#bd.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#bd.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#bd.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#bd.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#bd.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#bd.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#bd.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#bd.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#bd.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#bd.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#bd.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#bd.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#bd.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#bd.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#bd.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#bd.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#bd.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#bd.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#bd.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#bd.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#bd.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#bd.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#bd.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#bd.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#bd.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#bd.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#bd.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#bd.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#bd.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#bd.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#bd.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#bd.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#bd.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#bd.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#bd.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#bd.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#bd.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#bd.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#bd.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#bd.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#bd.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#bd.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#bd.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#bd.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#bd.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#bd.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#bd.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#bd.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#bd.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#bd.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#bd.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#bd.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#bd.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#bd.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#bd.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#bd.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#bd.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#bd.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#bd.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#bd.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#bd.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#bd.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#bd.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#bd.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#bd.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#bd.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#bd.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#bd.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#bd.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 reviewSixthRetention(...a){const out=this.#bd.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#bd.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#bd.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#bd.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#bd.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(...a){const out=this.#bd.eighthWeeklyOps(...a);this.#log(a[0],"eighthWeeklyOps",{result:"ok"});return out;}
 eighthOpsReview(...a){const out=this.#bd.eighthOpsReview(...a);this.#log(a[0],"eighthOpsReview",{result:"ok"});return out;}
 eighthCertificate(...a){const out=this.#bd.eighthCertificate(...a);this.#log(a[0],"eighthCertificate",{result:"ok"});return out;}
 sealEighthArchive(...a){const out=this.#bd.sealEighthArchive(...a);this.#log(a[0],"sealEighthArchive",{result:"ok"});return out;}
 exportEighthEvidencePackage(...a){const out=this.#bd.exportEighthEvidencePackage(...a);this.#log(a[0],"exportEighthEvidencePackage",{result:"ok"});return out;}
 deliverEighthEvidence(...a){const out=this.#bd.deliverEighthEvidence(...a);this.#log(a[0],"deliverEighthEvidence",{result:"ok"});return out;}
 verifyEighthDelivery(...a){const out=this.#bd.verifyEighthDelivery(...a);this.#log(a[0],"verifyEighthDelivery",{result:"ok"});return out;}
 reviewEighthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("八度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("八度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#eighthReview)return{...clone(this.#eighthReview),idempotent:true};
  const plan=this.eighthRetentionReviewPlan();
  if(!plan.eighthDeliveryVerified)throw new Error("八度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.eighthDueReached)throw new Error(`八度週期保存檢視未到期（${plan.eighthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.eighthRetentionReviewDue;
  this.#eighthReview={status:"eighth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.eighthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#eighthReview.reviewHash=hashOf(this.#eighthReview);
  this.#log(actor,"review-eighth-retention",{result:"reviewed",decision,reviewHash:this.#eighthReview.reviewHash});
  return clone(this.#eighthReview);}
 eighthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("八度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#eighthCloseout)return{...clone(this.#eighthCloseout),idempotent:true};
  if(!this.#eighthReview)throw new Error("八度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#eighthCloseout={status:"eighth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#eighthReview.decision,reviewHash:this.#eighthReview.reviewHash,nextReviewDue:this.#eighthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#eighthCloseout.recordHash=hashOf(this.#eighthCloseout);
  this.#log(actor,"eighth-closeout-record",{result:"recorded",recordHash:this.#eighthCloseout.recordHash});
  return clone(this.#eighthCloseout);}
 get seventhCycleStarted(){return this.#bd.seventhCycleStarted;}
 get seventhReviewed(){return this.#bd.seventhReviewed;}
 get seventhCertificateIssued(){return this.#bd.seventhCertificateIssued;}
 get seventhSealed(){return this.#bd.seventhSealed;}
 get seventhPackageExported(){return this.#bd.seventhPackageExported;}
 get seventhDelivered(){return this.#bd.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#bd.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#bd.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#bd.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#bd.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#bd.seventhDisposalApproved;}
 seventhCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 startSeventhCycle(...a){const out=this.#bd.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(...a){const out=this.#bd.seventhWeeklyOps(...a);this.#log(a[0],"seventhWeeklyOps",{result:"ok"});return out;}
 seventhOpsReview(...a){const out=this.#bd.seventhOpsReview(...a);this.#log(a[0],"seventhOpsReview",{result:"ok"});return out;}
 seventhCertificate(...a){const out=this.#bd.seventhCertificate(...a);this.#log(a[0],"seventhCertificate",{result:"ok"});return out;}
 sealSeventhArchive(...a){const out=this.#bd.sealSeventhArchive(...a);this.#log(a[0],"sealSeventhArchive",{result:"ok"});return out;}
 exportSeventhEvidencePackage(...a){const out=this.#bd.exportSeventhEvidencePackage(...a);this.#log(a[0],"exportSeventhEvidencePackage",{result:"ok"});return out;}
 deliverSeventhEvidence(...a){const out=this.#bd.deliverSeventhEvidence(...a);this.#log(a[0],"deliverSeventhEvidence",{result:"ok"});return out;}
 verifySeventhDelivery(...a){const out=this.#bd.verifySeventhDelivery(...a);this.#log(a[0],"verifySeventhDelivery",{result:"ok"});return out;}
 seventhRetentionPlan(){return this.#bd.seventhRetentionPlan();}
 reviewSeventhRetention(...a){const out=this.#bd.reviewSeventhRetention(...a);this.#log(a[0],"reviewSeventhRetention",{result:"ok"});return out;}
 seventhCloseoutRecord(...a){const out=this.#bd.seventhCloseoutRecord(...a);this.#log(a[0],"seventhCloseoutRecord",{result:"ok"});return out;}
 executeSeventhDisposition(...a){const out=this.#bd.executeSeventhDisposition(...a);this.#log(a[0],"executeSeventhDisposition",{result:"ok"});return out;}
 approveSeventhDisposalProposal(...a){const out=this.#bd.approveSeventhDisposalProposal(...a);this.#log(a[0],"approveSeventhDisposalProposal",{result:"ok"});return out;}
 status(){const a=this.#bd.status();return{...a,stage:"BE",eighthRetentionReviewed:this.eighthRetentionReviewed,eighthRetentionDecision:this.#eighthReview?.decision??null,eighthCloseoutRecorded:this.eighthCloseoutRecorded,eighthNextReviewDue:this.#eighthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BE",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBESnapshot(snap);return snap;}
}
export function validateStageBESnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BE")throw new Error("快照 stage 須為 BE");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified","eighthRetentionReviewed","eighthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.eighthCloseoutRecorded&&!snap.status.eighthRetentionReviewed)throw new Error("快照不一致：八度週期收尾紀錄但未保存檢視");
 if(snap.status.eighthRetentionReviewed&&!snap.status.eighthDeliveryVerified)throw new Error("快照不一致：已八度週期保存檢視但未交付驗證");
 if(snap.status.eighthDeliveryVerified&&!snap.status.eighthDelivered)throw new Error("快照不一致：已驗證八度週期交付但未交付");
 if(snap.status.eighthDelivered&&!snap.status.eighthPackageExported)throw new Error("快照不一致：已交付八度週期存證但未匯出");
 if(snap.status.eighthPackageExported&&!snap.status.eighthSealed)throw new Error("快照不一致：已匯出八度週期存證包但未封印");
 if(snap.status.eighthSealed&&!snap.status.eighthCertificateIssued)throw new Error("快照不一致：已封印八度週期存證但未產確認書");
 if(snap.status.eighthCertificateIssued&&!snap.status.eighthReviewed)throw new Error("快照不一致：已產八度週期確認書但未八度週期檢視");
 if(snap.status.eighthReviewed&&!snap.status.eighthCycleStarted)throw new Error("快照不一致：已八度週期檢視但八度週期未啟動");
 if(snap.status.eighthCycleStarted&&!snap.status.sixthDispositionExecuted)throw new Error("快照不一致：八度週期已啟動但六度週期處置未執行");
 if(snap.status.sixthDispositionExecuted&&!snap.status.sixthCloseoutRecorded)throw new Error("快照不一致：六度週期處置已執行但無六度週期收尾紀錄");
 if(snap.status.sixthCloseoutRecorded&&!snap.status.sixthRetentionReviewed)throw new Error("快照不一致：六度週期收尾紀錄但未保存檢視");
 if(snap.status.sixthRetentionReviewed&&!snap.status.sixthDeliveryVerified)throw new Error("快照不一致：已六度週期保存檢視但未交付驗證");
 if(snap.status.sixthDeliveryVerified&&!snap.status.sixthDelivered)throw new Error("快照不一致：已驗證六度週期交付但未交付");
 if(snap.status.sixthDelivered&&!snap.status.sixthPackageExported)throw new Error("快照不一致：已交付六度週期存證但未匯出");
 if(snap.status.sixthPackageExported&&!snap.status.sixthSealed)throw new Error("快照不一致：已匯出六度週期存證包但未封印");
 if(snap.status.sixthSealed&&!snap.status.sixthCertificateIssued)throw new Error("快照不一致：已封印六度週期存證但未產確認書");
 if(snap.status.sixthCertificateIssued&&!snap.status.sixthReviewed)throw new Error("快照不一致：已產六度週期確認書但未六度週期檢視");
 if(snap.status.sixthReviewed&&!snap.status.sixthCycleStarted)throw new Error("快照不一致：已六度週期檢視但六度週期未啟動");
 if(snap.status.sixthCycleStarted&&!snap.status.fifthDispositionExecuted)throw new Error("快照不一致：六度週期已啟動但五度週期處置未執行");
 if(snap.status.fifthDispositionExecuted&&!snap.status.fifthCloseoutRecorded)throw new Error("快照不一致：五度週期處置已執行但無五度週期收尾紀錄");
 if(snap.status.fifthCloseoutRecorded&&!snap.status.fifthRetentionReviewed)throw new Error("快照不一致：五度週期收尾紀錄但未保存檢視");
 if(snap.status.fifthRetentionReviewed&&!snap.status.fifthDeliveryVerified)throw new Error("快照不一致：已五度週期保存檢視但未交付驗證");
 if(snap.status.fifthDeliveryVerified&&!snap.status.fifthDelivered)throw new Error("快照不一致：已驗證五度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,sixthReviewed:snap.status.sixthReviewed,sixthCertificateIssued:snap.status.sixthCertificateIssued,sixthSealed:snap.status.sixthSealed,sixthPackageExported:snap.status.sixthPackageExported,sixthDelivered:snap.status.sixthDelivered,sixthDeliveryVerified:snap.status.sixthDeliveryVerified,sixthRetentionReviewed:snap.status.sixthRetentionReviewed,sixthCloseoutRecorded:snap.status.sixthCloseoutRecorded,sixthDispositionExecuted:snap.status.sixthDispositionExecuted,sixthDisposalApproved:snap.status.sixthDisposalApproved,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,eighthSealed:snap.status.eighthSealed,eighthPackageExported:snap.status.eighthPackageExported,eighthDelivered:snap.status.eighthDelivered,eighthDeliveryVerified:snap.status.eighthDeliveryVerified,eighthRetentionReviewed:snap.status.eighthRetentionReviewed,eighthCloseoutRecorded:snap.status.eighthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}

