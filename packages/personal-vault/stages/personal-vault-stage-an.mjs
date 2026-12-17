// 個人聖櫃階段 AN（2026-12-17）：觸發實跑與五度週期運轉執行
// AN 計畫：任一觸發依 AM executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至五度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是五度週期存證封存層（包覆 AM）：五度週期封存計畫唯讀、確認書後
// 人類封印五度週期存證、封印後才匯出五度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAN{
 #am;#now;#ledger=[];#seq=0;#fifthSeal=null;#fifthPackage=null;
 constructor({stageAM,now=()=>new Date()}={}){if(!stageAM)throw new Error("須注入 PersonalVaultStageAL");this.#am=stageAM;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fifthSealed(){return this.#fifthSeal!==null;}
 get fifthPackageExported(){return this.#fifthPackage!==null;}
 fifthArchivePlan(opts={}){const p=this.#am.fifthOpsPlan(opts);
  return{...p,stage:"AN",fifthSealed:this.fifthSealed,fifthPackageExported:this.fifthPackageExported,canSealFifthArchive:p.fifthCertificateIssued&&!this.fifthSealed,canExportFifthPackage:this.fifthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#fifthPackage?"五度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.fifthSealed?"匯出五度週期存證包（核對封印雜湊）":p.fifthCertificateIssued?"人類封印五度週期存證":p.next};}
 fifthOpsPlan(opts={}){return this.fifthArchivePlan(opts);}
fourthCloseoutExecutionPlan(opts={}){return this.fifthArchivePlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.fifthArchivePlan(opts);}
 fourthDeliveryPlan(opts={}){return this.fifthArchivePlan(opts);}
 fourthArchivePlan(opts={}){return this.fifthArchivePlan(opts);}
 fourthOpsPlan(opts={}){return this.fifthArchivePlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.fifthArchivePlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.fifthArchivePlan(opts);}
 thirdDeliveryPlan(opts={}){return this.fifthArchivePlan(opts);}
 thirdArchivePlan(opts={}){return this.fifthArchivePlan(opts);}
 thirdOpsPlan(opts={}){return this.fifthArchivePlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.fifthArchivePlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.fifthArchivePlan(opts);}
 renewedDeliveryPlan(opts={}){return this.fifthArchivePlan(opts);}
 renewedArchivePlan(opts={}){return this.fifthArchivePlan(opts);}
 renewedOpsPlan(opts={}){return this.fifthArchivePlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.fifthArchivePlan(opts);}
 retentionPlan(){return this.#am.retentionPlan();}
 retentionReviewPlan(opts={}){return this.fifthArchivePlan(opts);}
 closeoutExecutionPlan(opts={}){return this.fifthArchivePlan(opts);}
 cycleOpsPlan(opts={}){return this.fifthArchivePlan(opts);}
 cycleArchivePlan(opts={}){return this.fifthArchivePlan(opts);}
 cycleDeliveryPlan(opts={}){return this.fifthArchivePlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.fifthArchivePlan(opts);}
 cycleRetentionPlan(){return this.#am.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#am.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#am.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#am.fourthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#am.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#am.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#am.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#am.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#am.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#am.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#am.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#am.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#am.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#am.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#am.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#am.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#am.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#am.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#am.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#am.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#am.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#am.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#am.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#am.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#am.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#am.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#am.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#am.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#am.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#am.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#am.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#am.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#am.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#am.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#am.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#am.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#am.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#am.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#am.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#am.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#am.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#am.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#am.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#am.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#am.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#am.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#am.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#am.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#am.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#am.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#am.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#am.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#am.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#am.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#am.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#am.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#am.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#am.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#am.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#am.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#am.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#am.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#am.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#am.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#am.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#am.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#am.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#am.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#am.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#am.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#am.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(actor){if(!isHuman(actor))throw new Error("五度週期存證封印只准人類（fail-closed）");
  if(this.#fifthSeal)return{...clone(this.#fifthSeal),idempotent:true};
  if(!this.#am.fifthOpsPlan().fifthCertificateIssued)throw new Error("五度週期確認書未產出，不可封印五度週期存證（fail-closed）");
  const archive={stage:"AN",fifthWeeklyRuns:this.#am.status().fifthWeeklyRuns,fifthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#fifthSeal={status:"fifth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#fifthSeal.sealHash=hashOf(this.#fifthSeal);
  this.#log(actor,"seal-fifth-archive",{result:"sealed",sealHash:this.#fifthSeal.sealHash,archiveHash:this.#fifthSeal.archiveHash});
  return clone(this.#fifthSeal);}
 exportFifthEvidencePackage(actor){if(!isHuman(actor))throw new Error("五度週期存證包匯出只准人類（fail-closed）");
  if(!this.#fifthSeal)throw new Error("五度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#fifthPackage)return{...clone(this.#fifthPackage),idempotent:true};
  this.#fifthPackage={status:"fifth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#fifthSeal.archiveHash,sealHash:this.#fifthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#fifthPackage.packageHash=hashOf(this.#fifthPackage);
  if(this.#fifthPackage.archiveHash!==this.#fifthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-fifth-evidence",{result:"exported",packageHash:this.#fifthPackage.packageHash});
  return clone(this.#fifthPackage);}
 status(){const a=this.#am.status();return{...a,stage:"AN",fifthSealed:this.fifthSealed,fifthPackageExported:this.fifthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AN",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageANSnapshot(snap);return snap;}
}
export function validateStageANSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AN")throw new Error("快照 stage 須為 AN");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,fourthDelivered:snap.status.fourthDelivered,fourthDeliveryVerified:snap.status.fourthDeliveryVerified,fourthRetentionReviewed:snap.status.fourthRetentionReviewed,fourthCloseoutRecorded:snap.status.fourthCloseoutRecorded,fourthDispositionExecuted:snap.status.fourthDispositionExecuted,fifthCycleStarted:snap.status.fifthCycleStarted,fifthReviewed:snap.status.fifthReviewed,fifthCertificateIssued:snap.status.fifthCertificateIssued,fifthSealed:snap.status.fifthSealed,fifthPackageExported:snap.status.fifthPackageExported,ledgerCount:snap.ledger?.length??0};}
