// 個人聖櫃階段 BF（2026-12-17）：觸發實跑與八度週期保存檢視執行
// BF 計畫：任一觸發依 BE executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至八度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是八度週期收尾處置執行／九度週期層（包覆 BE）：處置計畫唯讀、
// 收尾處置只准人類且須八度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、九度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBF{
 #be;#now;#ledger=[];#seq=0;#disposition=null;#disposalApproval=null;#ninth=null;
 constructor({stageBE,now=()=>new Date()}={}){if(!stageBE)throw new Error("須注入 PersonalVaultStageBD");this.#be=stageBE;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#be.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#be.sixthDisposalApproved;}
 get eighthCycleStarted(){return this.#be.eighthCycleStarted;}
 get eighthReviewed(){return this.#be.eighthReviewed;}
 get eighthCertificateIssued(){return this.#be.eighthCertificateIssued;}
 get eighthSealed(){return this.#be.eighthSealed;}
 get eighthPackageExported(){return this.#be.eighthPackageExported;}
 get eighthDelivered(){return this.#be.eighthDelivered;}
 get eighthDeliveryVerified(){return this.#be.eighthDeliveryVerified;}
 get eighthRetentionReviewed(){return this.#be.eighthRetentionReviewed;}
 get eighthCloseoutRecorded(){return this.#be.eighthCloseoutRecorded;}
 get eighthDispositionExecuted(){return this.#disposition!==null;}
 get eighthDisposalApproved(){return this.#disposalApproval!==null;}
 get ninthCycleStarted(){return this.#ninth!==null;}
 eighthCloseoutExecutionPlan(opts={}){const p=this.#be.eighthRetentionReviewPlan(opts);
  return{...p,stage:"BF",eighthDispositionExecuted:this.eighthDispositionExecuted,eighthDispositionStatus:this.#disposition?.status??null,eighthDisposalApproved:this.eighthDisposalApproved,ninthCycleStarted:this.ninthCycleStarted,canExecuteEighthDisposition:!!p.eighthCloseoutRecorded&&!this.eighthDispositionExecuted,canApproveEighthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.eighthDisposalApproved,canStartNinthCycle:this.eighthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.ninthCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.ninthCycleStarted?"九度週期已啟動（每週健康＋90 天輪換）":this.eighthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"八度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動九度週期"):p.eighthCloseoutRecorded?"人類執行八度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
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
 retentionPlan(){return this.#be.retentionPlan();}
 cycleRetentionPlan(){return this.#be.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#be.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#be.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#be.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#be.fifthRetentionPlan();}
 sixthRetentionPlan(){return this.#be.sixthRetentionPlan();}
 eighthRetentionPlan(){return this.#be.eighthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#be.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#be.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#be.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#be.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#be.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#be.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#be.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#be.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#be.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#be.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#be.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#be.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#be.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#be.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#be.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#be.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#be.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#be.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#be.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#be.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#be.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#be.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#be.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#be.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#be.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#be.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#be.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#be.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#be.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#be.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#be.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#be.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#be.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#be.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#be.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#be.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#be.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#be.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#be.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#be.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#be.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#be.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#be.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#be.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#be.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#be.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#be.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#be.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#be.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#be.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#be.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#be.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#be.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#be.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#be.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#be.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#be.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#be.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#be.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#be.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#be.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#be.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#be.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#be.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#be.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#be.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#be.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#be.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#be.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#be.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#be.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#be.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#be.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#be.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#be.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#be.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#be.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#be.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#be.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#be.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#be.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#be.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#be.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 reviewSixthRetention(...a){const out=this.#be.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#be.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#be.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#be.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 startEighthCycle(...a){const out=this.#be.startEighthCycle(...a);this.#log(a[0],"startEighthCycle",{result:"ok"});return out;}
 eighthWeeklyOps(...a){const out=this.#be.eighthWeeklyOps(...a);this.#log(a[0],"eighthWeeklyOps",{result:"ok"});return out;}
 eighthOpsReview(...a){const out=this.#be.eighthOpsReview(...a);this.#log(a[0],"eighthOpsReview",{result:"ok"});return out;}
 eighthCertificate(...a){const out=this.#be.eighthCertificate(...a);this.#log(a[0],"eighthCertificate",{result:"ok"});return out;}
 sealEighthArchive(...a){const out=this.#be.sealEighthArchive(...a);this.#log(a[0],"sealEighthArchive",{result:"ok"});return out;}
 exportEighthEvidencePackage(...a){const out=this.#be.exportEighthEvidencePackage(...a);this.#log(a[0],"exportEighthEvidencePackage",{result:"ok"});return out;}
 deliverEighthEvidence(...a){const out=this.#be.deliverEighthEvidence(...a);this.#log(a[0],"deliverEighthEvidence",{result:"ok"});return out;}
 verifyEighthDelivery(...a){const out=this.#be.verifyEighthDelivery(...a);this.#log(a[0],"verifyEighthDelivery",{result:"ok"});return out;}
 reviewEighthRetention(...a){const out=this.#be.reviewEighthRetention(...a);this.#log(a[0],"reviewEighthRetention",{result:"ok"});return out;}
 eighthCloseoutRecord(...a){const out=this.#be.eighthCloseoutRecord(...a);this.#log(a[0],"eighthCloseoutRecord",{result:"ok"});return out;}
 executeEighthDisposition(actor){if(!isHuman(actor))throw new Error("八度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.eighthCloseoutRecorded)throw new Error("八度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const record=this.#be.eighthCloseoutRecord(actor);const d=record.retentionDecision;
  this.#disposition={status:d==="renew-90"?"eighth-renewed-90-scheduled":d==="keep"?"eighth-kept":"eighth-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:record.recordHash,reviewHash:record.reviewHash,nextReviewDue:record.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-eighth-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveEighthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("八度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准八度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("八度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"eighth-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-eighth-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startNinthCycle(actor){if(!isHuman(actor))throw new Error("九度週期啟動只准人類（fail-closed）");
  if(this.#ninth)return{...clone(this.#ninth),idempotent:true};
  if(!this.#disposition)throw new Error("八度週期收尾處置未執行，不可啟動九度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("八度週期提議處置未結案，不可啟動九度週期（fail-closed）");
  this.#ninth={status:"ninth-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#ninth.cycleHash=hashOf(this.#ninth);
  this.#log(actor,"start-ninth-cycle",{result:"active",cycleHash:this.#ninth.cycleHash});
  return clone(this.#ninth);}
 get seventhCycleStarted(){return this.#be.seventhCycleStarted;}
 get seventhReviewed(){return this.#be.seventhReviewed;}
 get seventhCertificateIssued(){return this.#be.seventhCertificateIssued;}
 get seventhSealed(){return this.#be.seventhSealed;}
 get seventhPackageExported(){return this.#be.seventhPackageExported;}
 get seventhDelivered(){return this.#be.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#be.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#be.seventhRetentionReviewed;}
 get seventhCloseoutRecorded(){return this.#be.seventhCloseoutRecorded;}
 get seventhDispositionExecuted(){return this.#be.seventhDispositionExecuted;}
 get seventhDisposalApproved(){return this.#be.seventhDisposalApproved;}
 seventhCloseoutExecutionPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhRetentionReviewPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhDeliveryPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhArchivePlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 seventhOpsPlan(opts={}){return this.eighthRetentionReviewPlan(opts);}
 startSeventhCycle(...a){const out=this.#be.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(...a){const out=this.#be.seventhWeeklyOps(...a);this.#log(a[0],"seventhWeeklyOps",{result:"ok"});return out;}
 seventhOpsReview(...a){const out=this.#be.seventhOpsReview(...a);this.#log(a[0],"seventhOpsReview",{result:"ok"});return out;}
 seventhCertificate(...a){const out=this.#be.seventhCertificate(...a);this.#log(a[0],"seventhCertificate",{result:"ok"});return out;}
 sealSeventhArchive(...a){const out=this.#be.sealSeventhArchive(...a);this.#log(a[0],"sealSeventhArchive",{result:"ok"});return out;}
 exportSeventhEvidencePackage(...a){const out=this.#be.exportSeventhEvidencePackage(...a);this.#log(a[0],"exportSeventhEvidencePackage",{result:"ok"});return out;}
 deliverSeventhEvidence(...a){const out=this.#be.deliverSeventhEvidence(...a);this.#log(a[0],"deliverSeventhEvidence",{result:"ok"});return out;}
 verifySeventhDelivery(...a){const out=this.#be.verifySeventhDelivery(...a);this.#log(a[0],"verifySeventhDelivery",{result:"ok"});return out;}
 seventhRetentionPlan(){return this.#be.seventhRetentionPlan();}
 reviewSeventhRetention(...a){const out=this.#be.reviewSeventhRetention(...a);this.#log(a[0],"reviewSeventhRetention",{result:"ok"});return out;}
 seventhCloseoutRecord(...a){const out=this.#be.seventhCloseoutRecord(...a);this.#log(a[0],"seventhCloseoutRecord",{result:"ok"});return out;}
 executeSeventhDisposition(...a){const out=this.#be.executeSeventhDisposition(...a);this.#log(a[0],"executeSeventhDisposition",{result:"ok"});return out;}
 approveSeventhDisposalProposal(...a){const out=this.#be.approveSeventhDisposalProposal(...a);this.#log(a[0],"approveSeventhDisposalProposal",{result:"ok"});return out;}
 status(){const a=this.#be.status();return{...a,stage:"BF",eighthDispositionExecuted:this.eighthDispositionExecuted,eighthDispositionStatus:this.#disposition?.status??null,eighthDisposalApproved:this.eighthDisposalApproved,ninthCycleStarted:this.ninthCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"BF",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageBFSnapshot(snap);return snap;}
}
export function validateStageBFSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BF")throw new Error("快照 stage 須為 BF");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","eighthCycleStarted","eighthReviewed","eighthCertificateIssued","eighthSealed","eighthPackageExported","eighthDelivered","eighthDeliveryVerified","eighthRetentionReviewed","eighthCloseoutRecorded","eighthDispositionExecuted","eighthDisposalApproved","ninthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,sixthReviewed:snap.status.sixthReviewed,sixthCertificateIssued:snap.status.sixthCertificateIssued,sixthSealed:snap.status.sixthSealed,sixthPackageExported:snap.status.sixthPackageExported,sixthDelivered:snap.status.sixthDelivered,sixthDeliveryVerified:snap.status.sixthDeliveryVerified,sixthRetentionReviewed:snap.status.sixthRetentionReviewed,sixthCloseoutRecorded:snap.status.sixthCloseoutRecorded,sixthDispositionExecuted:snap.status.sixthDispositionExecuted,sixthDisposalApproved:snap.status.sixthDisposalApproved,eighthCycleStarted:snap.status.eighthCycleStarted,eighthReviewed:snap.status.eighthReviewed,eighthCertificateIssued:snap.status.eighthCertificateIssued,eighthSealed:snap.status.eighthSealed,eighthPackageExported:snap.status.eighthPackageExported,eighthDelivered:snap.status.eighthDelivered,eighthDeliveryVerified:snap.status.eighthDeliveryVerified,eighthRetentionReviewed:snap.status.eighthRetentionReviewed,eighthCloseoutRecorded:snap.status.eighthCloseoutRecorded,eighthDispositionExecuted:snap.status.eighthDispositionExecuted,eighthDisposalApproved:snap.status.eighthDisposalApproved,ninthCycleStarted:snap.status.ninthCycleStarted,ledgerCount:snap.ledger?.length??0};}

