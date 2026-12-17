// 個人聖櫃階段 AU（2026-12-17）：觸發實跑與六度週期存證交付執行
// AU 計畫：任一觸發依 AT executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至六度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是六度週期保存檢視執行／收尾紀錄層（包覆 AT）：檢視計畫唯讀、
// 到期檢視只准人類且須六度週期交付驗證後（續存 90 天／維持／提議處置
// 只登記不刪除）、未到期拒檢視、六度週期收尾紀錄須檢視完成後產出，
// 不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAU{
 #at;#now;#ledger=[];#seq=0;#sixthReview=null;#sixthCloseout=null;
 constructor({stageAT,now=()=>new Date()}={}){if(!stageAT)throw new Error("須注入 PersonalVaultStageAT");this.#at=stageAT;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthSealed(){return this.#at.sixthSealed;}
 get sixthPackageExported(){return this.#at.sixthPackageExported;}
 get sixthDelivered(){return this.#at.sixthDelivered;}
 get sixthDeliveryVerified(){return this.#at.sixthDeliveryVerified;}
 get sixthRetentionReviewed(){return this.#sixthReview!==null;}
 get sixthCloseoutRecorded(){return this.#sixthCloseout!==null;}
 sixthRetentionReviewPlan(opts={}){const p=this.#at.sixthDeliveryPlan(opts);const r=this.#at.sixthRetentionPlan();
  const due=r.reviewDue??p.sixthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"AU",sixthRetentionReviewed:this.sixthRetentionReviewed,sixthRetentionDecision:this.#sixthReview?.decision??null,sixthCloseoutRecorded:this.sixthCloseoutRecorded,sixthRetentionStatus:r.status,sixthRetentionReviewDue:due,sixthNextReviewDue:this.#sixthReview?.nextReviewDue??null,sixthDueReached:dueReached,canReviewSixthRetention:!!p.sixthDeliveryVerified&&dueReached&&!this.sixthRetentionReviewed,canSixthCloseout:this.sixthRetentionReviewed&&!this.sixthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.sixthCloseoutRecorded?"六度週期收尾紀錄已產出（收尾處置／七度週期）":this.sixthRetentionReviewed?"六度週期保存檢視已登記，收尾紀錄可產出":p.sixthDeliveryVerified?(dueReached?"人類執行六度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`六度週期保存檢視未到期（${due}），維持六度週期運轉`):p.next};}
 sixthDeliveryPlan(opts={}){return this.sixthRetentionReviewPlan(opts);}
 sixthArchivePlan(opts={}){return this.sixthDeliveryPlan(opts);}
 sixthOpsPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 sixthOpsPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fifthArchivePlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fifthOpsPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fourthArchivePlan(opts={}){return this.sixthDeliveryPlan(opts);}
 fourthOpsPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 thirdArchivePlan(opts={}){return this.sixthDeliveryPlan(opts);}
 thirdOpsPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 renewedArchivePlan(opts={}){return this.sixthDeliveryPlan(opts);}
 renewedOpsPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 retentionReviewPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 cycleOpsPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 cycleArchivePlan(opts={}){return this.sixthDeliveryPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.sixthDeliveryPlan(opts);}
 retentionPlan(){return this.#at.retentionPlan();}
 cycleRetentionPlan(){return this.#at.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#at.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#at.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#at.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#at.fifthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#at.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#at.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#at.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#at.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#at.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#at.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#at.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#at.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#at.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#at.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#at.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#at.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#at.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#at.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#at.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#at.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#at.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#at.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#at.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#at.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#at.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#at.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#at.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#at.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#at.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#at.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#at.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#at.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#at.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#at.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#at.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#at.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#at.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#at.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#at.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#at.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#at.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#at.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#at.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#at.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#at.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#at.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#at.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#at.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#at.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#at.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#at.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#at.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#at.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#at.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#at.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#at.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#at.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#at.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#at.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#at.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#at.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#at.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#at.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#at.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#at.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#at.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#at.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#at.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#at.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#at.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#at.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#at.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#at.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#at.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#at.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#at.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#at.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#at.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#at.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#at.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#at.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#at.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#at.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#at.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#at.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#at.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#at.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 sixthRetentionPlan(){return this.#at.sixthRetentionPlan();}
 reviewSixthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("六度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("六度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#sixthReview)return{...clone(this.#sixthReview),idempotent:true};
  const plan=this.sixthRetentionReviewPlan();
  if(!plan.sixthDeliveryVerified)throw new Error("六度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.sixthDueReached)throw new Error(`六度週期保存檢視未到期（${plan.sixthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.sixthRetentionReviewDue;
  this.#sixthReview={status:"sixth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.sixthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#sixthReview.reviewHash=hashOf(this.#sixthReview);
  this.#log(actor,"review-sixth-retention",{result:"reviewed",decision,reviewHash:this.#sixthReview.reviewHash});
  return clone(this.#sixthReview);}
 sixthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("六度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#sixthCloseout)return{...clone(this.#sixthCloseout),idempotent:true};
  if(!this.#sixthReview)throw new Error("六度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#sixthCloseout={status:"sixth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#sixthReview.decision,reviewHash:this.#sixthReview.reviewHash,nextReviewDue:this.#sixthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#sixthCloseout.recordHash=hashOf(this.#sixthCloseout);
  this.#log(actor,"sixth-closeout-record",{result:"recorded",recordHash:this.#sixthCloseout.recordHash});
  return clone(this.#sixthCloseout);}
 status(){const a=this.#at.status();return{...a,stage:"AU",sixthSealed:this.sixthSealed,sixthPackageExported:this.sixthPackageExported,sixthDelivered:this.sixthDelivered,sixthDeliveryVerified:this.sixthDeliveryVerified,sixthRetentionReviewed:this.sixthRetentionReviewed,sixthRetentionDecision:this.#sixthReview?.decision??null,sixthCloseoutRecorded:this.sixthCloseoutRecorded,sixthNextReviewDue:this.#sixthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AU",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAUSnapshot(snap);return snap;}
}
export function validateStageAUSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AU")throw new Error("快照 stage 須為 AU");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,sixthReviewed:snap.status.sixthReviewed,sixthCertificateIssued:snap.status.sixthCertificateIssued,sixthSealed:snap.status.sixthSealed,sixthPackageExported:snap.status.sixthPackageExported,sixthDelivered:snap.status.sixthDelivered,sixthDeliveryVerified:snap.status.sixthDeliveryVerified,sixthRetentionReviewed:snap.status.sixthRetentionReviewed,sixthCloseoutRecorded:snap.status.sixthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
