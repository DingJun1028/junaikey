// 個人聖櫃階段 Y（2026-12-17）：觸發實跑與再次週期運轉執行
// Y 計畫：任一觸發依 X executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾、收尾處置
// 與次週期啟動、次週期運轉檢視確認書、次週期存證封印匯出交付驗證、
// 次週期到期保存檢視與收尾紀錄、次週期收尾處置與再次週期啟動、再次
// 週期運轉檢視與確認書；未觸發維持 waiting-triggers，不開 PR。
// 本模組是再次週期存證封存層（包覆 X）：再次週期封存計畫唯讀、確認書後
// 人類封印再次週期存證、封印後才匯出再次週期存證包並核對雜湊，
// 不假造完成、不收密鑰值、不自動外送、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageY{
 #x;#now;#ledger=[];#seq=0;#renewedSeal=null;#renewedPackage=null;
 constructor({stageX,now=()=>new Date()}={}){if(!stageX)throw new Error("須注入 PersonalVaultStageX");this.#x=stageX;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get renewedSealed(){return this.#renewedSeal!==null;}
 get renewedPackageExported(){return this.#renewedPackage!==null;}
 renewedArchivePlan(opts={}){const p=this.#x.renewedOpsPlan(opts);
  return{...p,stage:"Y",renewedSealed:this.renewedSealed,renewedPackageExported:this.renewedPackageExported,canSealRenewedArchive:p.renewedCertificateIssued&&!this.renewedSealed,canExportRenewedPackage:this.renewedSealed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#renewedPackage?"再次週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.renewedSealed?"匯出再次週期存證包（核對封印雜湊）":p.renewedCertificateIssued?"人類封印再次週期存證":p.next};}
 renewedOpsPlan(opts={}){return this.renewedArchivePlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.renewedArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#x.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 healthFirstRun(...a){const out=this.#x.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#x.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#x.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 anomalyDrafts(...a){return this.#x.anomalyDrafts(...a);}
 decideAnomalyDraft(...a){const out=this.#x.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#x.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#x.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#x.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#x.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#x.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#x.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#x.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#x.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#x.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#x.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#x.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#x.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#x.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#x.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#x.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#x.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#x.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#x.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#x.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#x.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#x.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#x.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#x.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#x.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#x.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#x.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#x.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#x.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#x.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#x.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#x.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#x.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#x.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(actor){if(!isHuman(actor))throw new Error("再次週期存證封印只准人類（fail-closed）");
  if(this.#renewedSeal)return{...clone(this.#renewedSeal),idempotent:true};
  if(!this.#x.renewedOpsPlan().renewedCertificateIssued)throw new Error("再次週期確認書未產出，不可封印再次週期存證（fail-closed）");
  const archive={stage:"Y",renewedWeeklyRuns:this.#x.status().renewedWeeklyRuns,renewedCertificateIssued:true,deleted:false,secretsTouched:false};
  this.#renewedSeal={status:"renewed-sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:hashOf(archive),deleted:false,secretsTouched:false};
  this.#renewedSeal.sealHash=hashOf(this.#renewedSeal);
  this.#log(actor,"seal-renewed-archive",{result:"sealed",sealHash:this.#renewedSeal.sealHash,archiveHash:this.#renewedSeal.archiveHash});
  return clone(this.#renewedSeal);}
 exportRenewedEvidencePackage(actor){if(!isHuman(actor))throw new Error("再次週期存證包匯出只准人類（fail-closed）");
  if(!this.#renewedSeal)throw new Error("再次週期存證未封印，不可匯出存證包（fail-closed）");
  if(this.#renewedPackage)return{...clone(this.#renewedPackage),idempotent:true};
  this.#renewedPackage={status:"renewed-evidence-package",exportedAt:this.#now().toISOString(),exportedBy:actor.id,archiveHash:this.#renewedSeal.archiveHash,sealHash:this.#renewedSeal.sealHash,autoSent:false,deleted:false,secretsTouched:false};
  this.#renewedPackage.packageHash=hashOf(this.#renewedPackage);
  if(this.#renewedPackage.archiveHash!==this.#renewedSeal.archiveHash)throw new Error("存證包雜湊與封印不符（fail-closed）");
  this.#log(actor,"export-renewed-evidence",{result:"exported",packageHash:this.#renewedPackage.packageHash});
  return clone(this.#renewedPackage);}
 status(){const x=this.#x.status();return{...x,stage:"Y",renewedSealed:this.renewedSealed,renewedPackageExported:this.renewedPackageExported,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"Y",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageYSnapshot(snap);return snap;}
}
export function validateStageYSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="Y")throw new Error("快照 stage 須為 Y");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,cycleSealed:snap.status.cycleSealed,cycleDelivered:snap.status.cycleDelivered,cycleDeliveryVerified:snap.status.cycleDeliveryVerified,cycleRetentionReviewed:snap.status.cycleRetentionReviewed,cycleCloseoutRecorded:snap.status.cycleCloseoutRecorded,cycleDispositionExecuted:snap.status.cycleDispositionExecuted,renewedCycleStarted:snap.status.renewedCycleStarted,renewedReviewed:snap.status.renewedReviewed,renewedCertificateIssued:snap.status.renewedCertificateIssued,renewedSealed:snap.status.renewedSealed,renewedPackageExported:snap.status.renewedPackageExported,ledgerCount:snap.ledger?.length??0};}
