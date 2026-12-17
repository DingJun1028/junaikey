// 個人聖櫃階段 BI（2026-12-17）：觸發實跑與九度週期存證封存執行
// BI 計畫：任一觸發依 BH executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至九度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是九度週期存證交付／保存層（包覆 BH）：九度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBI{
 #bh;#now;#ledger=[];#seq=0;#ninthDelivery=null;#ninthVerified=null;
 constructor({stageBH,now=()=>new Date()}={}){if(!stageBH)throw new Error("須注入 PersonalVaultStageBH");this.#bh=stageBH;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#bh.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#bh.sixthDisposalApproved;}
 get eighthCycleStarted(){return this.#bh.eighthCycleStarted;}
 get eighthReviewed(){return this.#bh.eighthReviewed;}
 get eighthCertificateIssued(){return this.#bh.eighthCertificateIssued;}
 get eighthSealed(){return this.#bh.eighthSealed;}
 get eighthPackageExported(){return this.#bh.eighthPackageExported;}
 get eighthDelivered(){return this.#bh.eighthDelivered;}
 get eighthDeliveryVerified(){return this.#bh.eighthDeliveryVerified;}
 get eighthRetentionReviewed(){return this.#bh.eighthRetentionReviewed;}
 get eighthCloseoutRecorded(){return this.#bh.eighthCloseoutRecorded;}
 get eighthDispositionExecuted(){return this.#bh.eighthDispositionExecuted;}
 get eighthDisposalApproved(){return this.#bh.eighthDisposalApproved;}
 get ninthCycleStarted(){return this.#bh.ninthCycleStarted;}
 get ninthReviewed(){return this.#bh.ninthReviewed;}
 get ninthCertificateIssued(){return this.#bh.ninthCertificateIssued;}
 get ninthSealed(){return this.#bh.ninthSealed;}
 get ninthPackageExported(){return this.#bh.ninthPackageExported;}
 get ninthDelivered(){return this.#ninthDelivery!==null;}
 get ninthDeliveryVerified(){return this.#ninthVerified!==null;}
 ninthDeliveryPlan(opts={}){const p=this.#bh.ninthArchivePlan(opts);
  return{...p,stage:"BI",ninthDelivered:this.ninthDelivered,ninthDeliveryVerified:this.ninthDeliveryVerified,ninthRetentionReviewDue:this.#ninthDelivery?.retentionReviewDue??null,canDeliverNinth:p.ninthPackageExported&&!this.ninthDelivered,canVerifyNinthDelivery:this.ninthDelivered&&!this.ninthDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.ninthDeliveryVerified?"九度週期存證已交付驗證（90 天保存檢視）":this.ninthDelivered?"驗證九度週期存證交付雜湊":p.ninthPackageExported?"登記九度週期存證交付目的地":p.next};}
 ninthArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 ninthOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 eighthCloseoutExecutionPlan(opts={}){return{...this.#bh.eighthCloseoutExecutionPlan(opts),stage:"BI"};}
 eighthRetentionReviewPlan(opts={}){return{...this.#bh.eighthRetentionReviewPlan(opts),stage:"BI"};}
 eighthDeliveryPlan(opts={}){return{...this.#bh.eighthDeliveryPlan(opts),stage:"BI"};}
 eighthArchivePlan(opts={}){return{...this.#bh.eighthArchivePlan(opts),stage:"BI"};}
 eighthOpsPlan(opts={}){return{...this.#bh.eighthOpsPlan(opts),stage:"BI"};}
 eighthOpsPlan(opts={}){return{...this.#bh.eighthOpsPlan(opts),stage:"BI"};}
 sixthCloseoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 sixthDeliveryPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 sixthArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 sixthOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fifthArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fifthOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fourthArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 fourthOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 thirdArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 thirdOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 renewedArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 renewedOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 retentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 cycleOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 cycleArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 retentionPlan(){return this.#bh.retentionPlan();}
 cycleRetentionPlan(){return this.#bh.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#bh.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#bh.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#bh.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#bh.fifthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bh.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#bh.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#bh.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#bh.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#bh.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#bh.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#bh.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#bh.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#bh.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#bh.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#bh.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#bh.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#bh.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#bh.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#bh.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#bh.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#bh.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#bh.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#bh.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#bh.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#bh.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#bh.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#bh.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#bh.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#bh.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#bh.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#bh.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#bh.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#bh.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#bh.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#bh.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#bh.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#bh.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#bh.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#bh.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#bh.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#bh.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#bh.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#bh.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#bh.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#bh.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#bh.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#bh.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#bh.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#bh.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#bh.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#bh.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#bh.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#bh.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#bh.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#bh.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#bh.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#bh.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#bh.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#bh.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#bh.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#bh.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#bh.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#bh.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#bh.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#bh.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#bh.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#bh.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#bh.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#bh.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#bh.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#bh.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#bh.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#bh.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#bh.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#bh.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#bh.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#bh.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#bh.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#bh.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#bh.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(...a){const out=this.#bh.eighthWeeklyOps(...a);this.#log(a[0],"eighthWeeklyOps",{result:"ok"});return out;}
 eighthOpsReview(...a){const out=this.#bh.eighthOpsReview(...a);this.#log(a[0],"eighthOpsReview",{result:"ok"});return out;}
 eighthCertificate(...a){const out=this.#bh.eighthCertificate(...a);this.#log(a[0],"eighthCertificate",{result:"ok"});return out;}
 sealEighthArchive(...a){const out=this.#bh.sealEighthArchive(...a);this.#log(a[0],"sealEighthArchive",{result:"ok"});return out;}
 exportEighthEvidencePackage(...a){const out=this.#bh.exportEighthEvidencePackage(...a);this.#log(a[0],"exportEighthEvidencePackage",{result:"ok"});return out;}
 deliverEighthEvidence(...a){const out=this.#bh.deliverEighthEvidence(...a);this.#log(a[0],"deliverEighthEvidence",{result:"ok"});return out;}
 verifyEighthDelivery(...a){const out=this.#bh.verifyEighthDelivery(...a);this.#log(a[0],"verifyEighthDelivery",{result:"ok"});return out;}
 eighthRetentionPlan(){return this.#bh.eighthRetentionPlan();}
 reviewEighthRetention(...a){const out=this.#bh.reviewEighthRetention(...a);this.#log(a[0],"reviewEighthRetention",{result:"ok"});return out;}
 eighthCloseoutRecord(...a){const out=this.#bh.eighthCloseoutRecord(...a);this.#log(a[0],"eighthCloseoutRecord",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#bh.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#bh.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#bh.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#bh.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#bh.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#bh.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#bh.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#bh.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 sixthRetentionPlan(){return this.#bh.sixthRetentionPlan();}
 reviewSixthRetention(...a){const out=this.#bh.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#bh.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#bh.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#bh.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 executeEighthDisposition(...a){const out=this.#bh.executeEighthDisposition(...a);this.#log(a[0],"executeEighthDisposition",{result:"ok"});return out;}
 approveEighthDisposalProposal(...a){const out=this.#bh.approveEighthDisposalProposal(...a);this.#log(a[0],"approveEighthDisposalProposal",{result:"ok"});return out;}
 startNinthCycle(...a){const out=this.#bh.startNinthCycle(...a);this.#log(a[0],"startNinthCycle",{result:"ok"});return out;}
 ninthWeeklyOps(...a){const out=this.#bh.ninthWeeklyOps(...a);this.#log(a[0],"ninthWeeklyOps",{result:"ok"});return out;}
 ninthOpsReview(...a){const out=this.#bh.ninthOpsReview(...a);this.#log(a[0],"ninthOpsReview",{result:"ok"});return out;}
 ninthCertificate(...a){const out=this.#bh.ninthCertificate(...a);this.#log(a[0],"ninthCertificate",{result:"ok"});return out;}
 sealNinthArchive(...a){const out=this.#bh.sealNinthArchive(...a);this.#log(a[0],"sealNinthArchive",{result:"ok"});return out;}
 exportNinthEvidencePackage(...a){const out=this.#bh.exportNinthEvidencePackage(...a);this.#log(a[0],"exportNinthEvidencePackage",{result:"ok"});return out;}
 deliverNinthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("九度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#ninthDelivery)return{...clone(this.#ninthDelivery),idempotent:true};
  if(!this.#bh.ninthArchivePlan().ninthPackageExported)throw new Error("九度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#bh.exportNinthEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#ninthDelivery={status:"ninth-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#ninthDelivery.deliveryHash=hashOf(this.#ninthDelivery);
  this.#log(actor,"deliver-ninth-evidence",{result:"registered",deliveryHash:this.#ninthDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#ninthDelivery);}
 verifyNinthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("九度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#ninthDelivery)throw new Error("九度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#ninthVerified)return{...clone(this.#ninthVerified),idempotent:true};
  if(packageHash!==this.#ninthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#ninthVerified={status:"ninth-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#ninthDelivery.deliveryHash,retentionReviewDue:this.#ninthDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#ninthVerified.verificationHash=hashOf(this.#ninthVerified);
  this.#log(actor,"verify-ninth-delivery",{result:"verified",verificationHash:this.#ninthVerified.verificationHash});
  return clone(this.#ninthVerified);}
 ninthRetentionPlan(){if(!this.#ninthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"九度週期存證交付後排 90 天保存檢視"};
  return{status:this.#ninthVerified?"active":"pending-verification",reviewDue:this.#ninthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 get seventhCycleStarted(){return this.#bh.seventhCycleStarted;}
 get seventhReviewed(){return this.#bh.seventhReviewed;}
 get seventhCertificateIssued(){return this.#bh.seventhCertificateIssued;}
 get seventhSealed(){return this.#bh.seventhSealed;}
 get seventhPackageExported(){return this.#bh.seventhPackageExported;}
 get seventhDelivered(){return this.#bh.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#bh.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#bh.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#bh.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#bh.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#bh.seventhDisposalApproved;}
 seventhOpsPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 seventhArchivePlan(opts={}){return this.ninthDeliveryPlan(opts);}
 seventhDeliveryPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 seventhCloseoutExecutionPlan(opts={}){return this.ninthDeliveryPlan(opts);}
 seventhWeeklyOps(...a){return this.#bh.seventhWeeklyOps(...a);}
 seventhOpsReview(...a){return this.#bh.seventhOpsReview(...a);}
 seventhCertificate(...a){return this.#bh.seventhCertificate(...a);}
 seventhRetentionPlan(...a){return this.#bh.seventhRetentionPlan(...a);}
 seventhCloseoutRecord(...a){return this.#bh.seventhCloseoutRecord(...a);}
 sealSeventhArchive(...a){return this.#bh.sealSeventhArchive(...a);}
 exportSeventhEvidencePackage(...a){return this.#bh.exportSeventhEvidencePackage(...a);}
 deliverSeventhEvidence(...a){return this.#bh.deliverSeventhEvidence(...a);}
 verifySeventhDelivery(...a){return this.#bh.verifySeventhDelivery(...a);}
 reviewSeventhRetention(...a){return this.#bh.reviewSeventhRetention(...a);}
 executeSeventhDisposition(...a){return this.#bh.executeSeventhDisposition(...a);}
 approveSeventhDisposalProposal(...a){return this.#bh.approveSeventhDisposalProposal(...a);}
 startSeventhCycle(...a){return this.#bh.startSeventhCycle(...a);}
 startEighthCycle(...a){return this.#bh.startEighthCycle(...a);}
 status(){const a=this.#bh.status();return{...a,stage:"BI",ninthSealed:this.ninthSealed,ninthPackageExported:this.ninthPackageExported,ninthDelivered:this.ninthDelivered,ninthDeliveryVerified:this.ninthDeliveryVerified,ninthRetentionReviewDue:this.#ninthDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BI",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBISnapshot(snap);return snap;}
}
export function validateStageBISnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BI")throw new Error("快照 stage 須為 BI");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified","eighthRetentionReviewed","eighthCloseoutRecorded","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified","eighthRetentionReviewed","eighthCloseoutRecorded","eighthDispositionExecuted","eighthDisposalApproved","ninthCycleStarted","ninthReviewed","ninthCertificateIssued","ninthSealed","ninthPackageExported","ninthDelivered","ninthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.ninthDeliveryVerified&&!snap.status.ninthDelivered)throw new Error("快照不一致：已驗證九度週期交付但未交付");
 if(snap.status.ninthDelivered&&!snap.status.ninthPackageExported)throw new Error("快照不一致：已交付九度週期存證但未匯出");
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,eighthSealed:snap.status.eighthSealed,eighthPackageExported:snap.status.eighthPackageExported,eighthDelivered:snap.status.eighthDelivered,eighthDeliveryVerified:snap.status.eighthDeliveryVerified,eighthRetentionReviewed:snap.status.eighthRetentionReviewed,eighthCloseoutRecorded:snap.status.eighthCloseoutRecorded,eighthDispositionExecuted:snap.status.eighthDispositionExecuted,eighthDisposalApproved:snap.status.eighthDisposalApproved,ninthCycleStarted:snap.status.ninthCycleStarted,ninthReviewed:snap.status.ninthReviewed,ninthCertificateIssued:snap.status.ninthCertificateIssued,ninthSealed:snap.status.ninthSealed,ninthPackageExported:snap.status.ninthPackageExported,ninthDelivered:snap.status.ninthDelivered,ninthDeliveryVerified:snap.status.ninthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
