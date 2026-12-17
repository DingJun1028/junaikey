// 個人聖櫃階段 W（2026-12-17）：觸發實跑與次週期保存檢視執行
// W 計畫：任一觸發依 V executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾、收尾處置
// 與次週期啟動、次週期運轉檢視確認書、次週期存證封印匯出交付驗證、
// 次週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是次週期收尾處置執行／再次週期層（包覆 V）：處置計畫唯讀、
// 收尾處置只准人類且須次週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、再次週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageW{
 #v;#now;#ledger=[];#seq=0;#review=null;#record=null;#disposition=null;#disposalApproval=null;#renewed=null;
 constructor({stageV,now=()=>new Date()}={}){if(!stageV)throw new Error("須注入 PersonalVaultStageV");this.#v=stageV;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get cycleDispositionExecuted(){return this.#disposition!==null;}
 get cycleDisposalApproved(){return this.#disposalApproval!==null;}
 get renewedCycleStarted(){return this.#renewed!==null;}
 cycleCloseoutExecutionPlan(opts={}){const p=this.#v.cycleRetentionReviewPlan(opts);
  return{...p,stage:"W",cycleDispositionExecuted:this.cycleDispositionExecuted,cycleDispositionStatus:this.#disposition?.status??null,cycleDisposalApproved:this.cycleDisposalApproved,renewedCycleStarted:this.renewedCycleStarted,canExecuteCycleDisposition:p.cycleCloseoutRecorded&&!this.cycleDispositionExecuted,canApproveCycleDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.cycleDisposalApproved,canStartRenewedCycle:this.cycleDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.renewedCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.renewedCycleStarted?"再次週期已啟動（每週健康＋90 天輪換）":this.cycleDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"次週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動再次週期"):p.cycleCloseoutRecorded?"人類執行次週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 cycleRetentionReviewPlan(opts={}){return this.cycleCloseoutExecutionPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#v.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 healthFirstRun(...a){const out=this.#v.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#v.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#v.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 anomalyDrafts(...a){const out=this.#v.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#v.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#v.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#v.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#v.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#v.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#v.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#v.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#v.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#v.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#v.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#v.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#v.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#v.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#v.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#v.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#v.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#v.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#v.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#v.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#v.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#v.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#v.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#v.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#v.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#v.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(actor,opts={}){const out=this.#v.reviewCycleRetention(actor,opts);if(!this.#review)this.#review=clone(out);this.#log(actor,"review-cycle-retention",{result:out.idempotent?"idempotent":"reviewed",decision:this.#review.decision,reviewHash:out.reviewHash});return out;}
 cycleCloseoutRecord(actor){const out=this.#v.cycleCloseoutRecord(actor);const idem=!!this.#record;if(!this.#record)this.#record=clone(out);this.#log(actor,"cycle-closeout-record",{result:idem?"idempotent":"recorded",recordHash:this.#record.recordHash});return idem?{...clone(this.#record),idempotent:true}:clone(this.#record);}
 executeCycleDisposition(actor){if(!isHuman(actor))throw new Error("次週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#record||!this.#review)throw new Error("次週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const d=this.#review.decision;
  this.#disposition={status:d==="renew-90"?"cycle-renewed-90-scheduled":d==="keep"?"cycle-kept":"cycle-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:this.#record.recordHash,reviewHash:this.#review.reviewHash,nextReviewDue:this.#review.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-cycle-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveCycleDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("次週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准次週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("次週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"cycle-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-cycle-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startRenewedCycle(actor){if(!isHuman(actor))throw new Error("再次週期啟動只准人類（fail-closed）");
  if(this.#renewed)return{...clone(this.#renewed),idempotent:true};
  if(!this.#disposition)throw new Error("次週期收尾處置未執行，不可啟動再次週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("次週期提議處置未結案，不可啟動再次週期（fail-closed）");
  this.#renewed={status:"renewed-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#renewed.cycleHash=hashOf(this.#renewed);
  this.#log(actor,"start-renewed-cycle",{result:"active",cycleHash:this.#renewed.cycleHash});
  return clone(this.#renewed);}
 status(){const v=this.#v.status();return{...v,stage:"W",cycleDispositionExecuted:this.cycleDispositionExecuted,cycleDispositionStatus:this.#disposition?.status??null,cycleDisposalApproved:this.cycleDisposalApproved,renewedCycleStarted:this.renewedCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"W",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageWSnapshot(snap);return snap;}
}
export function validateStageWSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="W")throw new Error("快照 stage 須為 W");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,cycleSealed:snap.status.cycleSealed,cycleDelivered:snap.status.cycleDelivered,cycleDeliveryVerified:snap.status.cycleDeliveryVerified,cycleRetentionReviewed:snap.status.cycleRetentionReviewed,cycleCloseoutRecorded:snap.status.cycleCloseoutRecorded,cycleDispositionExecuted:snap.status.cycleDispositionExecuted,renewedCycleStarted:snap.status.renewedCycleStarted,ledgerCount:snap.ledger?.length??0};}
