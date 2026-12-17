// 個人聖櫃階段 AP（2026-12-17）：觸發實跑與五度週期存證交付執行
// AP 計畫：任一觸發依 AO executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至五度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是五度週期保存檢視執行／收尾紀錄層（包覆 AO）：檢視計畫唯讀、
// 到期檢視只准人類且須五度週期交付驗證後（續存 90 天／維持／提議處置
// 只登記不刪除）、未到期拒檢視、五度週期收尾紀錄須檢視完成後產出，
// 不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
export class PersonalVaultStageAP{
 #ao;#now;#ledger=[];#seq=0;#fifthReview=null;#fifthCloseout=null;
 constructor({stageAO,now=()=>new Date()}={}){if(!stageAO)throw new Error("須注入 PersonalVaultStageAO");this.#ao=stageAO;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fifthSealed(){return this.#ao.fifthSealed;}
 get fifthPackageExported(){return this.#ao.fifthPackageExported;}
 get fifthDelivered(){return this.#ao.fifthDelivered;}
 get fifthDeliveryVerified(){return this.#ao.fifthDeliveryVerified;}
 get fifthRetentionReviewed(){return this.#fifthReview!==null;}
 get fifthCloseoutRecorded(){return this.#fifthCloseout!==null;}
 fifthRetentionReviewPlan(opts={}){const p=this.#ao.fifthDeliveryPlan(opts);const r=this.#ao.fifthRetentionPlan();
  const due=r.reviewDue??p.fifthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"AP",fifthRetentionReviewed:this.fifthRetentionReviewed,fifthRetentionDecision:this.#fifthReview?.decision??null,fifthCloseoutRecorded:this.fifthCloseoutRecorded,fifthRetentionStatus:r.status,fifthRetentionReviewDue:due,fifthNextReviewDue:this.#fifthReview?.nextReviewDue??null,fifthDueReached:dueReached,canReviewFifthRetention:!!p.fifthDeliveryVerified&&dueReached&&!this.fifthRetentionReviewed,canFifthCloseout:this.fifthRetentionReviewed&&!this.fifthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fifthCloseoutRecorded?"五度週期收尾紀錄已產出（收尾處置／六度週期）":this.fifthRetentionReviewed?"五度週期保存檢視已登記，收尾紀錄可產出":p.fifthDeliveryVerified?(dueReached?"人類執行五度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`五度週期保存檢視未到期（${due}），維持五度週期運轉`):p.next};}
 fifthDeliveryPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 fifthArchivePlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 fifthOpsPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 fourthArchivePlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 fourthOpsPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 thirdArchivePlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 thirdOpsPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 renewedArchivePlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 renewedOpsPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 retentionReviewPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 cycleOpsPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 cycleArchivePlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.fifthRetentionReviewPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ao.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 retentionPlan(){return this.#ao.retentionPlan();}
 cycleRetentionPlan(){return this.#ao.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#ao.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#ao.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#ao.fourthRetentionPlan();}
 anomalyDrafts(...a){const out=this.#ao.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ao.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ao.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ao.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ao.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ao.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ao.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ao.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ao.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ao.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ao.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ao.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ao.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ao.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ao.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ao.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ao.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ao.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ao.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ao.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ao.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ao.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ao.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ao.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ao.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ao.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ao.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ao.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ao.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ao.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ao.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ao.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ao.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ao.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ao.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ao.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ao.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ao.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ao.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ao.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ao.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ao.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ao.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ao.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ao.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ao.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#ao.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#ao.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#ao.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#ao.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#ao.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#ao.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#ao.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#ao.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#ao.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#ao.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#ao.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#ao.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#ao.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#ao.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#ao.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#ao.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#ao.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#ao.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#ao.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#ao.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#ao.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#ao.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#ao.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#ao.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 fifthRetentionPlan(){return this.#ao.fifthRetentionPlan();}
 reviewFifthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("五度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("五度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#fifthReview)return{...clone(this.#fifthReview),idempotent:true};
  const plan=this.fifthRetentionReviewPlan();
  if(!plan.fifthDeliveryVerified)throw new Error("五度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.fifthDueReached)throw new Error(`五度週期保存檢視未到期（${plan.fifthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.fifthRetentionReviewDue;
  this.#fifthReview={status:"fifth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.fifthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#fifthReview.reviewHash=hashOf(this.#fifthReview);
  this.#log(actor,"review-fifth-retention",{result:"reviewed",decision,reviewHash:this.#fifthReview.reviewHash});
  return clone(this.#fifthReview);}
 fifthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("五度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#fifthCloseout)return{...clone(this.#fifthCloseout),idempotent:true};
  if(!this.#fifthReview)throw new Error("五度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#fifthCloseout={status:"fifth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#fifthReview.decision,reviewHash:this.#fifthReview.reviewHash,nextReviewDue:this.#fifthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#fifthCloseout.recordHash=hashOf(this.#fifthCloseout);
  this.#log(actor,"fifth-closeout-record",{result:"recorded",recordHash:this.#fifthCloseout.recordHash});
  return clone(this.#fifthCloseout);}
 status(){const a=this.#ao.status();return{...a,stage:"AP",fifthRetentionReviewed:this.fifthRetentionReviewed,fifthRetentionDecision:this.#fifthReview?.decision??null,fifthCloseoutRecorded:this.fifthCloseoutRecorded,fifthNextReviewDue:this.#fifthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AP",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAPSnapshot(snap);return snap;}
}
export function validateStageAPSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AP")throw new Error("快照 stage 須為 AP");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fifthCloseoutRecorded&&!snap.status.fifthRetentionReviewed)throw new Error("快照不一致：五度週期收尾紀錄但未保存檢視");
 if(snap.status.fifthRetentionReviewed&&!snap.status.fifthDeliveryVerified)throw new Error("快照不一致：已五度週期保存檢視但未交付驗證");
 if(snap.status.fifthDeliveryVerified&&!snap.status.fifthDelivered)throw new Error("快照不一致：已驗證五度週期交付但未交付");
 if(snap.status.fifthDelivered&&!snap.status.fifthPackageExported)throw new Error("快照不一致：已交付五度週期存證但未匯出");
 if(snap.status.fifthPackageExported&&!snap.status.fifthSealed)throw new Error("快照不一致：已匯出五度週期存證包但未封印");
 if(snap.status.fifthSealed&&!snap.status.fifthCertificateIssued)throw new Error("快照不一致：已封印五度週期存證但未產確認書");
 if(snap.status.fifthCertificateIssued&&!snap.status.fifthReviewed)throw new Error("快照不一致：已產五度週期確認書但未五度週期檢視");
 if(snap.status.fifthReviewed&&!snap.status.fifthCycleStarted)throw new Error("快照不一致：已五度週期檢視但五度週期未啟動");
 if(snap.status.fifthCycleStarted&&!snap.status.fourthDispositionExecuted)throw new Error("快照不一致：五度週期已啟動但四度週期處置未執行");
 if(snap.status.fourthDispositionExecuted&&!snap.status.fourthCloseoutRecorded)throw new Error("快照不一致：四度週期處置已執行但無四度週期收尾紀錄");
 if(snap.status.fourthCloseoutRecorded&&!snap.status.fourthRetentionReviewed)throw new Error("快照不一致：四度週期收尾紀錄但未保存檢視");
 if(snap.status.fourthRetentionReviewed&&!snap.status.fourthDeliveryVerified)throw new Error("快照不一致：已四度週期保存檢視但未交付驗證");
 if(snap.status.fourthDeliveryVerified&&!snap.status.fourthDelivered)throw new Error("快照不一致：已驗證四度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,fourthDelivered:snap.status.fourthDelivered,fourthDeliveryVerified:snap.status.fourthDeliveryVerified,fourthRetentionReviewed:snap.status.fourthRetentionReviewed,fourthCloseoutRecorded:snap.status.fourthCloseoutRecorded,fourthDispositionExecuted:snap.status.fourthDispositionExecuted,fifthCycleStarted:snap.status.fifthCycleStarted,fifthReviewed:snap.status.fifthReviewed,fifthCertificateIssued:snap.status.fifthCertificateIssued,fifthSealed:snap.status.fifthSealed,fifthPackageExported:snap.status.fifthPackageExported,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}

