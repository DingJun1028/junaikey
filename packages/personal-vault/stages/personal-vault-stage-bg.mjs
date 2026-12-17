// 個人聖櫃階段 BG（2026-12-17）：觸發實跑與八度週期收尾處置執行
// BG 計畫：任一觸發依 BF executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至八度週期收尾處置與九度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是九度週期運轉執行層（包覆 BF）：九度週期計畫唯讀、九度週期每週
// 運轉只准九度週期啟動後、異常草稿逐項處置不自動套用、九度週期檢視人類
// 逐項勾選且無待處置、檢視後才產九度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBG{
 #bf;#now;#ledger=[];#seq=0;#ninthRuns=0;#ninthReview=null;#ninthCertificate=null;
 constructor({stageBF,now=()=>new Date()}={}){if(!stageBF)throw new Error("須注入 PersonalVaultStageBF");this.#bf=stageBF;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#bf.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#bf.sixthDisposalApproved;}
 get eighthCycleStarted(){return this.#bf.eighthCycleStarted;}
 get eighthReviewed(){return this.#bf.eighthReviewed;}
 get eighthCertificateIssued(){return this.#bf.eighthCertificateIssued;}
 get eighthSealed(){return this.#bf.eighthSealed;}
 get eighthPackageExported(){return this.#bf.eighthPackageExported;}
 get eighthDelivered(){return this.#bf.eighthDelivered;}
 get eighthDeliveryVerified(){return this.#bf.eighthDeliveryVerified;}
 get eighthRetentionReviewed(){return this.#bf.eighthRetentionReviewed;}
 get eighthCloseoutRecorded(){return this.#bf.eighthCloseoutRecorded;}
 get eighthDispositionExecuted(){return this.#bf.eighthDispositionExecuted;}
 get eighthDisposalApproved(){return this.#bf.eighthDisposalApproved;}
 get ninthCycleStarted(){return this.#bf.ninthCycleStarted;}
 get ninthReviewed(){return this.#ninthReview!==null;}
 get ninthCertificateIssued(){return this.#ninthCertificate!==null;}
 ninthOpsPlan(opts={}){const p=this.#bf.eighthCloseoutExecutionPlan(opts);
  return{...p,stage:"BG",ninthWeeklyRuns:this.#ninthRuns,ninthReviewed:this.ninthReviewed,ninthCertificateIssued:this.ninthCertificateIssued,canRunNinthOps:!!p.ninthCycleStarted,canNinthReview:!!p.ninthCycleStarted&&this.#ninthRuns>0&&p.pendingAnomalyDrafts===0&&!this.ninthReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#ninthCertificate?"九度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.ninthReviewed?"人類產出九度週期運轉確認書":p.ninthCycleStarted?(this.#ninthRuns===0?"九度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類九度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 eighthCloseoutExecutionPlan(opts={}){return this.ninthOpsPlan(opts);}
 eighthRetentionReviewPlan(opts={}){return this.eighthCloseoutExecutionPlan(opts);}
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
 retentionPlan(){return this.#bf.retentionPlan();}
 cycleRetentionPlan(){return this.#bf.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#bf.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#bf.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#bf.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#bf.fifthRetentionPlan();}
 sixthRetentionPlan(){return this.#bf.sixthRetentionPlan();}
 eighthRetentionPlan(){return this.#bf.eighthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bf.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#bf.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#bf.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#bf.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#bf.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#bf.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#bf.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#bf.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#bf.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#bf.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#bf.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#bf.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#bf.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#bf.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#bf.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#bf.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#bf.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#bf.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#bf.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#bf.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#bf.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#bf.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#bf.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#bf.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#bf.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#bf.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#bf.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#bf.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#bf.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#bf.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#bf.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#bf.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#bf.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#bf.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#bf.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#bf.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#bf.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#bf.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#bf.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#bf.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#bf.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#bf.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#bf.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#bf.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#bf.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#bf.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#bf.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#bf.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#bf.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#bf.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#bf.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#bf.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#bf.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#bf.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#bf.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#bf.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#bf.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#bf.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#bf.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#bf.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#bf.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#bf.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#bf.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#bf.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#bf.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#bf.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#bf.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#bf.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#bf.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#bf.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#bf.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#bf.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#bf.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#bf.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#bf.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#bf.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#bf.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#bf.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#bf.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#bf.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#bf.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#bf.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#bf.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 reviewSixthRetention(...a){const out=this.#bf.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#bf.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#bf.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#bf.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#bf.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(...a){const out=this.#bf.eighthWeeklyOps(...a);this.#log(a[0],"eighthWeeklyOps",{result:"ok"});return out;}
 eighthOpsReview(...a){const out=this.#bf.eighthOpsReview(...a);this.#log(a[0],"eighthOpsReview",{result:"ok"});return out;}
 eighthCertificate(...a){const out=this.#bf.eighthCertificate(...a);this.#log(a[0],"eighthCertificate",{result:"ok"});return out;}
 sealEighthArchive(...a){const out=this.#bf.sealEighthArchive(...a);this.#log(a[0],"sealEighthArchive",{result:"ok"});return out;}
 exportEighthEvidencePackage(...a){const out=this.#bf.exportEighthEvidencePackage(...a);this.#log(a[0],"exportEighthEvidencePackage",{result:"ok"});return out;}
 deliverEighthEvidence(...a){const out=this.#bf.deliverEighthEvidence(...a);this.#log(a[0],"deliverEighthEvidence",{result:"ok"});return out;}
 verifyEighthDelivery(...a){const out=this.#bf.verifyEighthDelivery(...a);this.#log(a[0],"verifyEighthDelivery",{result:"ok"});return out;}
 reviewEighthRetention(...a){const out=this.#bf.reviewEighthRetention(...a);this.#log(a[0],"reviewEighthRetention",{result:"ok"});return out;}
 eighthCloseoutRecord(...a){const out=this.#bf.eighthCloseoutRecord(...a);this.#log(a[0],"eighthCloseoutRecord",{result:"ok"});return out;}
 executeEighthDisposition(...a){const out=this.#bf.executeEighthDisposition(...a);this.#log(a[0],"executeEighthDisposition",{result:"ok"});return out;}
 approveEighthDisposalProposal(...a){const out=this.#bf.approveEighthDisposalProposal(...a);this.#log(a[0],"approveEighthDisposalProposal",{result:"ok"});return out;}
 startNinthCycle(...a){const out=this.#bf.startNinthCycle(...a);this.#log(a[0],"startNinthCycle",{result:"ok"});return out;}
 ninthWeeklyOps(actor,opts={}){if(!this.#bf.eighthCloseoutExecutionPlan().ninthCycleStarted)throw new Error("九度週期未啟動，不可九度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#ninthRuns++;
  const receipt={status:"ninth-weekly-ops",ninthRun:this.#ninthRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"ninth-weekly-ops",{result:receipt.notify?"notify":"quiet",ninthRun:this.#ninthRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 ninthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("九度週期運轉檢視只准人類（fail-closed）");
  if(this.#ninthReview)return{...clone(this.#ninthReview),idempotent:true};
  if(!this.#bf.eighthCloseoutExecutionPlan().ninthCycleStarted)throw new Error("九度週期未啟動，不可檢視（fail-closed）");
  if(this.#ninthRuns===0)throw new Error("九度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#ninthReview={status:"ninth-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],ninthWeeklyRuns:this.#ninthRuns,deleted:false,secretsTouched:false};
  this.#ninthReview.receiptHash=hashOf(this.#ninthReview);
  this.#log(actor,"ninth-ops-review",{result:"reviewed",receiptHash:this.#ninthReview.receiptHash});
  return clone(this.#ninthReview);}
 ninthCertificate(actor){if(!isHuman(actor))throw new Error("九度週期確認書只准人類產出（fail-closed）");
  if(this.#ninthCertificate)return{...clone(this.#ninthCertificate),idempotent:true};
  if(!this.#ninthReview)throw new Error("九度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#ninthCertificate={status:"ninth-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,ninthReviewHash:this.#ninthReview.receiptHash,ninthWeeklyRuns:this.#ninthRuns,deleted:false,secretsTouched:false};
  this.#ninthCertificate.certificateHash=hashOf(this.#ninthCertificate);
  this.#log(actor,"ninth-certificate",{result:"issued",certificateHash:this.#ninthCertificate.certificateHash});
  return clone(this.#ninthCertificate);}
 get seventhCycleStarted(){return this.#bf.seventhCycleStarted;}
 get seventhReviewed(){return this.#bf.seventhReviewed;}
 get seventhCertificateIssued(){return this.#bf.seventhCertificateIssued;}
 get seventhSealed(){return this.#bf.seventhSealed;}
 get seventhPackageExported(){return this.#bf.seventhPackageExported;}
 get seventhDelivered(){return this.#bf.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#bf.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#bf.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#bf.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#bf.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#bf.seventhDisposalApproved;}
 seventhCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 startSeventhCycle(...a){const out=this.#bf.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(...a){const out=this.#bf.seventhWeeklyOps(...a);this.#log(a[0],"seventhWeeklyOps",{result:"ok"});return out;}
 seventhOpsReview(...a){const out=this.#bf.seventhOpsReview(...a);this.#log(a[0],"seventhOpsReview",{result:"ok"});return out;}
 seventhCertificate(...a){const out=this.#bf.seventhCertificate(...a);this.#log(a[0],"seventhCertificate",{result:"ok"});return out;}
 sealSeventhArchive(...a){const out=this.#bf.sealSeventhArchive(...a);this.#log(a[0],"sealSeventhArchive",{result:"ok"});return out;}
 exportSeventhEvidencePackage(...a){const out=this.#bf.exportSeventhEvidencePackage(...a);this.#log(a[0],"exportSeventhEvidencePackage",{result:"ok"});return out;}
 deliverSeventhEvidence(...a){const out=this.#bf.deliverSeventhEvidence(...a);this.#log(a[0],"deliverSeventhEvidence",{result:"ok"});return out;}
 verifySeventhDelivery(...a){const out=this.#bf.verifySeventhDelivery(...a);this.#log(a[0],"verifySeventhDelivery",{result:"ok"});return out;}
 seventhRetentionPlan(){return this.#bf.seventhRetentionPlan();}
 reviewSeventhRetention(...a){const out=this.#bf.reviewSeventhRetention(...a);this.#log(a[0],"reviewSeventhRetention",{result:"ok"});return out;}
 seventhCloseoutRecord(...a){const out=this.#bf.seventhCloseoutRecord(...a);this.#log(a[0],"seventhCloseoutRecord",{result:"ok"});return out;}
 executeSeventhDisposition(...a){const out=this.#bf.executeSeventhDisposition(...a);this.#log(a[0],"executeSeventhDisposition",{result:"ok"});return out;}
 approveSeventhDisposalProposal(...a){const out=this.#bf.approveSeventhDisposalProposal(...a);this.#log(a[0],"approveSeventhDisposalProposal",{result:"ok"});return out;}
 status(){const a=this.#bf.status();return{...a,stage:"BG",ninthWeeklyRuns:this.#ninthRuns,ninthReviewed:this.ninthReviewed,ninthCertificateIssued:this.ninthCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BG",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBGSnapshot(snap);return snap;}
}
export function validateStageBGSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BG")throw new Error("快照 stage 須為 BG");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified","eighthRetentionReviewed","eighthCloseoutRecorded","eighthDispositionExecuted","eighthDisposalApproved","ninthCycleStarted","ninthReviewed","ninthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.ninthCertificateIssued&&!snap.status.ninthReviewed)throw new Error("快照不一致：已產九度週期確認書但未九度週期檢視");
 if(snap.status.ninthReviewed&&!snap.status.ninthCycleStarted)throw new Error("快照不一致：已九度週期檢視但九度週期未啟動");
 if(snap.status.ninthCycleStarted&&!snap.status.eighthDispositionExecuted)throw new Error("快照不一致：九度週期已啟動但八度週期處置未執行");
 if(snap.status.eighthDispositionExecuted&&!snap.status.eighthCloseoutRecorded)throw new Error("快照不一致：八度週期處置已執行但無八度週期收尾紀錄");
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,sixthReviewed:snap.status.sixthReviewed,sixthCertificateIssued:snap.status.sixthCertificateIssued,sixthSealed:snap.status.sixthSealed,sixthPackageExported:snap.status.sixthPackageExported,sixthDelivered:snap.status.sixthDelivered,sixthDeliveryVerified:snap.status.sixthDeliveryVerified,sixthRetentionReviewed:snap.status.sixthRetentionReviewed,sixthCloseoutRecorded:snap.status.sixthCloseoutRecorded,sixthDispositionExecuted:snap.status.sixthDispositionExecuted,sixthDisposalApproved:snap.status.sixthDisposalApproved,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,eighthSealed:snap.status.eighthSealed,eighthPackageExported:snap.status.eighthPackageExported,eighthDelivered:snap.status.eighthDelivered,eighthDeliveryVerified:snap.status.eighthDeliveryVerified,eighthRetentionReviewed:snap.status.eighthRetentionReviewed,eighthCloseoutRecorded:snap.status.eighthCloseoutRecorded,eighthDispositionExecuted:snap.status.eighthDispositionExecuted,eighthDisposalApproved:snap.status.eighthDisposalApproved,ninthCycleStarted:snap.status.ninthCycleStarted,ninthReviewed:snap.status.ninthReviewed,ninthCertificateIssued:snap.status.ninthCertificateIssued,ledgerCount:snap.ledger?.length??0};}

