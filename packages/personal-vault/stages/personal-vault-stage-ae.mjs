// 個人聖櫃階段 AE（2026-12-17）：觸發實跑與三度週期存證封存執行
// AE 計畫：任一觸發依 AD executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至三度週期存證封印與匯出；未觸發維持 waiting-triggers，不開 PR。
// 本模組是三度週期存證交付／保存層（包覆 AD）：三度週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAE{
 #ad;#now;#ledger=[];#seq=0;#thirdDelivery=null;#thirdVerified=null;
 constructor({stageAD,now=()=>new Date()}={}){if(!stageAD)throw new Error("須注入 PersonalVaultStageAD");this.#ad=stageAD;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirdDelivered(){return this.#thirdDelivery!==null;}
 get thirdDeliveryVerified(){return this.#thirdVerified!==null;}
 thirdDeliveryPlan(opts={}){const p=this.#ad.thirdArchivePlan(opts);
  return{...p,stage:"AE",thirdDelivered:this.thirdDelivered,thirdDeliveryVerified:this.thirdDeliveryVerified,thirdRetentionReviewDue:this.#thirdDelivery?.retentionReviewDue??null,canDeliverThird:p.thirdPackageExported&&!this.thirdDelivered,canVerifyThirdDelivery:this.thirdDelivered&&!this.thirdDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.thirdDeliveryVerified?"三度週期存證已交付驗證（90 天保存檢視）":this.thirdDelivered?"驗證三度週期存證交付雜湊":p.thirdPackageExported?"登記三度週期存證交付目的地":p.next};}
 thirdArchivePlan(opts={}){return this.thirdDeliveryPlan(opts);}
 thirdOpsPlan(opts={}){return this.thirdDeliveryPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.thirdDeliveryPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.thirdDeliveryPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.thirdDeliveryPlan(opts);}
 renewedArchivePlan(opts={}){return this.thirdDeliveryPlan(opts);}
 renewedOpsPlan(opts={}){return this.thirdDeliveryPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.thirdDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ad.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ad.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ad.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ad.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ad.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ad.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ad.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ad.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ad.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ad.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ad.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#ad.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#ad.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#ad.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#ad.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#ad.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#ad.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#ad.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ad.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ad.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ad.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ad.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ad.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ad.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ad.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ad.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ad.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ad.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ad.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ad.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#ad.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ad.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ad.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ad.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ad.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ad.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ad.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ad.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ad.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ad.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ad.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ad.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ad.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#ad.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ad.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ad.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ad.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ad.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ad.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ad.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ad.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ad.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}

 sealThirdArchive(...a){const out=this.#ad.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ad.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("三度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#thirdDelivery)return{...clone(this.#thirdDelivery),idempotent:true};
  if(!this.#ad.thirdArchivePlan().thirdPackageExported)throw new Error("三度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#ad.exportThirdEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#thirdDelivery={status:"third-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#thirdDelivery.deliveryHash=hashOf(this.#thirdDelivery);
  this.#log(actor,"deliver-third-evidence",{result:"registered",deliveryHash:this.#thirdDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#thirdDelivery);}
 verifyThirdDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("三度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#thirdDelivery)throw new Error("三度週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#thirdVerified)return{...clone(this.#thirdVerified),idempotent:true};
  if(packageHash!==this.#thirdDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#thirdVerified={status:"third-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#thirdDelivery.deliveryHash,retentionReviewDue:this.#thirdDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#thirdVerified.verificationHash=hashOf(this.#thirdVerified);
  this.#log(actor,"verify-third-delivery",{result:"verified",verificationHash:this.#thirdVerified.verificationHash});
  return clone(this.#thirdVerified);}
 thirdRetentionPlan(){if(!this.#thirdDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"三度週期存證交付後排 90 天保存檢視"};
  return{status:this.#thirdVerified?"active":"pending-verification",reviewDue:this.#thirdDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#ad.status();return{...a,stage:"AE",thirdDelivered:this.thirdDelivered,thirdDeliveryVerified:this.thirdDeliveryVerified,thirdRetentionReviewDue:this.#thirdDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AE",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAESnapshot(snap);return snap;}
}
export function validateStageAESnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AE")throw new Error("快照 stage 須為 AE");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirdDeliveryVerified&&!snap.status.thirdDelivered)throw new Error("快照不一致：已驗證三度週期交付但未交付");
 if(snap.status.thirdDelivered&&!snap.status.thirdPackageExported)throw new Error("快照不一致：已交付三度週期存證但未匯出");
 if(snap.status.thirdPackageExported&&!snap.status.thirdSealed)throw new Error("快照不一致：已匯出三度週期存證包但未封印");
 if(snap.status.thirdSealed&&!snap.status.thirdCertificateIssued)throw new Error("快照不一致：已封印三度週期存證但未產確認書");
 if(snap.status.thirdCertificateIssued&&!snap.status.thirdReviewed)throw new Error("快照不一致：已產三度週期確認書但未三度週期檢視");
 if(snap.status.thirdReviewed&&!snap.status.thirdCycleStarted)throw new Error("快照不一致：已三度週期檢視但三度週期未啟動");
 if(snap.status.thirdCycleStarted&&!snap.status.renewedDispositionExecuted)throw new Error("快照不一致：三度週期已啟動但再次週期處置未執行");
 if(snap.status.renewedDispositionExecuted&&!snap.status.renewedCloseoutRecorded)throw new Error("快照不一致：再次週期處置已執行但無再次週期收尾紀錄");
 if(snap.status.renewedCloseoutRecorded&&!snap.status.renewedRetentionReviewed)throw new Error("快照不一致：再次週期收尾紀錄但未保存檢視");
 if(snap.status.renewedRetentionReviewed&&!snap.status.renewedDeliveryVerified)throw new Error("快照不一致：已再次週期保存檢視但未交付驗證");
 if(snap.status.renewedDeliveryVerified&&!snap.status.renewedDelivered)throw new Error("快照不一致：已驗證再次週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,renewedDelivered:snap.status.renewedDelivered,renewedDeliveryVerified:snap.status.renewedDeliveryVerified,renewedRetentionReviewed:snap.status.renewedRetentionReviewed,renewedCloseoutRecorded:snap.status.renewedCloseoutRecorded,renewedDispositionExecuted:snap.status.renewedDispositionExecuted,thirdCycleStarted:snap.status.thirdCycleStarted,thirdReviewed:snap.status.thirdReviewed,thirdCertificateIssued:snap.status.thirdCertificateIssued,thirdSealed:snap.status.thirdSealed,thirdPackageExported:snap.status.thirdPackageExported,thirdDelivered:snap.status.thirdDelivered,thirdDeliveryVerified:snap.status.thirdDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
