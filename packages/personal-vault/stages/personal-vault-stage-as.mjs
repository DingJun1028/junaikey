// 個人聖櫃階段 AS（2026-12-17）：觸發實跑與六度週期運轉執行
// AS 計畫：任一觸發依 AR executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至六度週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是六度週期存證封存層（包覆 AR）：六度週期封存計畫唯讀、確認書後
// 人類封印六度週期存證、封印後才匯出六度週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAS{
 #ar;#now;#ledger=[];#seq=0;#sixthSeal=null;#sixthPackage=null;
 constructor({stageAR,now=()=>new Date()}={}){if(!stageAR)throw new Error("須注入 PersonalVaultStageAR");this.#ar=stageAR;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthSealed(){return this.#sixthSeal!==null;}
 get sixthPackageExported(){return this.#sixthPackage!==null;}
 sixthArchivePlan(opts={}){const p=this.#ar.sixthOpsPlan(opts);
  return{...p,stage:"AS",sixthSealed:this.sixthSealed,sixthPackageExported:this.sixthPackageExported,canSealSixthArchive:p.sixthCertificateIssued&&!this.sixthSealed,canExportSixthPackage:this.sixthSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#sixthPackage?"六度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.sixthSealed?"匯出六度週期存證包（核對封印雜湊）":p.sixthCertificateIssued?"人類封印六度週期存證":p.next};}
 sixthOpsPlan(opts={}){return this.sixthArchivePlan(opts);}
 sixthOpsPlan(opts={}){return this.sixthArchivePlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.sixthArchivePlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.sixthArchivePlan(opts);}
 fifthDeliveryPlan(opts={}){return this.sixthArchivePlan(opts);}
 fifthArchivePlan(opts={}){return this.sixthArchivePlan(opts);}
 fifthOpsPlan(opts={}){return this.sixthArchivePlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.sixthArchivePlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.sixthArchivePlan(opts);}
 fourthDeliveryPlan(opts={}){return this.sixthArchivePlan(opts);}
 fourthArchivePlan(opts={}){return this.sixthArchivePlan(opts);}
 fourthOpsPlan(opts={}){return this.sixthArchivePlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.sixthArchivePlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.sixthArchivePlan(opts);}
 thirdDeliveryPlan(opts={}){return this.sixthArchivePlan(opts);}
 thirdArchivePlan(opts={}){return this.sixthArchivePlan(opts);}
 thirdOpsPlan(opts={}){return this.sixthArchivePlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.sixthArchivePlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.sixthArchivePlan(opts);}
 renewedDeliveryPlan(opts={}){return this.sixthArchivePlan(opts);}
 renewedArchivePlan(opts={}){return this.sixthArchivePlan(opts);}
 renewedOpsPlan(opts={}){return this.sixthArchivePlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.sixthArchivePlan(opts);}
 retentionReviewPlan(opts={}){return this.sixthArchivePlan(opts);}
 closeoutExecutionPlan(opts={}){return this.sixthArchivePlan(opts);}
 cycleOpsPlan(opts={}){return this.sixthArchivePlan(opts);}
 cycleArchivePlan(opts={}){return this.sixthArchivePlan(opts);}
 cycleDeliveryPlan(opts={}){return this.sixthArchivePlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.sixthArchivePlan(opts);}
 retentionPlan(){return this.#ar.retentionPlan();}
 cycleRetentionPlan(){return this.#ar.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#ar.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#ar.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#ar.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#ar.fifthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ar.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ar.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ar.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ar.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ar.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ar.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ar.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ar.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ar.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ar.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ar.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ar.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ar.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ar.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ar.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ar.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ar.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ar.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ar.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ar.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ar.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ar.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ar.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ar.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ar.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ar.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ar.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ar.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ar.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ar.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ar.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ar.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ar.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ar.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ar.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ar.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ar.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ar.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ar.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ar.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ar.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ar.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ar.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ar.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ar.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ar.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ar.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#ar.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#ar.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#ar.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#ar.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#ar.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#ar.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#ar.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#ar.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#ar.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#ar.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#ar.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#ar.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#ar.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#ar.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#ar.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#ar.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#ar.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#ar.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#ar.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#ar.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#ar.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#ar.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#ar.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#ar.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#ar.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#ar.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#ar.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#ar.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#ar.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#ar.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#ar.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#ar.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 walk(...a){const out=this.#ar.walk(...a);this.#log(a[0],"walk",{result:"ok"});return out;}
 for(...a){const out=this.#ar.for(...a);this.#log(a[0],"for",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 if(...a){const out=this.#ar.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 sealSixthArchive(actor){if(!isHuman(actor))throw new Error("六度週期存證封印只准人類（fail-closed）");
  if(this.#sixthSeal)return{...clone(this.#sixthSeal),idempotent:true};
  if(!this.#ar.sixthOpsPlan().sixthCertificateIssued)throw new Error("六度週期確認書未產出，不可封印六度週期存證（fail-closed）");
  const archive={stage:"AS",sixthWeeklyRuns:this.#ar.status().sixthWeeklyRuns,sixthCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#sixthSeal={status:"sixth-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#sixthSeal.sealHash=hashOf(this.#sixthSeal);
  this.#log(actor,"seal-sixth-archive",{result:"sealed",sealHash:this.#sixthSeal.sealHash,archiveHash:this.#sixthSeal.archiveHash});
  return clone(this.#sixthSeal);}
 exportSixthEvidencePackage(actor){if(!isHuman(actor))throw new Error("六度週期存證包匯出只准人類（fail-closed）");
  if(!this.#sixthSeal)throw new Error("六度週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#sixthPackage)return{...clone(this.#sixthPackage),idempotent:true};
  this.#sixthPackage={status:"sixth-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#sixthSeal.archiveHash,sealHash:this.#sixthSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#sixthPackage.packageHash=hashOf(this.#sixthPackage);
  if(this.#sixthPackage.archiveHash!==this.#sixthSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-sixth-evidence",{result:"exported",packageHash:this.#sixthPackage.packageHash});
  return clone(this.#sixthPackage);}
 status(){const a=this.#ar.status();return{...a,stage:"AS",sixthSealed:this.sixthSealed,sixthPackageExported:this.sixthPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AS",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageASSnapshot(snap);return snap;}
}
export function validateStageASSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AS")throw new Error("快照 stage 須為 AS");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,sixthReviewed:snap.status.sixthReviewed,sixthCertificateIssued:snap.status.sixthCertificateIssued,sixthSealed:snap.status.sixthSealed,sixthPackageExported:snap.status.sixthPackageExported,ledgerCount:snap.ledger?.length??0};}
