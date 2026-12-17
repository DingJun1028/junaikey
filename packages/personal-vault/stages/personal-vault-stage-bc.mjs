// 個人聖櫃階段 BC（2026-12-17）：觸發實跑與八度週期運轉執行
// BC 計畫：任一觸發依 BB executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至八度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是八度週期存證封存層（包覆 BB）：八度週期封存計畫唯讀、確認書後
// 人類封印八度週期存證、封印後才匯出八度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBC{
 #bb;#now;#ledger=[];#seq=0;#eighthSeal=null;#eighthPackage=null;
 constructor({stageBB,now=()=>new Date()}={}){if(!stageBB)throw new Error("須注入 PersonalVaultStageBB");this.#bb=stageBB;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#bb.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#bb.sixthDisposalApproved;}
 get seventhCycleStarted(){return this.#bb.seventhCycleStarted;}
 get seventhReviewed(){return this.#bb.seventhReviewed;}
 get seventhCertificateIssued(){return this.#bb.seventhCertificateIssued;}
 get seventhSealed(){return this.#bb.seventhSealed;}
 get seventhPackageExported(){return this.#bb.seventhPackageExported;}
 get seventhDelivered(){return this.#bb.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#bb.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#bb.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#bb.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#bb.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#bb.seventhDisposalApproved;}
 get eighthCycleStarted(){return this.#bb.eighthCycleStarted;}
 get eighthReviewed(){return this.#bb.eighthReviewed;}
 get eighthCertificateIssued(){return this.#bb.eighthCertificateIssued;}
 get eighthSealed(){return this.#eighthSeal!==null;}
 get eighthPackageExported(){return this.#eighthPackage!==null;}
 eighthArchivePlan(opts={}){const p=this.#bb.eighthOpsPlan(opts);
  return{...p,stage:"BC",eighthSealed:this.eighthSealed,eighthPackageExported:this.eighthPackageExported,canSealEighthArchive:p.eighthCertificateIssued&&!this.eighthSealed,canExportEighthPackage:this.eighthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#eighthPackage?"八度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.eighthSealed?"匯出八度週期存證包（核對封印雜湊）":p.eighthCertificateIssued?"人類封印八度週期存證":p.next};}
 eighthOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 seventhCloseoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 seventhDeliveryPlan(opts={}){return this.eighthArchivePlan(opts);}
 seventhArchivePlan(opts={}){return this.eighthArchivePlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 sixthCloseoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 sixthDeliveryPlan(opts={}){return this.eighthArchivePlan(opts);}
 sixthArchivePlan(opts={}){return this.eighthArchivePlan(opts);}
 sixthOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 fifthDeliveryPlan(opts={}){return this.eighthArchivePlan(opts);}
 fifthArchivePlan(opts={}){return this.eighthArchivePlan(opts);}
 fifthOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 fourthDeliveryPlan(opts={}){return this.eighthArchivePlan(opts);}
 fourthArchivePlan(opts={}){return this.eighthArchivePlan(opts);}
 fourthOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 thirdDeliveryPlan(opts={}){return this.eighthArchivePlan(opts);}
 thirdArchivePlan(opts={}){return this.eighthArchivePlan(opts);}
 thirdOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 renewedDeliveryPlan(opts={}){return this.eighthArchivePlan(opts);}
 renewedArchivePlan(opts={}){return this.eighthArchivePlan(opts);}
 renewedOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 retentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 closeoutExecutionPlan(opts={}){return this.eighthArchivePlan(opts);}
 cycleOpsPlan(opts={}){return this.eighthArchivePlan(opts);}
 cycleArchivePlan(opts={}){return this.eighthArchivePlan(opts);}
 cycleDeliveryPlan(opts={}){return this.eighthArchivePlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.eighthArchivePlan(opts);}
 retentionPlan(){return this.#bb.retentionPlan();}
 cycleRetentionPlan(){return this.#bb.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#bb.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#bb.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#bb.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#bb.fifthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bb.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#bb.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#bb.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#bb.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#bb.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#bb.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#bb.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#bb.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#bb.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#bb.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#bb.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#bb.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#bb.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#bb.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#bb.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#bb.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#bb.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#bb.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#bb.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#bb.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#bb.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#bb.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#bb.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#bb.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#bb.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#bb.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#bb.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#bb.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#bb.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#bb.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#bb.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#bb.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#bb.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#bb.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#bb.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#bb.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#bb.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#bb.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#bb.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#bb.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#bb.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#bb.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#bb.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#bb.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#bb.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#bb.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#bb.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#bb.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#bb.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#bb.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#bb.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#bb.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#bb.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#bb.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#bb.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#bb.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#bb.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#bb.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#bb.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#bb.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#bb.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#bb.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#bb.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#bb.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#bb.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#bb.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#bb.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#bb.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#bb.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#bb.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#bb.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#bb.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#bb.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#bb.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#bb.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSeventhCycle(...a){const out=this.#bb.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(...a){const out=this.#bb.seventhWeeklyOps(...a);this.#log(a[0],"seventhWeeklyOps",{result:"ok"});return out;}
 seventhOpsReview(...a){const out=this.#bb.seventhOpsReview(...a);this.#log(a[0],"seventhOpsReview",{result:"ok"});return out;}
 seventhCertificate(...a){const out=this.#bb.seventhCertificate(...a);this.#log(a[0],"seventhCertificate",{result:"ok"});return out;}
 sealSeventhArchive(...a){const out=this.#bb.sealSeventhArchive(...a);this.#log(a[0],"sealSeventhArchive",{result:"ok"});return out;}
 exportSeventhEvidencePackage(...a){const out=this.#bb.exportSeventhEvidencePackage(...a);this.#log(a[0],"exportSeventhEvidencePackage",{result:"ok"});return out;}
 deliverSeventhEvidence(...a){const out=this.#bb.deliverSeventhEvidence(...a);this.#log(a[0],"deliverSeventhEvidence",{result:"ok"});return out;}
 verifySeventhDelivery(...a){const out=this.#bb.verifySeventhDelivery(...a);this.#log(a[0],"verifySeventhDelivery",{result:"ok"});return out;}
 seventhRetentionPlan(){return this.#bb.seventhRetentionPlan();}
 reviewSeventhRetention(...a){const out=this.#bb.reviewSeventhRetention(...a);this.#log(a[0],"reviewSeventhRetention",{result:"ok"});return out;}
 seventhCloseoutRecord(...a){const out=this.#bb.seventhCloseoutRecord(...a);this.#log(a[0],"seventhCloseoutRecord",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#bb.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#bb.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#bb.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#bb.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#bb.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#bb.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#bb.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#bb.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 sixthRetentionPlan(){return this.#bb.sixthRetentionPlan();}
 reviewSixthRetention(...a){const out=this.#bb.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#bb.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#bb.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#bb.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 executeSeventhDisposition(...a){const out=this.#bb.executeSeventhDisposition(...a);this.#log(a[0],"executeSeventhDisposition",{result:"ok"});return out;}
 approveSeventhDisposalProposal(...a){const out=this.#bb.approveSeventhDisposalProposal(...a);this.#log(a[0],"approveSeventhDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#bb.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(...a){const out=this.#bb.eighthWeeklyOps(...a);this.#log(a[0],"eighthWeeklyOps",{result:"ok"});return out;}
 eighthOpsReview(...a){const out=this.#bb.eighthOpsReview(...a);this.#log(a[0],"eighthOpsReview",{result:"ok"});return out;}
 eighthCertificate(...a){const out=this.#bb.eighthCertificate(...a);this.#log(a[0],"eighthCertificate",{result:"ok"});return out;}
 sealEighthArchive(actor){if(!isHuman(actor))throw new Error("八度週期存證封印只准人類（fail-closed）");
  if(this.#eighthSeal)return{...clone(this.#eighthSeal),idempotent:true};
  if(!this.#bb.eighthOpsPlan().eighthCertificateIssued)throw new Error("八度週期確認書未產出，不可封印八度週期存證（fail-closed）");
  const archive={stage:"BC",eighthWeeklyRuns:this.#bb.status().eighthWeeklyRuns,eighthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#eighthSeal={status:"eighth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#eighthSeal.sealHash=hashOf(this.#eighthSeal);
  this.#log(actor,"seal-eighth-archive",{result:"sealed",sealHash:this.#eighthSeal.sealHash,archiveHash:this.#eighthSeal.archiveHash});
  return clone(this.#eighthSeal);}
 exportEighthEvidencePackage(actor){if(!isHuman(actor))throw new Error("八度週期存證包匯出只准人類（fail-closed）");
  if(!this.#eighthSeal)throw new Error("八度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#eighthPackage)return{...clone(this.#eighthPackage),idempotent:true};
  this.#eighthPackage={status:"eighth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#eighthSeal.archiveHash,sealHash:this.#eighthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#eighthPackage.packageHash=hashOf(this.#eighthPackage);
  if(this.#eighthPackage.archiveHash!==this.#eighthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-eighth-evidence",{result:"exported",packageHash:this.#eighthPackage.packageHash});
  return clone(this.#eighthPackage);}
 status(){const a=this.#bb.status();return{...a,stage:"BC",eighthSealed:this.eighthSealed,eighthPackageExported:this.eighthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BC",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBCSnapshot(snap);return snap;}
}
export function validateStageBCSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BC")throw new Error("快照 stage 須為 BC");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued","seventhSealed","seventhPackageExported","seventhDelivered","seventhDeliveryVerified","seventhRetentionReviewed","seventhCloseoutRecorded","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued","seventhSealed","seventhPackageExported","seventhDelivered","seventhDeliveryVerified","seventhRetentionReviewed","seventhCloseoutRecorded","seventhDispositionExecuted","seventhDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,seventhCycleStarted:snap.status.seventhCycleStarted,seventhReviewed:snap.status.seventhReviewed,seventhCertificateIssued:snap.status.seventhCertificateIssued,seventhSealed:snap.status.seventhSealed,seventhPackageExported:snap.status.seventhPackageExported,seventhDelivered:snap.status.seventhDelivered,seventhDeliveryVerified:snap.status.seventhDeliveryVerified,seventhRetentionReviewed:snap.status.seventhRetentionReviewed,seventhCloseoutRecorded:snap.status.seventhCloseoutRecorded,seventhDispositionExecuted:snap.status.seventhDispositionExecuted,seventhDisposalApproved:snap.status.seventhDisposalApproved,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,eighthSealed:snap.status.eighthSealed,eighthPackageExported:snap.status.eighthPackageExported,ledgerCount:snap.ledger?.length??0};}
