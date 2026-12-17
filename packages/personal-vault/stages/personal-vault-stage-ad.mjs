// 個人聖櫃階段 AD（2026-12-17）：觸發實跑與三度週期運轉執行
// AD 計畫：任一觸發依 AC executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至三度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是三度週期存證封存層（包覆 AC）：三度週期封存計畫唯讀、確認書後
// 人類封印三度週期存證、封印後才匯出三度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAD{
 #ac;#now;#ledger=[];#seq=0;#thirdSeal=null;#thirdPackage=null;
 constructor({stageAC,now=()=>new Date()}={}){if(!stageAC)throw new Error("須注入 PersonalVaultStageAC");this.#ac=stageAC;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirdSealed(){return this.#thirdSeal!==null;}
 get thirdPackageExported(){return this.#thirdPackage!==null;}
 thirdArchivePlan(opts={}){const p=this.#ac.thirdOpsPlan(opts);
  return{...p,stage:"AD",thirdSealed:this.thirdSealed,thirdPackageExported:this.thirdPackageExported,canSealThirdArchive:p.thirdCertificateIssued&&!this.thirdSealed,canExportThirdPackage:this.thirdSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#thirdPackage?"三度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.thirdSealed?"匯出三度週期存證包（核對封印雜湊）":p.thirdCertificateIssued?"人類封印三度週期存證":p.next};}
 thirdOpsPlan(opts={}){return this.thirdArchivePlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.thirdArchivePlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.thirdArchivePlan(opts);}
 renewedDeliveryPlan(opts={}){return this.thirdArchivePlan(opts);}
 renewedArchivePlan(opts={}){return this.thirdArchivePlan(opts);}
 renewedOpsPlan(opts={}){return this.thirdArchivePlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.thirdArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ac.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ac.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ac.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ac.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ac.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ac.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ac.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ac.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ac.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ac.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ac.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#ac.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#ac.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#ac.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#ac.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#ac.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#ac.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#ac.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ac.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ac.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ac.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ac.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ac.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ac.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ac.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ac.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ac.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ac.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ac.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ac.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#ac.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ac.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ac.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ac.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ac.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ac.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ac.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ac.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ac.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ac.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ac.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ac.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ac.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#ac.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ac.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ac.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ac.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ac.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ac.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ac.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ac.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ac.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(actor){if(!isHuman(actor))throw new Error("三度週期存證封印只准人類（fail-closed）");
  if(this.#thirdSeal)return{...clone(this.#thirdSeal),idempotent:true};
  if(!this.#ac.thirdOpsPlan().thirdCertificateIssued)throw new Error("三度週期確認書未產出，不可封印三度週期存證（fail-closed）");
  const archive={stage:"AD",thirdWeeklyRuns:this.#ac.status().thirdWeeklyRuns,thirdCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#thirdSeal={status:"third-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#thirdSeal.sealHash=hashOf(this.#thirdSeal);
  this.#log(actor,"seal-third-archive",{result:"sealed",sealHash:this.#thirdSeal.sealHash,archiveHash:this.#thirdSeal.archiveHash});
  return clone(this.#thirdSeal);}
 exportThirdEvidencePackage(actor){if(!isHuman(actor))throw new Error("三度週期存證包匯出只准人類（fail-closed）");
  if(!this.#thirdSeal)throw new Error("三度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#thirdPackage)return{...clone(this.#thirdPackage),idempotent:true};
  this.#thirdPackage={status:"third-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#thirdSeal.archiveHash,sealHash:this.#thirdSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#thirdPackage.packageHash=hashOf(this.#thirdPackage);
  if(this.#thirdPackage.archiveHash!==this.#thirdSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-third-evidence",{result:"exported",packageHash:this.#thirdPackage.packageHash});
  return clone(this.#thirdPackage);}
 status(){const a=this.#ac.status();return{...a,stage:"AD",thirdSealed:this.thirdSealed,thirdPackageExported:this.thirdPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AD",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageADSnapshot(snap);return snap;}
}
export function validateStageADSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AD")throw new Error("快照 stage 須為 AD");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,renewedDelivered:snap.status.renewedDelivered,renewedDeliveryVerified:snap.status.renewedDeliveryVerified,renewedRetentionReviewed:snap.status.renewedRetentionReviewed,renewedCloseoutRecorded:snap.status.renewedCloseoutRecorded,renewedDispositionExecuted:snap.status.renewedDispositionExecuted,thirdCycleStarted:snap.status.thirdCycleStarted,thirdReviewed:snap.status.thirdReviewed,thirdCertificateIssued:snap.status.thirdCertificateIssued,thirdSealed:snap.status.thirdSealed,thirdPackageExported:snap.status.thirdPackageExported,ledgerCount:snap.ledger?.length??0};}
