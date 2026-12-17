// 個人聖櫃階段 Z（2026-12-17）：觸發實跑與再次週期存證封存執行
// Z 計畫：任一觸發依 Y executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾紀錄、
// 收尾處置與次週期啟動、次週期運轉檢視與確認書、次週期存證封印匯出
// 交付驗證、次週期到期保存檢視與收尾紀錄、次週期收尾處置與再次週期
// 啟動、再次週期運轉檢視與確認書、再次週期存證封印與匯出；
// 未觸發維持 waiting-triggers，不開 PR。
// 本模組是再次週期存證交付／保存層（包覆 Y）：再次週期交付計畫唯讀、
// 匯出後人類登記交付目的地、雜湊驗證、90 天保存檢視排程，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageZ{
 #y;#now;#ledger=[];#seq=0;#renewedDelivery=null;#renewedVerified=null;
 constructor({stageY,now=()=>new Date()}={}){if(!stageY)throw new Error("須注入 PersonalVaultStageY");this.#y=stageY;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get renewedDelivered(){return this.#renewedDelivery!==null;}
 get renewedDeliveryVerified(){return this.#renewedVerified!==null;}
 renewedDeliveryPlan(opts={}){const p=this.#y.renewedArchivePlan(opts);
  return{...p,stage:"Z",renewedDelivered:this.renewedDelivered,renewedDeliveryVerified:this.renewedDeliveryVerified,renewedRetentionReviewDue:this.#renewedDelivery?.retentionReviewDue??null,canDeliverRenewed:p.renewedPackageExported&&!this.renewedDelivered,canVerifyRenewedDelivery:this.renewedDelivered&&!this.renewedDeliveryVerified,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.renewedDeliveryVerified?"再次週期存證已交付驗證（90 天保存檢視）":this.renewedDelivered?"驗證再次週期存證交付雜湊":p.renewedPackageExported?"登記再次週期存證交付目的地":p.next};}
 renewedArchivePlan(opts={}){return this.renewedDeliveryPlan(opts);}
 renewedOpsPlan(opts={}){return this.renewedDeliveryPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.renewedDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#y.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){return this.#y.anomalyDrafts(...a);}
 healthFirstRun(...a){const out=this.#y.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#y.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#y.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#y.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#y.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#y.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#y.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#y.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#y.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#y.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#y.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#y.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#y.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#y.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#y.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#y.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#y.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#y.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#y.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#y.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#y.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#y.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#y.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#y.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#y.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#y.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#y.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#y.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#y.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#y.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#y.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#y.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#y.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#y.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#y.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#y.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#y.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#y.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#y.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("再次週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#renewedDelivery)return{...clone(this.#renewedDelivery),idempotent:true};
  if(!this.#y.renewedArchivePlan().renewedPackageExported)throw new Error("再次週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#y.exportRenewedEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#renewedDelivery={status:"renewed-delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,autoSent:false,retentionReviewDue:reviewDue,deleted:false,secretsTouched:false};
  this.#renewedDelivery.deliveryHash=hashOf(this.#renewedDelivery);
  this.#log(actor,"deliver-renewed-evidence",{result:"registered",deliveryHash:this.#renewedDelivery.deliveryHash,retentionReviewDue:reviewDue});
  return clone(this.#renewedDelivery);}
 verifyRenewedDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("再次週期存證交付驗證只准人類（fail-closed）");
  if(!this.#renewedDelivery)throw new Error("再次週期存證尚未交付，不可驗證（fail-closed）");
  if(this.#renewedVerified)return{...clone(this.#renewedVerified),idempotent:true};
  if(packageHash!==this.#renewedDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  this.#renewedVerified={status:"renewed-delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#renewedDelivery.deliveryHash,retentionReviewDue:this.#renewedDelivery.retentionReviewDue,deleted:false,secretsTouched:false};
  this.#renewedVerified.verificationHash=hashOf(this.#renewedVerified);
  this.#log(actor,"verify-renewed-delivery",{result:"verified",verificationHash:this.#renewedVerified.verificationHash});
  return clone(this.#renewedVerified);}
 renewedRetentionPlan(){if(!this.#renewedDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"再次週期存證交付後排 90 天保存檢視"};
  return{status:this.#renewedVerified?"active":"pending-verification",reviewDue:this.#renewedDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const y=this.#y.status();return{...y,stage:"Z",renewedDelivered:this.renewedDelivered,renewedDeliveryVerified:this.renewedDeliveryVerified,renewedRetentionReviewDue:this.#renewedDelivery?.retentionReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"Z",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageZSnapshot(snap);return snap;}
}
export function validateStageZSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="Z")throw new Error("快照 stage 須為 Z");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.renewedDeliveryVerified&&!snap.status.renewedDelivered)throw new Error("快照不一致：已驗證再次週期交付但未交付");
 if(snap.status.renewedDelivered&&!snap.status.renewedPackageExported)throw new Error("快照不一致：已交付再次週期存證但未匯出");
 if(snap.status.renewedPackageExported&&!snap.status.renewedSealed)throw new Error("快照不一致：已匯出再次週期存證包但未封印");
 if(snap.status.renewedSealed&&!snap.status.renewedCertificateIssued)throw new Error("快照不一致：已封印再次週期存證但未產確認書");
 if(snap.status.renewedCertificateIssued&&!snap.status.renewedReviewed)throw new Error("快照不一致：已產再次週期確認書但未再次週期檢視");
 if(snap.status.renewedReviewed&&!snap.status.renewedCycleStarted)throw new Error("快照不一致：已再次週期檢視但再次週期未啟動");
 if(snap.status.renewedCycleStarted&&!snap.status.cycleDispositionExecuted)throw new Error("快照不一致：再次週期已啟動但次週期處置未執行");
 if(snap.status.cycleDispositionExecuted&&!snap.status.cycleCloseoutRecorded)throw new Error("快照不一致：次週期處置已執行但無次週期收尾紀錄");
 if(snap.status.cycleCloseoutRecorded&&!snap.status.cycleRetentionReviewed)throw new Error("快照不一致：次週期收尾紀錄但未保存檢視");
 if(snap.status.cycleRetentionReviewed&&!snap.status.cycleDeliveryVerified)throw new Error("快照不一致：已次週期保存檢視但未交付驗證");
 if(snap.status.cycleDeliveryVerified&&!snap.status.cycleDelivered)throw new Error("快照不一致：已驗證次週期交付但未交付");
 if(snap.status.cycleDelivered&&!snap.status.cyclePackageExported)throw new Error("快照不一致：已交付次週期存證但未匯出");
 if(snap.status.cyclePackageExported&&!snap.status.cycleSealed)throw new Error("快照不一致：已匯出次週期存證包但未封印");
 if(snap.status.cycleSealed&&!snap.status.certificateIssued)throw new Error("快照不一致：已封印次週期存證但未產確認書");
 if(snap.status.certificateIssued&&!snap.status.cycleReviewed)throw new Error("快照不一致：已產確認書但未次週期檢視");
 if(snap.status.cycleReviewed&&!snap.status.nextCycleStarted)throw new Error("快照不一致：已次週期檢視但次週期未啟動");
 if(snap.status.nextCycleStarted&&!snap.status.dispositionExecuted)throw new Error("快照不一致：次週期已啟動但處置未執行");
 if(snap.status.dispositionExecuted&&!snap.status.closeoutRecorded)throw new Error("快照不一致：處置已執行但無收尾紀錄");
 if(snap.status.closeoutRecorded&&!snap.status.retentionReviewed)throw new Error("快照不一致：收尾紀錄但未保存檢視");
 if(snap.status.retentionReviewed&&!snap.status.verified)throw new Error("快照不一致：已保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,cycleSealed:snap.status.cycleSealed,cycleDelivered:snap.status.cycleDelivered,cycleDeliveryVerified:snap.status.cycleDeliveryVerified,cycleRetentionReviewed:snap.status.cycleRetentionReviewed,cycleCloseoutRecorded:snap.status.cycleCloseoutRecorded,cycleDispositionExecuted:snap.status.cycleDispositionExecuted,renewedCycleStarted:snap.status.renewedCycleStarted,renewedReviewed:snap.status.renewedReviewed,renewedCertificateIssued:snap.status.renewedCertificateIssued,renewedSealed:snap.status.renewedSealed,renewedPackageExported:snap.status.renewedPackageExported,renewedDelivered:snap.status.renewedDelivered,renewedDeliveryVerified:snap.status.renewedDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
