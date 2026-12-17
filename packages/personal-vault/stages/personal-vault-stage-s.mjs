// 個人聖櫃階段 S（2026-12-17）：觸發實跑與常態運轉收尾處置執行
// S 計畫：任一觸發依 R executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週 weeklyOpsExecute、異常逐項處置、opsReview、sealArchive、
// deliverEvidence／verifyDelivery，到期 reviewRetention 產 closeoutRecord，
// executeDisposition 收尾處置、startNextCycle 啟動次週期；未觸發維持
// waiting-triggers，不開 PR。
// 本模組是次週期運轉執行層（包覆 R）：次週期計畫唯讀、次週期每週運轉
// 只准次週期啟動後、異常草稿逐項處置不自動套用、次週期檢視人類逐項
// 勾選且無待處置、檢視後才產次週期運轉確認書，不假造完成、不收密鑰值。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageS{
 #r;#now;#ledger=[];#seq=0;#cycleRuns=0;#cycleReview=null;#certificate=null;
 constructor({stageR,now=()=>new Date()}={}){if(!stageR)throw new Error("須注入 PersonalVaultStageR");this.#r=stageR;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get cycleReviewed(){return this.#cycleReview!==null;}
 cycleOpsPlan(opts={}){const p=this.#r.closeoutExecutionPlan(opts);
  return{at:this.#now().toISOString(),stage:"S",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:p.delivered,verified:p.verified,retentionReviewed:p.retentionReviewed,retentionDecision:p.retentionDecision,closeoutRecorded:p.closeoutRecorded,dispositionExecuted:p.dispositionExecuted,dispositionStatus:p.dispositionStatus,disposalApproved:p.disposalApproved,nextCycleStarted:p.nextCycleStarted,cycleWeeklyRuns:this.#cycleRuns,cycleReviewed:this.cycleReviewed,certificateIssued:this.#certificate!==null,nextReviewDue:p.nextReviewDue,canRunCycleOps:p.nextCycleStarted,canCycleReview:p.nextCycleStarted&&this.#cycleRuns>0&&p.pendingAnomalyDrafts===0&&!this.cycleReviewed,canExecuteDisposition:p.canExecuteDisposition,canStartNextCycle:p.canStartNextCycle,canConfirmActivation:p.canConfirmActivation,canSeal:p.canSeal,canDeliver:p.canDeliver,canReviewRetention:p.canReviewRetention,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#certificate?"次週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.cycleReviewed?"人類產出次週期運轉確認書":p.nextCycleStarted?(this.#cycleRuns===0?"次週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類次週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#r.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#r.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#r.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#r.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run});return out;}
 anomalyDrafts(){return this.#r.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#r.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#r.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){const out=this.#r.sealArchive(actor);this.#log(actor,"seal-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportEvidencePackage(actor){const out=this.#r.exportEvidencePackage(actor);this.#log(actor,"export-evidence",{result:"exported",packageHash:out.packageHash});return out;}
 deliverEvidence(actor,opts={}){const out=this.#r.deliverEvidence(actor,opts);this.#log(actor,"deliver-evidence",{result:out.idempotent?"idempotent":"registered",deliveryHash:out.deliveryHash});return out;}
 verifyDelivery(actor,opts={}){const out=this.#r.verifyDelivery(actor,opts);this.#log(actor,"verify-delivery",{result:out.idempotent?"idempotent":"verified",verificationHash:out.verificationHash});return out;}
 retentionPlan(){return this.#r.retentionPlan();}
 retentionReviewPlan(opts={}){return this.#r.retentionReviewPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.#r.closeoutExecutionPlan(opts);}
 reviewRetention(actor,opts={}){const out=this.#r.reviewRetention(actor,opts);this.#log(actor,"review-retention",{result:out.idempotent?"idempotent":"reviewed",decision:out.decision,reviewHash:out.reviewHash});return out;}
 closeoutRecord(actor){const out=this.#r.closeoutRecord(actor);this.#log(actor,"closeout-record",{result:"recorded",recordHash:out.recordHash});return out;}
 executeDisposition(actor){const out=this.#r.executeDisposition(actor);this.#log(actor,"execute-disposition",{result:out.idempotent?"idempotent":out.status,decision:out.decision,dispositionHash:out.dispositionHash});return out;}
 approveDisposalProposal(actor,opts={}){const out=this.#r.approveDisposalProposal(actor,opts);this.#log(actor,"approve-disposal-proposal",{result:out.idempotent?"idempotent":"approved-not-deleted",approvalHash:out.approvalHash});return out;}
 startNextCycle(actor){const out=this.#r.startNextCycle(actor);this.#log(actor,"start-next-cycle",{result:out.idempotent?"idempotent":"active",cycleHash:out.cycleHash});return out;}
 cycleWeeklyOps(actor,opts={}){if(!this.#r.closeoutExecutionPlan().nextCycleStarted)throw new Error("次週期未啟動，不可次週期運轉（fail-closed）");
  const out=this.#r.weeklyOpsExecute(actor,opts);this.#cycleRuns++;
  const receipt={status:"cycle-weekly-ops",cycleRun:this.#cycleRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"cycle-weekly-ops",{result:receipt.notify?"notify":"quiet",cycleRun:this.#cycleRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 cycleOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("次週期運轉檢視只准人類（fail-closed）");
  if(this.#cycleReview)return{...clone(this.#cycleReview),idempotent:true};
  if(!this.#r.closeoutExecutionPlan().nextCycleStarted)throw new Error("次週期未啟動，不可檢視（fail-closed）");
  if(this.#cycleRuns===0)throw new Error("次週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#cycleReview={status:"cycle-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],cycleWeeklyRuns:this.#cycleRuns,deleted:false,secretsTouched:false};
  this.#cycleReview.receiptHash=hashOf(this.#cycleReview);
  this.#log(actor,"cycle-ops-review",{result:"reviewed",receiptHash:this.#cycleReview.receiptHash});
  return clone(this.#cycleReview);}
 cycleCertificate(actor){if(!isHuman(actor))throw new Error("次週期確認書只准人類產出（fail-closed）");
  if(this.#certificate)return{...clone(this.#certificate),idempotent:true};
  if(!this.#cycleReview)throw new Error("次週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#certificate={status:"cycle-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,cycleReviewHash:this.#cycleReview.receiptHash,cycleWeeklyRuns:this.#cycleRuns,deleted:false,secretsTouched:false};
  this.#certificate.certificateHash=hashOf(this.#certificate);
  this.#log(actor,"cycle-certificate",{result:"issued",certificateHash:this.#certificate.certificateHash});
  return clone(this.#certificate);}
 status(){const r=this.#r.status();return{stage:"S",phase:r.phase,confirmed:r.confirmed,reviewed:r.reviewed,sealed:r.sealed,delivered:r.delivered,verified:r.verified,retentionReviewed:r.retentionReviewed,retentionDecision:r.retentionDecision,closeoutRecorded:r.closeoutRecorded,dispositionExecuted:r.dispositionExecuted,disposalApproved:r.disposalApproved,nextCycleStarted:r.nextCycleStarted,cycleWeeklyRuns:this.#cycleRuns,cycleReviewed:this.cycleReviewed,certificateIssued:this.#certificate!==null,retentionReviewDue:r.retentionReviewDue,pendingAnomalyDrafts:r.pendingAnomalyDrafts,anomalyDrafts:r.anomalyDrafts,weeklyReceipts:r.weeklyReceipts,gate:r.gate,syncStatus:r.syncStatus,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"S",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageSSnapshot(snap);return snap;}
}
export function validateStageSSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="S")throw new Error("快照 stage 須為 S");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.certificateIssued&&!snap.status.cycleReviewed)throw new Error("快照不一致：已產確認書但未次週期檢視");
 if(snap.status.cycleReviewed&&!snap.status.nextCycleStarted)throw new Error("快照不一致：已次週期檢視但次週期未啟動");
 if(snap.status.nextCycleStarted&&!snap.status.dispositionExecuted)throw new Error("快照不一致：次週期已啟動但處置未執行");
 if(snap.status.dispositionExecuted&&!snap.status.closeoutRecorded)throw new Error("快照不一致：處置已執行但無收尾紀錄");
 if(snap.status.closeoutRecorded&&!snap.status.retentionReviewed)throw new Error("快照不一致：收尾紀錄但未保存檢視");
 if(snap.status.retentionReviewed&&!snap.status.verified)throw new Error("快照不一致：已保存檢視但未交付驗證");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,ledgerCount:snap.ledger?.length??0};}
