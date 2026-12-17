// 個人聖櫃階段 AB（2026-12-17）：觸發實跑與再次週期保存檢視執行
// AB 計畫：任一觸發依 AA executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾紀錄、
// 收尾處置與次週期啟動、次週期運轉檢視與確認書、次週期存證封印匯出
// 交付驗證、次週期到期保存檢視與收尾紀錄、次週期收尾處置與再次週期
// 啟動、再次週期運轉檢視與確認書、再次週期存證封印匯出交付驗證、
// 再次週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是再次週期收尾處置執行／三度週期層（包覆 AA）：處置計畫唯讀、
// 收尾處置只准人類且須再次週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、三度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAB{
 #aa;#now;#ledger=[];#seq=0;#review=null;#record=null;#disposition=null;#disposalApproval=null;#third=null;
 constructor({stageAA,now=()=>new Date()}={}){if(!stageAA)throw new Error("須注入 PersonalVaultStageAA");this.#aa=stageAA;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get renewedDispositionExecuted(){return this.#disposition!==null;}
 get renewedDisposalApproved(){return this.#disposalApproval!==null;}
 get thirdCycleStarted(){return this.#third!==null;}
 renewedCloseoutExecutionPlan(opts={}){const p=this.#aa.renewedRetentionReviewPlan(opts);
  return{...p,stage:"AB",renewedDispositionExecuted:this.renewedDispositionExecuted,renewedDispositionStatus:this.#disposition?.status??null,renewedDisposalApproved:this.renewedDisposalApproved,thirdCycleStarted:this.thirdCycleStarted,canExecuteRenewedDisposition:p.renewedCloseoutRecorded&&!this.renewedDispositionExecuted,canApproveRenewedDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.renewedDisposalApproved,canStartThirdCycle:this.renewedDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.thirdCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.thirdCycleStarted?"三度週期已啟動（每週健康＋90 天輪換）":this.renewedDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"再次週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動三度週期"):p.renewedCloseoutRecorded?"人類執行再次週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 renewedRetentionReviewPlan(opts={}){return this.renewedCloseoutExecutionPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.renewedCloseoutExecutionPlan(opts);}
 renewedArchivePlan(opts={}){return this.renewedCloseoutExecutionPlan(opts);}
 renewedOpsPlan(opts={}){return this.renewedCloseoutExecutionPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.renewedCloseoutExecutionPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#aa.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#aa.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#aa.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#aa.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#aa.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#aa.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#aa.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#aa.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#aa.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#aa.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#aa.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#aa.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#aa.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#aa.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#aa.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#aa.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#aa.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#aa.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#aa.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#aa.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#aa.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#aa.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#aa.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#aa.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#aa.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#aa.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#aa.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#aa.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#aa.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#aa.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#aa.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#aa.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#aa.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#aa.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#aa.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#aa.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#aa.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#aa.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#aa.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#aa.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#aa.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#aa.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#aa.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#aa.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(actor,opts={}){const out=this.#aa.reviewRenewedRetention(actor,opts);if(!this.#review)this.#review=clone(out);this.#log(actor,"review-renewed-retention",{result:out.idempotent?"idempotent":"reviewed",decision:this.#review.decision,reviewHash:out.reviewHash});return out;}
 renewedCloseoutRecord(actor){const out=this.#aa.renewedCloseoutRecord(actor);const idem=!!this.#record;if(!this.#record)this.#record=clone(out);this.#log(actor,"renewed-closeout-record",{result:idem?"idempotent":"recorded",recordHash:this.#record.recordHash});return idem?{...clone(this.#record),idempotent:true}:clone(this.#record);}
 executeRenewedDisposition(actor){if(!isHuman(actor))throw new Error("再次週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#record||!this.#review)throw new Error("再次週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const d=this.#review.decision;
  this.#disposition={status:d==="renew-90"?"renewed-renewed-90-scheduled":d==="keep"?"renewed-kept":"renewed-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:this.#record.recordHash,reviewHash:this.#review.reviewHash,nextReviewDue:this.#review.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-renewed-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveRenewedDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("再次週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准再次週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("再次週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"renewed-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-renewed-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startThirdCycle(actor){if(!isHuman(actor))throw new Error("三度週期啟動只准人類（fail-closed）");
  if(this.#third)return{...clone(this.#third),idempotent:true};
  if(!this.#disposition)throw new Error("再次週期收尾處置未執行，不可啟動三度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("再次週期提議處置未結案，不可啟動三度週期（fail-closed）");
  this.#third={status:"third-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#third.cycleHash=hashOf(this.#third);
  this.#log(actor,"start-third-cycle",{result:"active",cycleHash:this.#third.cycleHash});
  return clone(this.#third);}
 status(){const a=this.#aa.status();return{...a,stage:"AB",renewedDispositionExecuted:this.renewedDispositionExecuted,renewedDispositionStatus:this.#disposition?.status??null,renewedDisposalApproved:this.renewedDisposalApproved,thirdCycleStarted:this.thirdCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AB",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageABSnapshot(snap);return snap;}
}
export function validateStageABSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AB")throw new Error("快照 stage 須為 AB");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirdCycleStarted&&!snap.status.renewedDispositionExecuted)throw new Error("快照不一致：三度週期已啟動但再次週期處置未執行");
 if(snap.status.renewedDispositionExecuted&&!snap.status.renewedCloseoutRecorded)throw new Error("快照不一致：再次週期處置已執行但無再次週期收尾紀錄");
 if(snap.status.renewedCloseoutRecorded&&!snap.status.renewedRetentionReviewed)throw new Error("快照不一致：再次週期收尾紀錄但未保存檢視");
 if(snap.status.renewedRetentionReviewed&&!snap.status.renewedDeliveryVerified)throw new Error("快照不一致：已再次週期保存檢視但未交付驗證");
 if(snap.status.renewedDeliveryVerified&&!snap.status.renewedDelivered)throw new Error("快照不一致：已驗證再次週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,renewedDelivered:snap.status.renewedDelivered,renewedDeliveryVerified:snap.status.renewedDeliveryVerified,renewedRetentionReviewed:snap.status.renewedRetentionReviewed,renewedCloseoutRecorded:snap.status.renewedCloseoutRecorded,renewedDispositionExecuted:snap.status.renewedDispositionExecuted,thirdCycleStarted:snap.status.thirdCycleStarted,ledgerCount:snap.ledger?.length??0};}
