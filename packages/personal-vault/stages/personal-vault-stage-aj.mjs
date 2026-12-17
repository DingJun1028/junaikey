// 個人聖櫃階段 AJ（2026-12-17）：觸發實跑與四度週期存證封存執行
// AJ 計畫：任一觸發依 AI executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至四度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是四度週期存證交付／保存層（包覆 AI）：四度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAJ{
 #ai;#now;#ledger=[];#seq=0;#fourthDelivery=null;#fourthVerified=null;
 constructor({stageAI,now=()=>new Date()}={}){if(!stageAI)throw new Error("須注入 PersonalVaultStageAI");this.#ai=stageAI;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourthDelivered(){return this.#fourthDelivery!==null;}
 get fourthDeliveryVerified(){return this.#fourthVerified!==null;}
 fourthDeliveryPlan(opts={}){const p=this.#ai.fourthArchivePlan(opts);
  return{...p,stage:"AJ",fourthDelivered:this.fourthDelivered,fourthDeliveryVerified:this.fourthDeliveryVerified,fourthRetentionReviewDue:this.#fourthDelivery?.retentionReviewDue??null,canDeliverFourth:p.fourthPackageExported&&!this.fourthDelivered,canVerifyFourthDelivery:this.fourthDelivered&&!this.fourthDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fourthDeliveryVerified?"四度週期存證已交付驗證（90 天保存檢視）":this.fourthDelivered?"驗證四度週期存證交付雜湊":p.fourthPackageExported?"登記四度週期存證交付目的地":p.next};}
 fourthArchivePlan(opts={}){return this.fourthDeliveryPlan(opts);}
 fourthOpsPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 thirdArchivePlan(opts={}){return this.fourthDeliveryPlan(opts);}
 thirdOpsPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 renewedArchivePlan(opts={}){return this.fourthDeliveryPlan(opts);}
 renewedOpsPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.fourthDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ai.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ai.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ai.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ai.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ai.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ai.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ai.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ai.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ai.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ai.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ai.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#ai.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#ai.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#ai.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#ai.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#ai.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#ai.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#ai.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ai.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ai.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ai.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ai.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ai.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ai.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ai.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ai.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ai.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ai.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ai.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ai.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#ai.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ai.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ai.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ai.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ai.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ai.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ai.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ai.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ai.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ai.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ai.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ai.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ai.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#ai.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ai.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ai.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ai.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ai.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ai.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ai.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ai.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ai.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ai.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ai.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ai.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ai.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#ai.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#ai.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#ai.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#ai.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#ai.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 thirdRetentionPlan(){return this.#ai.thirdRetentionPlan();}
 fourthWeeklyOps(...a){const out=this.#ai.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#ai.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#ai.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#ai.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#ai.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("四度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#fourthDelivery)return{...clone(this.#fourthDelivery),idempotent:true};
  if(!this.#ai.fourthArchivePlan().fourthPackageExported)throw new Error("四度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#ai.exportFourthEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#fourthDelivery={status:"fourth-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#fourthDelivery.deliveryHash=hashOf(this.#fourthDelivery);
  this.#log(actor,"deliver-fourth-evidence",{result:"registered",deliveryHash:this.#fourthDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#fourthDelivery);}
 verifyFourthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("四度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#fourthDelivery)throw new Error("四度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#fourthVerified)return{...clone(this.#fourthVerified),idempotent:true};
  if(packageHash!==this.#fourthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#fourthVerified={status:"fourth-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#fourthDelivery.deliveryHash,retentionReviewDue:this.#fourthDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#fourthVerified.verificationHash=hashOf(this.#fourthVerified);
  this.#log(actor,"verify-fourth-delivery",{result:"verified",verificationHash:this.#fourthVerified.verificationHash});
  return clone(this.#fourthVerified);}
 fourthRetentionPlan(){if(!this.#fourthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"四度週期存證交付後排 90 天保存檢視"};
  return{status:this.#fourthVerified?"active":"pending-verification",reviewDue:this.#fourthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#ai.status();return{...a,stage:"AJ",fourthDelivered:this.fourthDelivered,fourthDeliveryVerified:this.fourthDeliveryVerified,fourthRetentionReviewDue:this.#fourthDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AJ",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAJSnapshot(snap);return snap;}
}
export function validateStageAJSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AJ")throw new Error("快照 stage 須為 AJ");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourthDeliveryVerified&&!snap.status.fourthDelivered)throw new Error("快照不一致：已驗證四度週期交付但未交付");
 if(snap.status.fourthDelivered&&!snap.status.fourthPackageExported)throw new Error("快照不一致：已交付四度週期存證但未匯出");
 if(snap.status.fourthPackageExported&&!snap.status.fourthSealed)throw new Error("快照不一致：已匯出四度週期存證包但未封印");
 if(snap.status.fourthSealed&&!snap.status.fourthCertificateIssued)throw new Error("快照不一致：已封印四度週期存證但未產確認書");
 if(snap.status.fourthCertificateIssued&&!snap.status.fourthReviewed)throw new Error("快照不一致：已產四度週期確認書但未四度週期檢視");
 if(snap.status.fourthReviewed&&!snap.status.fourthCycleStarted)throw new Error("快照不一致：已四度週期檢視但四度週期未啟動");
 if(snap.status.fourthCycleStarted&&!snap.status.thirdDispositionExecuted)throw new Error("快照不一致：四度週期已啟動但三度週期處置未執行");
 if(snap.status.thirdDispositionExecuted&&!snap.status.thirdCloseoutRecorded)throw new Error("快照不一致：三度週期處置已執行但無三度週期收尾紀錄");
 if(snap.status.thirdCloseoutRecorded&&!snap.status.thirdRetentionReviewed)throw new Error("快照不一致：三度週期收尾紀錄但未保存檢視");
 if(snap.status.thirdRetentionReviewed&&!snap.status.thirdDeliveryVerified)throw new Error("快照不一致：已三度週期保存檢視但未交付驗證");
 if(snap.status.thirdDeliveryVerified&&!snap.status.thirdDelivered)throw new Error("快照不一致：已驗證三度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,thirdDelivered:snap.status.thirdDelivered,thirdDeliveryVerified:snap.status.thirdDeliveryVerified,thirdRetentionReviewed:snap.status.thirdRetentionReviewed,thirdCloseoutRecorded:snap.status.thirdCloseoutRecorded,thirdDispositionExecuted:snap.status.thirdDispositionExecuted,fourthCycleStarted:snap.status.fourthCycleStarted,fourthReviewed:snap.status.fourthReviewed,fourthCertificateIssued:snap.status.fourthCertificateIssued,fourthSealed:snap.status.fourthSealed,fourthPackageExported:snap.status.fourthPackageExported,fourthDelivered:snap.status.fourthDelivered,fourthDeliveryVerified:snap.status.fourthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
