// 個人聖櫃階段 BB（2026-12-17）：觸發實跑與七度週期收尾處置執行
// BB 計畫：任一觸發依 BA executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至七度週期收尾處置與八度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是八度週期運轉執行層（包覆 BA）：八度週期計畫唯讀、八度週期每週
// 運轉只准八度週期啟動後、異常草稿逐項處置不自動套用、八度週期檢視人類
// 逐項勾選且無待處置、檢視後才產八度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBB{
 #ba;#now;#ledger=[];#seq=0;#eighthRuns=0;#eighthReview=null;#eighthCertificate=null;
 constructor({stageBA,now=()=>new Date()}={}){if(!stageBA)throw new Error("須注入 PersonalVaultStageBA");this.#ba=stageBA;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#ba.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#ba.sixthDisposalApproved;}
 get seventhCycleStarted(){return this.#ba.seventhCycleStarted;}
 get seventhReviewed(){return this.#ba.seventhReviewed;}
 get seventhCertificateIssued(){return this.#ba.seventhCertificateIssued;}
 get seventhSealed(){return this.#ba.seventhSealed;}
 get seventhPackageExported(){return this.#ba.seventhPackageExported;}
 get seventhDelivered(){return this.#ba.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#ba.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#ba.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#ba.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#ba.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#ba.seventhDisposalApproved;}
 get eighthCycleStarted(){return this.#ba.eighthCycleStarted;}
 get eighthReviewed(){return this.#eighthReview!==null;}
 get eighthCertificateIssued(){return this.#eighthCertificate!==null;}
 eighthOpsPlan(opts={}){const p=this.#ba.seventhCloseoutExecutionPlan(opts);
  return{...p,stage:"BB",eighthWeeklyRuns:this.#eighthRuns,eighthReviewed:this.eighthReviewed,eighthCertificateIssued:this.eighthCertificateIssued,canRunEighthOps:!!p.eighthCycleStarted,canEighthReview:!!p.eighthCycleStarted&&this.#eighthRuns>0&&p.pendingAnomalyDrafts===0&&!this.eighthReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#eighthCertificate?"八度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.eighthReviewed?"人類產出八度週期運轉確認書":p.eighthCycleStarted?(this.#eighthRuns===0?"八度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類八度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 seventhCloseoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 seventhDeliveryPlan(opts={}){return this.eighthOpsPlan(opts);}
 seventhArchivePlan(opts={}){return this.eighthOpsPlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 sixthCloseoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 sixthDeliveryPlan(opts={}){return this.eighthOpsPlan(opts);}
 sixthArchivePlan(opts={}){return this.eighthOpsPlan(opts);}
 sixthOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.eighthOpsPlan(opts);}
 fifthArchivePlan(opts={}){return this.eighthOpsPlan(opts);}
 fifthOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.eighthOpsPlan(opts);}
 fourthArchivePlan(opts={}){return this.eighthOpsPlan(opts);}
 fourthOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.eighthOpsPlan(opts);}
 thirdArchivePlan(opts={}){return this.eighthOpsPlan(opts);}
 thirdOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.eighthOpsPlan(opts);}
 renewedArchivePlan(opts={}){return this.eighthOpsPlan(opts);}
 renewedOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 retentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.eighthOpsPlan(opts);}
 cycleOpsPlan(opts={}){return this.eighthOpsPlan(opts);}
 cycleArchivePlan(opts={}){return this.eighthOpsPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.eighthOpsPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.eighthOpsPlan(opts);}
 retentionPlan(){return this.#ba.retentionPlan();}
 cycleRetentionPlan(){return this.#ba.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#ba.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#ba.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#ba.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#ba.fifthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ba.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ba.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ba.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ba.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ba.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ba.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ba.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ba.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ba.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ba.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ba.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ba.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ba.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ba.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ba.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ba.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ba.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ba.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ba.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ba.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ba.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ba.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ba.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ba.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ba.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ba.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ba.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ba.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ba.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ba.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ba.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ba.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ba.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ba.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ba.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ba.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ba.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ba.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ba.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ba.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ba.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ba.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ba.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ba.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ba.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ba.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ba.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#ba.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#ba.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#ba.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#ba.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#ba.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#ba.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#ba.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#ba.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#ba.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#ba.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#ba.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#ba.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#ba.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#ba.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#ba.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#ba.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#ba.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#ba.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#ba.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#ba.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#ba.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#ba.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#ba.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#ba.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#ba.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#ba.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#ba.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#ba.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSeventhCycle(...a){const out=this.#ba.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(...a){const out=this.#ba.seventhWeeklyOps(...a);this.#log(a[0],"seventhWeeklyOps",{result:"ok"});return out;}
 seventhOpsReview(...a){const out=this.#ba.seventhOpsReview(...a);this.#log(a[0],"seventhOpsReview",{result:"ok"});return out;}
 seventhCertificate(...a){const out=this.#ba.seventhCertificate(...a);this.#log(a[0],"seventhCertificate",{result:"ok"});return out;}
 sealSeventhArchive(...a){const out=this.#ba.sealSeventhArchive(...a);this.#log(a[0],"sealSeventhArchive",{result:"ok"});return out;}
 exportSeventhEvidencePackage(...a){const out=this.#ba.exportSeventhEvidencePackage(...a);this.#log(a[0],"exportSeventhEvidencePackage",{result:"ok"});return out;}
 deliverSeventhEvidence(...a){const out=this.#ba.deliverSeventhEvidence(...a);this.#log(a[0],"deliverSeventhEvidence",{result:"ok"});return out;}
 verifySeventhDelivery(...a){const out=this.#ba.verifySeventhDelivery(...a);this.#log(a[0],"verifySeventhDelivery",{result:"ok"});return out;}
 seventhRetentionPlan(){return this.#ba.seventhRetentionPlan();}
 reviewSeventhRetention(...a){const out=this.#ba.reviewSeventhRetention(...a);this.#log(a[0],"reviewSeventhRetention",{result:"ok"});return out;}
 seventhCloseoutRecord(...a){const out=this.#ba.seventhCloseoutRecord(...a);this.#log(a[0],"seventhCloseoutRecord",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#ba.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#ba.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#ba.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#ba.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#ba.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#ba.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#ba.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#ba.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 sixthRetentionPlan(){return this.#ba.sixthRetentionPlan();}
 reviewSixthRetention(...a){const out=this.#ba.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#ba.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#ba.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#ba.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 executeSeventhDisposition(...a){const out=this.#ba.executeSeventhDisposition(...a);this.#log(a[0],"executeSeventhDisposition",{result:"ok"});return out;}
 approveSeventhDisposalProposal(...a){const out=this.#ba.approveSeventhDisposalProposal(...a);this.#log(a[0],"approveSeventhDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#ba.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(actor,opts={}){if(!this.#ba.seventhCloseoutExecutionPlan().eighthCycleStarted)throw new Error("八度週期未啟動，不可八度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#eighthRuns++;
  const receipt={status:"eighth-weekly-ops",eighthRun:this.#eighthRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"eighth-weekly-ops",{result:receipt.notify?"notify":"quiet",eighthRun:this.#eighthRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 eighthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("八度週期運轉檢視只准人類（fail-closed）");
  if(this.#eighthReview)return{...clone(this.#eighthReview),idempotent:true};
  if(!this.#ba.seventhCloseoutExecutionPlan().eighthCycleStarted)throw new Error("八度週期未啟動，不可檢視（fail-closed）");
  if(this.#eighthRuns===0)throw new Error("八度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#eighthReview={status:"eighth-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],eighthWeeklyRuns:this.#eighthRuns,deleted:false,secretsTouched:false};
  this.#eighthReview.receiptHash=hashOf(this.#eighthReview);
  this.#log(actor,"eighth-ops-review",{result:"reviewed",receiptHash:this.#eighthReview.receiptHash});
  return clone(this.#eighthReview);}
 eighthCertificate(actor){if(!isHuman(actor))throw new Error("八度週期確認書只准人類產出（fail-closed）");
  if(this.#eighthCertificate)return{...clone(this.#eighthCertificate),idempotent:true};
  if(!this.#eighthReview)throw new Error("八度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#eighthCertificate={status:"eighth-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,eighthReviewHash:this.#eighthReview.receiptHash,eighthWeeklyRuns:this.#eighthRuns,deleted:false,secretsTouched:false};
  this.#eighthCertificate.certificateHash=hashOf(this.#eighthCertificate);
  this.#log(actor,"eighth-certificate",{result:"issued",certificateHash:this.#eighthCertificate.certificateHash});
  return clone(this.#eighthCertificate);}
 status(){const a=this.#ba.status();return{...a,stage:"BB",eighthWeeklyRuns:this.#eighthRuns,eighthReviewed:this.eighthReviewed,eighthCertificateIssued:this.eighthCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BB",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBBSnapshot(snap);return snap;}
}
export function validateStageBBSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BB")throw new Error("快照 stage 須為 BB");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued","seventhSealed","seventhPackageExported","seventhDelivered","seventhDeliveryVerified","seventhRetentionReviewed","seventhCloseoutRecorded","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued","seventhSealed","seventhPackageExported","seventhDelivered","seventhDeliveryVerified","seventhRetentionReviewed","seventhCloseoutRecorded","seventhDispositionExecuted","seventhDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,seventhCycleStarted:snap.status.seventhCycleStarted,seventhReviewed:snap.status.seventhReviewed,seventhCertificateIssued:snap.status.seventhCertificateIssued,seventhSealed:snap.status.seventhSealed,seventhPackageExported:snap.status.seventhPackageExported,seventhDelivered:snap.status.seventhDelivered,seventhDeliveryVerified:snap.status.seventhDeliveryVerified,seventhRetentionReviewed:snap.status.seventhRetentionReviewed,seventhCloseoutRecorded:snap.status.seventhCloseoutRecorded,seventhDispositionExecuted:snap.status.seventhDispositionExecuted,seventhDisposalApproved:snap.status.seventhDisposalApproved,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,ledgerCount:snap.ledger?.length??0};}
