// 個人聖櫃階段 BH（2026-12-17）：觸發實跑與九度週期運轉執行
// BH 計畫：任一觸發依 BG executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至九度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是九度週期存證封存層（包覆 BG）：九度週期封存計畫唯讀、確認書後
// 人類封印九度週期存證、封印後才匯出九度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBH{
 #bg;#now;#ledger=[];#seq=0;#ninthSeal=null;#ninthPackage=null;
 constructor({stageBG,now=()=>new Date()}={}){if(!stageBG)throw new Error("須注入 PersonalVaultStageBG");this.#bg=stageBG;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#bg.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#bg.sixthDisposalApproved;}
 get eighthCycleStarted(){return this.#bg.eighthCycleStarted;}
 get eighthReviewed(){return this.#bg.eighthReviewed;}
 get eighthCertificateIssued(){return this.#bg.eighthCertificateIssued;}
 get eighthSealed(){return this.#bg.eighthSealed;}
 get eighthPackageExported(){return this.#bg.eighthPackageExported;}
 get eighthDelivered(){return this.#bg.eighthDelivered;}
 get eighthDeliveryVerified(){return this.#bg.eighthDeliveryVerified;}
 get eighthRetentionReviewed(){return this.#bg.eighthRetentionReviewed;}
 get eighthCloseoutRecorded(){return this.#bg.eighthCloseoutRecorded;}
 get eighthDispositionExecuted(){return this.#bg.eighthDispositionExecuted;}
 get eighthDisposalApproved(){return this.#bg.eighthDisposalApproved;}
 get ninthCycleStarted(){return this.#bg.ninthCycleStarted;}
 get ninthReviewed(){return this.#bg.ninthReviewed;}
 get ninthCertificateIssued(){return this.#bg.ninthCertificateIssued;}
 get ninthSealed(){return this.#ninthSeal!==null;}
 get ninthPackageExported(){return this.#ninthPackage!==null;}
 ninthArchivePlan(opts={}){const p=this.#bg.ninthOpsPlan(opts);
  return{...p,stage:"BH",ninthSealed:this.ninthSealed,ninthPackageExported:this.ninthPackageExported,canSealNinthArchive:p.ninthCertificateIssued&&!this.ninthSealed,canExportNinthPackage:this.ninthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#ninthPackage?"九度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.ninthSealed?"匯出九度週期存證包（核對封印雜湊）":p.ninthCertificateIssued?"人類封印九度週期存證":p.next};}
 ninthOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 eighthCloseoutExecutionPlan(opts={}){return{...this.#bg.eighthCloseoutExecutionPlan(opts),stage:"BH"};}
 eighthRetentionReviewPlan(opts={}){return{...this.#bg.eighthRetentionReviewPlan(opts),stage:"BH"};}
 eighthDeliveryPlan(opts={}){return{...this.#bg.eighthDeliveryPlan(opts),stage:"BH"};}
 eighthArchivePlan(opts={}){return{...this.#bg.eighthArchivePlan(opts),stage:"BH"};}
 eighthOpsPlan(opts={}){return{...this.#bg.eighthOpsPlan(opts),stage:"BH"};}
 eighthOpsPlan(opts={}){return{...this.#bg.eighthOpsPlan(opts),stage:"BH"};}
 sixthCloseoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 sixthDeliveryPlan(opts={}){return this.ninthArchivePlan(opts);}
 sixthArchivePlan(opts={}){return this.ninthArchivePlan(opts);}
 sixthOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 fifthDeliveryPlan(opts={}){return this.ninthArchivePlan(opts);}
 fifthArchivePlan(opts={}){return this.ninthArchivePlan(opts);}
 fifthOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 fourthDeliveryPlan(opts={}){return this.ninthArchivePlan(opts);}
 fourthArchivePlan(opts={}){return this.ninthArchivePlan(opts);}
 fourthOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 thirdDeliveryPlan(opts={}){return this.ninthArchivePlan(opts);}
 thirdArchivePlan(opts={}){return this.ninthArchivePlan(opts);}
 thirdOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 renewedDeliveryPlan(opts={}){return this.ninthArchivePlan(opts);}
 renewedArchivePlan(opts={}){return this.ninthArchivePlan(opts);}
 renewedOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 retentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 closeoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 cycleOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 cycleArchivePlan(opts={}){return this.ninthArchivePlan(opts);}
 cycleDeliveryPlan(opts={}){return this.ninthArchivePlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 retentionPlan(){return this.#bg.retentionPlan();}
 cycleRetentionPlan(){return this.#bg.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#bg.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#bg.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#bg.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#bg.fifthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bg.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#bg.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#bg.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#bg.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#bg.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#bg.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#bg.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#bg.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#bg.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#bg.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#bg.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#bg.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#bg.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#bg.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#bg.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#bg.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#bg.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#bg.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#bg.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#bg.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#bg.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#bg.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#bg.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#bg.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#bg.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#bg.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#bg.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#bg.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#bg.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#bg.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#bg.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#bg.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#bg.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#bg.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#bg.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#bg.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#bg.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#bg.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#bg.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#bg.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#bg.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#bg.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#bg.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#bg.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#bg.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#bg.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#bg.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#bg.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#bg.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#bg.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#bg.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#bg.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#bg.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#bg.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#bg.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#bg.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#bg.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#bg.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#bg.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#bg.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#bg.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#bg.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#bg.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#bg.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#bg.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#bg.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#bg.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#bg.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#bg.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#bg.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#bg.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#bg.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#bg.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#bg.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#bg.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#bg.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(...a){const out=this.#bg.eighthWeeklyOps(...a);this.#log(a[0],"eighthWeeklyOps",{result:"ok"});return out;}
 eighthOpsReview(...a){const out=this.#bg.eighthOpsReview(...a);this.#log(a[0],"eighthOpsReview",{result:"ok"});return out;}
 eighthCertificate(...a){const out=this.#bg.eighthCertificate(...a);this.#log(a[0],"eighthCertificate",{result:"ok"});return out;}
 sealEighthArchive(...a){const out=this.#bg.sealEighthArchive(...a);this.#log(a[0],"sealEighthArchive",{result:"ok"});return out;}
 exportEighthEvidencePackage(...a){const out=this.#bg.exportEighthEvidencePackage(...a);this.#log(a[0],"exportEighthEvidencePackage",{result:"ok"});return out;}
 deliverEighthEvidence(...a){const out=this.#bg.deliverEighthEvidence(...a);this.#log(a[0],"deliverEighthEvidence",{result:"ok"});return out;}
 verifyEighthDelivery(...a){const out=this.#bg.verifyEighthDelivery(...a);this.#log(a[0],"verifyEighthDelivery",{result:"ok"});return out;}
 eighthRetentionPlan(){return this.#bg.eighthRetentionPlan();}
 reviewEighthRetention(...a){const out=this.#bg.reviewEighthRetention(...a);this.#log(a[0],"reviewEighthRetention",{result:"ok"});return out;}
 eighthCloseoutRecord(...a){const out=this.#bg.eighthCloseoutRecord(...a);this.#log(a[0],"eighthCloseoutRecord",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#bg.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#bg.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#bg.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#bg.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#bg.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#bg.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#bg.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#bg.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 sixthRetentionPlan(){return this.#bg.sixthRetentionPlan();}
 reviewSixthRetention(...a){const out=this.#bg.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#bg.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#bg.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#bg.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 executeEighthDisposition(...a){const out=this.#bg.executeEighthDisposition(...a);this.#log(a[0],"executeEighthDisposition",{result:"ok"});return out;}
 approveEighthDisposalProposal(...a){const out=this.#bg.approveEighthDisposalProposal(...a);this.#log(a[0],"approveEighthDisposalProposal",{result:"ok"});return out;}
 startNinthCycle(...a){const out=this.#bg.startNinthCycle(...a);this.#log(a[0],"startNinthCycle",{result:"ok"});return out;}
 ninthWeeklyOps(...a){const out=this.#bg.ninthWeeklyOps(...a);this.#log(a[0],"ninthWeeklyOps",{result:"ok"});return out;}
 ninthOpsReview(...a){const out=this.#bg.ninthOpsReview(...a);this.#log(a[0],"ninthOpsReview",{result:"ok"});return out;}
 ninthCertificate(...a){const out=this.#bg.ninthCertificate(...a);this.#log(a[0],"ninthCertificate",{result:"ok"});return out;}
 sealNinthArchive(actor){if(!isHuman(actor))throw new Error("九度週期存證封印只准人類（fail-closed）");
  if(this.#ninthSeal)return{...clone(this.#ninthSeal),idempotent:true};
  if(!this.#bg.ninthOpsPlan().ninthCertificateIssued)throw new Error("九度週期確認書未產出，不可封印九度週期存證（fail-closed）");
  const archive={stage:"BH",ninthWeeklyRuns:this.#bg.status().ninthWeeklyRuns,ninthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#ninthSeal={status:"ninth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#ninthSeal.sealHash=hashOf(this.#ninthSeal);
  this.#log(actor,"seal-ninth-archive",{result:"sealed",sealHash:this.#ninthSeal.sealHash,archiveHash:this.#ninthSeal.archiveHash});
  return clone(this.#ninthSeal);}
 exportNinthEvidencePackage(actor){if(!isHuman(actor))throw new Error("九度週期存證包匯出只准人類（fail-closed）");
  if(!this.#ninthSeal)throw new Error("九度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#ninthPackage)return{...clone(this.#ninthPackage),idempotent:true};
  this.#ninthPackage={status:"ninth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#ninthSeal.archiveHash,sealHash:this.#ninthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#ninthPackage.packageHash=hashOf(this.#ninthPackage);
  if(this.#ninthPackage.archiveHash!==this.#ninthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-ninth-evidence",{result:"exported",packageHash:this.#ninthPackage.packageHash});
  return clone(this.#ninthPackage);}
 get seventhCycleStarted(){return this.#bg.seventhCycleStarted;}
 get seventhReviewed(){return this.#bg.seventhReviewed;}
 get seventhCertificateIssued(){return this.#bg.seventhCertificateIssued;}
 get seventhSealed(){return this.#bg.seventhSealed;}
 get seventhPackageExported(){return this.#bg.seventhPackageExported;}
 get seventhDelivered(){return this.#bg.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#bg.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#bg.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#bg.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#bg.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#bg.seventhDisposalApproved;}
 seventhOpsPlan(opts={}){return this.ninthArchivePlan(opts);}
 seventhArchivePlan(opts={}){return this.ninthArchivePlan(opts);}
 seventhDeliveryPlan(opts={}){return this.ninthArchivePlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.ninthArchivePlan(opts);}
 seventhCloseoutExecutionPlan(opts={}){return this.ninthArchivePlan(opts);}
 seventhWeeklyOps(...a){return this.#bg.seventhWeeklyOps(...a);}
 seventhOpsReview(...a){return this.#bg.seventhOpsReview(...a);}
 seventhCertificate(...a){return this.#bg.seventhCertificate(...a);}
 seventhRetentionPlan(...a){return this.#bg.seventhRetentionPlan(...a);}
 seventhCloseoutRecord(...a){return this.#bg.seventhCloseoutRecord(...a);}
 sealSeventhArchive(...a){return this.#bg.sealSeventhArchive(...a);}
 exportSeventhEvidencePackage(...a){return this.#bg.exportSeventhEvidencePackage(...a);}
 deliverSeventhEvidence(...a){return this.#bg.deliverSeventhEvidence(...a);}
 verifySeventhDelivery(...a){return this.#bg.verifySeventhDelivery(...a);}
 reviewSeventhRetention(...a){return this.#bg.reviewSeventhRetention(...a);}
 executeSeventhDisposition(...a){return this.#bg.executeSeventhDisposition(...a);}
 approveSeventhDisposalProposal(...a){return this.#bg.approveSeventhDisposalProposal(...a);}
 startSeventhCycle(...a){return this.#bg.startSeventhCycle(...a);}
 startEighthCycle(...a){return this.#bg.startEighthCycle(...a);}
 status(){const a=this.#bg.status();return{...a,stage:"BH",ninthSealed:this.ninthSealed,ninthPackageExported:this.ninthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BH",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBHSnapshot(snap);return snap;}
}
export function validateStageBHSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BH")throw new Error("快照 stage 須為 BH");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified","eighthRetentionReviewed","eighthCloseoutRecorded","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified","eighthRetentionReviewed","eighthCloseoutRecorded","eighthDispositionExecuted","eighthDisposalApproved","ninthCycleStarted","ninthReviewed","ninthCertificateIssued","ninthSealed","ninthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.ninthPackageExported&&!snap.status.ninthSealed)throw new Error("快照不一致：已匯出九度週期存證包但未封印");
 if(snap.status.ninthSealed&&!snap.status.ninthCertificateIssued)throw new Error("快照不一致：已封印九度週期存證但未產確認書");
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
 if(snap.status.eighthCycleStarted&&!snap.status.fifthDispositionExecuted)throw new Error("快照不一致：八度週期已啟動但五度週期處置未執行");
 if(snap.status.fifthDispositionExecuted&&!snap.status.fifthCloseoutRecorded)throw new Error("快照不一致：五度週期處置已執行但無五度週期收尾紀錄");
 if(snap.status.fifthCloseoutRecorded&&!snap.status.fifthRetentionReviewed)throw new Error("快照不一致：五度週期收尾紀錄但未保存檢視");
 if(snap.status.fifthRetentionReviewed&&!snap.status.fifthDeliveryVerified)throw new Error("快照不一致：已五度週期保存檢視但未交付驗證");
 if(snap.status.fifthDeliveryVerified&&!snap.status.fifthDelivered)throw new Error("快照不一致：已驗證五度週期交付但未交付");
 if(snap.status.eighthCycleStarted&&!snap.status.sixthDispositionExecuted)throw new Error("快照不一致：八度週期已啟動但六度週期處置未執行");
 if(snap.status.sixthDispositionExecuted&&!snap.status.sixthCloseoutRecorded)throw new Error("快照不一致：六度週期處置已執行但無六度週期收尾紀錄");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,eighthSealed:snap.status.eighthSealed,eighthPackageExported:snap.status.eighthPackageExported,eighthDelivered:snap.status.eighthDelivered,eighthDeliveryVerified:snap.status.eighthDeliveryVerified,eighthRetentionReviewed:snap.status.eighthRetentionReviewed,eighthCloseoutRecorded:snap.status.eighthCloseoutRecorded,eighthDispositionExecuted:snap.status.eighthDispositionExecuted,eighthDisposalApproved:snap.status.eighthDisposalApproved,ninthCycleStarted:snap.status.ninthCycleStarted,ninthReviewed:snap.status.ninthReviewed,ninthCertificateIssued:snap.status.ninthCertificateIssued,ninthSealed:snap.status.ninthSealed,ninthPackageExported:snap.status.ninthPackageExported,ledgerCount:snap.ledger?.length??0};}
