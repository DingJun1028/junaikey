// 個人聖櫃階段 AZ（2026-12-17）：觸發實跑與七度週期存證交付執行
// AZ 計畫：任一觸發依 AY executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至七度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是七度週期保存檢視執行／收尾紀錄層（包覆 AY）：檢視計畫唯讀、
// 到期檢視只准人類且須七度週期交付驗證後（續存 90 天／維持／提議處置
// 只登記不刪除）、未到期拒檢視、七度週期收尾紀錄須檢視完成後產出，
// 不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAZ{
 #ay;#now;#ledger=[];#seq=0;#seventhReview=null;#seventhCloseout=null;
 constructor({stageAY,now=()=>new Date()}={}){if(!stageAY)throw new Error("須注入 PersonalVaultStageAY");this.#ay=stageAY;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#ay.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#ay.sixthDisposalApproved;}
 get seventhCycleStarted(){return this.#ay.seventhCycleStarted;}
 get seventhReviewed(){return this.#ay.seventhReviewed;}
 get seventhCertificateIssued(){return this.#ay.seventhCertificateIssued;}
 get seventhSealed(){return this.#ay.seventhSealed;}
 get seventhPackageExported(){return this.#ay.seventhPackageExported;}
 get seventhDelivered(){return this.#ay.seventhDelivered;}
 get seventhDeliveryVerified(){return this.#ay.seventhDeliveryVerified;}
 get seventhRetentionReviewed(){return this.#seventhReview!==null;}
 get seventhCloseoutRecorded(){return this.#seventhCloseout!==null;}
 seventhRetentionReviewPlan(opts={}){const p=this.#ay.seventhDeliveryPlan(opts);const r=this.#ay.seventhRetentionPlan();
  const due=r.reviewDue??p.seventhRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"AZ",seventhRetentionReviewed:this.seventhRetentionReviewed,seventhRetentionDecision:this.#seventhReview?.decision??null,seventhCloseoutRecorded:this.seventhCloseoutRecorded,seventhRetentionStatus:r.status,seventhRetentionReviewDue:due,seventhNextReviewDue:this.#seventhReview?.nextReviewDue??null,seventhDueReached:dueReached,canReviewSeventhRetention:!!p.seventhDeliveryVerified&&dueReached&&!this.seventhRetentionReviewed,canSeventhCloseout:this.seventhRetentionReviewed&&!this.seventhCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.seventhCloseoutRecorded?"七度週期收尾紀錄已產出（收尾處置／八度週期）":this.seventhRetentionReviewed?"七度週期保存檢視已登記，收尾紀錄可產出":p.seventhDeliveryVerified?(dueReached?"人類執行七度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`七度週期保存檢視未到期（${due}），維持七度週期運轉`):p.next};}
 seventhDeliveryPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}

 seventhArchivePlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 seventhOpsPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 sixthCloseoutExecutionPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 sixthDeliveryPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 sixthArchivePlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 sixthOpsPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fifthArchivePlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fifthOpsPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fourthArchivePlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 fourthOpsPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 thirdArchivePlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 thirdOpsPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 renewedArchivePlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 renewedOpsPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 retentionReviewPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 cycleOpsPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 cycleArchivePlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.seventhRetentionReviewPlan(opts);}
 retentionPlan(){return this.#ay.retentionPlan();}
 cycleRetentionPlan(){return this.#ay.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#ay.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#ay.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#ay.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#ay.fifthRetentionPlan();}
 sixthRetentionPlan(){return this.#ay.sixthRetentionPlan();}
 seventhRetentionPlan(){return this.#ay.seventhRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ay.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ay.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ay.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ay.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ay.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ay.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ay.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ay.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ay.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ay.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ay.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ay.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ay.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ay.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ay.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ay.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ay.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ay.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ay.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ay.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ay.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ay.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ay.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ay.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ay.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ay.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ay.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ay.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ay.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ay.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ay.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ay.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ay.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ay.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ay.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ay.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ay.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ay.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ay.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ay.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ay.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ay.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ay.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ay.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ay.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ay.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ay.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#ay.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#ay.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#ay.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#ay.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#ay.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#ay.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#ay.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#ay.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#ay.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#ay.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#ay.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#ay.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#ay.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#ay.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#ay.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#ay.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#ay.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#ay.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#ay.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#ay.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#ay.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#ay.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#ay.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#ay.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#ay.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#ay.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#ay.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#ay.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#ay.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#ay.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#ay.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#ay.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#ay.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#ay.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#ay.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#ay.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 reviewSixthRetention(...a){const out=this.#ay.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#ay.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#ay.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#ay.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 startSeventhCycle(...a){const out=this.#ay.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(...a){const out=this.#ay.seventhWeeklyOps(...a);this.#log(a[0],"seventhWeeklyOps",{result:"ok"});return out;}
 seventhOpsReview(...a){const out=this.#ay.seventhOpsReview(...a);this.#log(a[0],"seventhOpsReview",{result:"ok"});return out;}
 seventhCertificate(...a){const out=this.#ay.seventhCertificate(...a);this.#log(a[0],"seventhCertificate",{result:"ok"});return out;}
 sealSeventhArchive(...a){const out=this.#ay.sealSeventhArchive(...a);this.#log(a[0],"sealSeventhArchive",{result:"ok"});return out;}
 exportSeventhEvidencePackage(...a){const out=this.#ay.exportSeventhEvidencePackage(...a);this.#log(a[0],"exportSeventhEvidencePackage",{result:"ok"});return out;}
 deliverSeventhEvidence(...a){const out=this.#ay.deliverSeventhEvidence(...a);this.#log(a[0],"deliverSeventhEvidence",{result:"ok"});return out;}
 verifySeventhDelivery(...a){const out=this.#ay.verifySeventhDelivery(...a);this.#log(a[0],"verifySeventhDelivery",{result:"ok"});return out;}
 reviewSeventhRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("七度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("七度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#seventhReview)return{...clone(this.#seventhReview),idempotent:true};
  const plan=this.seventhRetentionReviewPlan();
  if(!plan.seventhDeliveryVerified)throw new Error("七度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.seventhDueReached)throw new Error(`七度週期保存檢視未到期（${plan.seventhRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.seventhRetentionReviewDue;
  this.#seventhReview={status:"seventh-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.seventhRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#seventhReview.reviewHash=hashOf(this.#seventhReview);
  this.#log(actor,"review-seventh-retention",{result:"reviewed",decision,reviewHash:this.#seventhReview.reviewHash});
  return clone(this.#seventhReview);}
 seventhCloseoutRecord(actor){if(!isHuman(actor))throw new Error("七度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#seventhCloseout)return{...clone(this.#seventhCloseout),idempotent:true};
  if(!this.#seventhReview)throw new Error("七度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#seventhCloseout={status:"seventh-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#seventhReview.decision,reviewHash:this.#seventhReview.reviewHash,nextReviewDue:this.#seventhReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#seventhCloseout.recordHash=hashOf(this.#seventhCloseout);
  this.#log(actor,"seventh-closeout-record",{result:"recorded",recordHash:this.#seventhCloseout.recordHash});
  return clone(this.#seventhCloseout);}
 status(){const a=this.#ay.status();return{...a,stage:"AZ",seventhRetentionReviewed:this.seventhRetentionReviewed,seventhRetentionDecision:this.#seventhReview?.decision??null,seventhCloseoutRecorded:this.seventhCloseoutRecorded,seventhNextReviewDue:this.#seventhReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AZ",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAZSnapshot(snap);return snap;}
}
export function validateStageAZSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AZ")throw new Error("快照 stage 須為 AZ");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued","seventhSealed","seventhPackageExported","seventhDelivered","seventhDeliveryVerified","seventhRetentionReviewed","seventhCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.seventhCloseoutRecorded&&!snap.status.seventhRetentionReviewed)throw new Error("快照不一致：七度週期收尾紀錄但未保存檢視");
 if(snap.status.seventhRetentionReviewed&&!snap.status.seventhDeliveryVerified)throw new Error("快照不一致：已七度週期保存檢視但未交付驗證");
 if(snap.status.seventhDeliveryVerified&&!snap.status.seventhDelivered)throw new Error("快照不一致：已驗證七度週期交付但未交付");
 if(snap.status.seventhDelivered&&!snap.status.seventhPackageExported)throw new Error("快照不一致：已交付七度週期存證但未匯出");
 if(snap.status.seventhPackageExported&&!snap.status.seventhSealed)throw new Error("快照不一致：已匯出七度週期存證包但未封印");
 if(snap.status.seventhSealed&&!snap.status.seventhCertificateIssued)throw new Error("快照不一致：已封印七度週期存證但未產確認書");
 if(snap.status.seventhCertificateIssued&&!snap.status.seventhReviewed)throw new Error("快照不一致：已產七度週期確認書但未七度週期檢視");
 if(snap.status.seventhReviewed&&!snap.status.seventhCycleStarted)throw new Error("快照不一致：已七度週期檢視但七度週期未啟動");
 if(snap.status.seventhCycleStarted&&!snap.status.sixthDispositionExecuted)throw new Error("快照不一致：七度週期已啟動但六度週期處置未執行");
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,sixthReviewed:snap.status.sixthReviewed,sixthCertificateIssued:snap.status.sixthCertificateIssued,sixthSealed:snap.status.sixthSealed,sixthPackageExported:snap.status.sixthPackageExported,sixthDelivered:snap.status.sixthDelivered,sixthDeliveryVerified:snap.status.sixthDeliveryVerified,sixthRetentionReviewed:snap.status.sixthRetentionReviewed,sixthCloseoutRecorded:snap.status.sixthCloseoutRecorded,sixthDispositionExecuted:snap.status.sixthDispositionExecuted,sixthDisposalApproved:snap.status.sixthDisposalApproved,seventhCycleStarted:snap.status.seventhCycleStarted,seventhReviewed:snap.status.seventhReviewed,seventhCertificateIssued:snap.status.seventhCertificateIssued,seventhSealed:snap.status.seventhSealed,seventhPackageExported:snap.status.seventhPackageExported,seventhDelivered:snap.status.seventhDelivered,seventhDeliveryVerified:snap.status.seventhDeliveryVerified,seventhRetentionReviewed:snap.status.seventhRetentionReviewed,seventhCloseoutRecorded:snap.status.seventhCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}

