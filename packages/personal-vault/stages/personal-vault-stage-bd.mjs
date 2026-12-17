// 個人聖櫃階段 BD（2026-12-17）：觸發實跑與八度週期存證封存執行
// BD 計畫：任一觸發依 BC executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至八度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是八度週期存證交付／保存層（包覆 BC）：八度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBD{
 #bc;#now;#ledger=[];#seq=0;#eighthDelivery=null;#eighthVerified=null;
 constructor({stageBC,now=()=>new Date()}={}){if(!stageBC)throw new Error("須注入 PersonalVaultStageBC");this.#bc=stageBC;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#bc.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#bc.sixthDisposalApproved;}
 get seventhCycleStarted(){return this.#bc.seventhCycleStarted;}
 get seventhReviewed(){return this.#bc.seventhReviewed;}
 get seventhCertificateIssued(){return this.#bc.seventhCertificateIssued;}
 get seventhSealed(){return this.#bc.seventhSealed;}
 get seventhPackageExported(){return this.#bc.seventhPackageExported;}
 get seventhDelivered(){return this.#bc.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#bc.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#bc.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#bc.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#bc.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#bc.seventhDisposalApproved;}
 get eighthCycleStarted(){return this.#bc.eighthCycleStarted;}
 get eighthReviewed(){return this.#bc.eighthReviewed;}
 get eighthCertificateIssued(){return this.#bc.eighthCertificateIssued;}
 get eighthSealed(){return this.#bc.eighthSealed;}
 get eighthPackageExported(){return this.#bc.eighthPackageExported;}
 get eighthDelivered(){return this.#eighthDelivery!==null;}
 get eighthDeliveryVerified(){return this.#eighthVerified!==null;}
 eighthDeliveryPlan(opts={}){const p=this.#bc.eighthArchivePlan(opts);
  return{...p,stage:"BD",eighthDelivered:this.eighthDelivered,eighthDeliveryVerified:this.eighthDeliveryVerified,eighthRetentionReviewDue:this.#eighthDelivery?.retentionReviewDue??null,canDeliverEighth:p.eighthPackageExported&&!this.eighthDelivered,canVerifyEighthDelivery:this.eighthDelivered&&!this.eighthDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.eighthDeliveryVerified?"八度週期存證已交付驗證（90 天保存檢視）":this.eighthDelivered?"驗證八度週期存證交付雜湊":p.eighthPackageExported?"登記八度週期存證交付目的地":p.next};}
 eighthArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 eighthOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 seventhCloseoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 seventhDeliveryPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 seventhArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 sixthCloseoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 sixthDeliveryPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 sixthArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 sixthOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fifthArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fifthOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fourthArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 fourthOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 thirdArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 thirdOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 renewedArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 renewedOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 retentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 cycleOpsPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 cycleArchivePlan(opts={}){return this.eighthDeliveryPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.eighthDeliveryPlan(opts);}
 retentionPlan(){return this.#bc.retentionPlan();}
 cycleRetentionPlan(){return this.#bc.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#bc.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#bc.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#bc.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#bc.fifthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bc.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#bc.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#bc.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#bc.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#bc.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#bc.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#bc.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#bc.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#bc.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#bc.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#bc.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#bc.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#bc.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#bc.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#bc.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#bc.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#bc.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#bc.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#bc.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#bc.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#bc.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#bc.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#bc.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#bc.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#bc.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#bc.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#bc.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#bc.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#bc.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#bc.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#bc.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#bc.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#bc.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#bc.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#bc.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#bc.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#bc.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#bc.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#bc.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#bc.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#bc.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#bc.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#bc.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#bc.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#bc.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#bc.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#bc.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#bc.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#bc.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#bc.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#bc.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#bc.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#bc.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#bc.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#bc.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#bc.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#bc.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#bc.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#bc.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#bc.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#bc.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#bc.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#bc.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#bc.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#bc.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#bc.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#bc.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#bc.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#bc.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#bc.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#bc.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#bc.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#bc.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#bc.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#bc.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSeventhCycle(...a){const out=this.#bc.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(...a){const out=this.#bc.seventhWeeklyOps(...a);this.#log(a[0],"seventhWeeklyOps",{result:"ok"});return out;}
 seventhOpsReview(...a){const out=this.#bc.seventhOpsReview(...a);this.#log(a[0],"seventhOpsReview",{result:"ok"});return out;}
 seventhCertificate(...a){const out=this.#bc.seventhCertificate(...a);this.#log(a[0],"seventhCertificate",{result:"ok"});return out;}
 sealSeventhArchive(...a){const out=this.#bc.sealSeventhArchive(...a);this.#log(a[0],"sealSeventhArchive",{result:"ok"});return out;}
 exportSeventhEvidencePackage(...a){const out=this.#bc.exportSeventhEvidencePackage(...a);this.#log(a[0],"exportSeventhEvidencePackage",{result:"ok"});return out;}
 deliverSeventhEvidence(...a){const out=this.#bc.deliverSeventhEvidence(...a);this.#log(a[0],"deliverSeventhEvidence",{result:"ok"});return out;}
 verifySeventhDelivery(...a){const out=this.#bc.verifySeventhDelivery(...a);this.#log(a[0],"verifySeventhDelivery",{result:"ok"});return out;}
 seventhRetentionPlan(){return this.#bc.seventhRetentionPlan();}
 reviewSeventhRetention(...a){const out=this.#bc.reviewSeventhRetention(...a);this.#log(a[0],"reviewSeventhRetention",{result:"ok"});return out;}
 seventhCloseoutRecord(...a){const out=this.#bc.seventhCloseoutRecord(...a);this.#log(a[0],"seventhCloseoutRecord",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#bc.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#bc.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#bc.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#bc.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#bc.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#bc.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#bc.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#bc.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 sixthRetentionPlan(){return this.#bc.sixthRetentionPlan();}
 reviewSixthRetention(...a){const out=this.#bc.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#bc.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#bc.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#bc.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 executeSeventhDisposition(...a){const out=this.#bc.executeSeventhDisposition(...a);this.#log(a[0],"executeSeventhDisposition",{result:"ok"});return out;}
 approveSeventhDisposalProposal(...a){const out=this.#bc.approveSeventhDisposalProposal(...a);this.#log(a[0],"approveSeventhDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#bc.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(...a){const out=this.#bc.eighthWeeklyOps(...a);this.#log(a[0],"eighthWeeklyOps",{result:"ok"});return out;}
 eighthOpsReview(...a){const out=this.#bc.eighthOpsReview(...a);this.#log(a[0],"eighthOpsReview",{result:"ok"});return out;}
 eighthCertificate(...a){const out=this.#bc.eighthCertificate(...a);this.#log(a[0],"eighthCertificate",{result:"ok"});return out;}
 sealEighthArchive(...a){const out=this.#bc.sealEighthArchive(...a);this.#log(a[0],"sealEighthArchive",{result:"ok"});return out;}
 exportEighthEvidencePackage(...a){const out=this.#bc.exportEighthEvidencePackage(...a);this.#log(a[0],"exportEighthEvidencePackage",{result:"ok"});return out;}
 deliverEighthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("八度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#eighthDelivery)return{...clone(this.#eighthDelivery),idempotent:true};
  if(!this.#bc.eighthArchivePlan().eighthPackageExported)throw new Error("八度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#bc.exportEighthEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#eighthDelivery={status:"eighth-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#eighthDelivery.deliveryHash=hashOf(this.#eighthDelivery);
  this.#log(actor,"deliver-eighth-evidence",{result:"registered",deliveryHash:this.#eighthDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#eighthDelivery);}
 verifyEighthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("八度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#eighthDelivery)throw new Error("八度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#eighthVerified)return{...clone(this.#eighthVerified),idempotent:true};
  if(packageHash!==this.#eighthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#eighthVerified={status:"eighth-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#eighthDelivery.deliveryHash,retentionReviewDue:this.#eighthDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#eighthVerified.verificationHash=hashOf(this.#eighthVerified);
  this.#log(actor,"verify-eighth-delivery",{result:"verified",verificationHash:this.#eighthVerified.verificationHash});
  return clone(this.#eighthVerified);}
 eighthRetentionPlan(){if(!this.#eighthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"八度週期存證交付後排 90 天保存檢視"};
  return{status:this.#eighthVerified?"active":"pending-verification",reviewDue:this.#eighthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#bc.status();return{...a,stage:"BD",eighthSealed:this.eighthSealed,eighthPackageExported:this.eighthPackageExported,eighthDelivered:this.eighthDelivered,eighthDeliveryVerified:this.eighthDeliveryVerified,eighthRetentionReviewDue:this.#eighthDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BD",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBDSnapshot(snap);return snap;}
}
export function validateStageBDSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BD")throw new Error("快照 stage 須為 BD");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued","seventhSealed","seventhPackageExported","seventhDelivered","seventhDeliveryVerified","seventhRetentionReviewed","seventhCloseoutRecorded","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued","seventhSealed","seventhPackageExported","seventhDelivered","seventhDeliveryVerified","seventhRetentionReviewed","seventhCloseoutRecorded","seventhDispositionExecuted","seventhDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.eighthDeliveryVerified&&!snap.status.eighthDelivered)throw new Error("快照不一致：已驗證八度週期交付但未交付");
 if(snap.status.eighthDelivered&&!snap.status.eighthPackageExported)throw new Error("快照不一致：已交付八度週期存證但未匯出");
 if(snap.status.eighthPackageExported&&!snap.status.eighthSealed)throw new Error("快照不一致：已匯出八度週期存證包但未封印");
 if(snap.status.eighthSealed&&!snap.status.eighthCertificateIssued)throw new Error("快照不一致：已封印八度週期存證但未產確認書");
 if(snap.status.eighthCertificateIssued&&!snap.status.eighthReviewed)throw new Error("快照不一致：已產八度週期確認書但未八度週期檢視");
 if(snap.status.eighthReviewed&&!snap.status.eighthCycleStarted)throw new Error("快照不一致：已八度週期檢視但八度週期未啟動");
 if(snap.status.eighthCycleStarted&&!snap.status.seventhDispositionExecuted)throw new Error("快照不一致：八度週期已啟動但七度週期處置未執行");
 if(snap.status.seventhDispositionExecuted&&!snap.status.seventhCloseoutRecorded)throw new Error("快照不一致：七度週期處置已執行但無七度週期收尾紀錄");
 if(snap.status.seventhCloseoutRecorded&&!snap.status.seventhRetentionReviewed)throw new Error("快照不一致：七度週期收尾紀錄但未保存檢視");
 if(snap.status.seventhRetentionReviewed&&!snap.status.seventhDeliveryVerified)throw new Error("快照不一致：已七度週期保存檢視但未交付驗證");
 if(snap.status.seventhDeliveryVerified&&!snap.status.seventhDelivered)throw new Error("快照不一致：已驗證七度週期交付但未交付");
 if(snap.status.seventhDelivered&&!snap.status.seventhPackageExported)throw new Error("快照不一致：已交付七度週期存證但未匯出");
 if(snap.status.seventhPackageExported&&!snap.status.seventhSealed)throw new Error("快照不一致：已匯出七度週期存證包但未封印");
 if(snap.status.seventhSealed&&!snap.status.seventhCertificateIssued)throw new Error("快照不一致：已封印七度週期存證但未產確認書");
 if(snap.status.seventhCertificateIssued&&!snap.status.seventhReviewed)throw new Error("快照不一致：已產七度週期確認書但未七度週期檢視");
 if(snap.status.seventhReviewed&&!snap.status.seventhCycleStarted)throw new Error("快照不一致：已七度週期檢視但七度週期未啟動");
 if(snap.status.seventhCycleStarted&&!snap.status.fifthDispositionExecuted)throw new Error("快照不一致：七度週期已啟動但五度週期處置未執行");
 if(snap.status.fifthDispositionExecuted&&!snap.status.fifthCloseoutRecorded)throw new Error("快照不一致：五度週期處置已執行但無五度週期收尾紀錄");
 if(snap.status.fifthCloseoutRecorded&&!snap.status.fifthRetentionReviewed)throw new Error("快照不一致：五度週期收尾紀錄但未保存檢視");
 if(snap.status.fifthRetentionReviewed&&!snap.status.fifthDeliveryVerified)throw new Error("快照不一致：已五度週期保存檢視但未交付驗證");
 if(snap.status.fifthDeliveryVerified&&!snap.status.fifthDelivered)throw new Error("快照不一致：已驗證五度週期交付但未交付");
 if(snap.status.seventhCycleStarted&&!snap.status.sixthDispositionExecuted)throw new Error("快照不一致：七度週期已啟動但六度週期處置未執行");
 if(snap.status.sixthDispositionExecuted&&!snap.status.sixthCloseoutRecorded)throw new Error("快照不一致：六度週期處置已執行但無六度週期收尾紀錄");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,seventhCycleStarted:snap.status.seventhCycleStarted,seventhReviewed:snap.status.seventhReviewed,seventhCertificateIssued:snap.status.seventhCertificateIssued,seventhSealed:snap.status.seventhSealed,seventhPackageExported:snap.status.seventhPackageExported,seventhDelivered:snap.status.seventhDelivered,seventhDeliveryVerified:snap.status.seventhDeliveryVerified,seventhRetentionReviewed:snap.status.seventhRetentionReviewed,seventhCloseoutRecorded:snap.status.seventhCloseoutRecorded,seventhDispositionExecuted:snap.status.seventhDispositionExecuted,seventhDisposalApproved:snap.status.seventhDisposalApproved,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,eighthSealed:snap.status.eighthSealed,eighthPackageExported:snap.status.eighthPackageExported,eighthDelivered:snap.status.eighthDelivered,eighthDeliveryVerified:snap.status.eighthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
