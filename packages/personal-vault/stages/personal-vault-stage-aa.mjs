// 個人聖櫃階段 AA（2026-12-17）：觸發實跑與再次週期存證交付執行
// AA 計畫：任一觸發依 Z executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾紀錄、
// 收尾處置與次週期啟動、次週期運轉檢視與確認書、次週期存證封印匯出
// 交付驗證、次週期到期保存檢視與收尾紀錄、次週期收尾處置與再次週期
// 啟動、再次週期運轉檢視與確認書、再次週期存證封印匯出交付驗證；
// 未觸發維持 waiting-triggers，不開 PR。
// 本模組是再次週期保存檢視執行／收尾紀錄層（包覆 Z）：檢視計畫唯讀、
// 到期檢視只准人類且須再次週期交付驗證後（續存 90 天／維持／提議處置
// 只登記不刪除）、未到期拒檢視、再次週期收尾紀錄須檢視完成後產出，
// 不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
export class PersonalVaultStageAA{
 #z;#now;#ledger=[];#seq=0;#renewedReview=null;#renewedCloseout=null;
 constructor({stageZ,now=()=>new Date()}={}){if(!stageZ)throw new Error("須注入 PersonalVaultStageZ");this.#z=stageZ;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get renewedRetentionReviewed(){return this.#renewedReview!==null;}
 get renewedCloseoutRecorded(){return this.#renewedCloseout!==null;}
 renewedRetentionReviewPlan(opts={}){const p=this.#z.renewedDeliveryPlan(opts);const r=this.#z.renewedRetentionPlan();
  const due=r.reviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"AA",renewedRetentionReviewed:this.renewedRetentionReviewed,renewedRetentionDecision:this.#renewedReview?.decision??null,renewedCloseoutRecorded:this.renewedCloseoutRecorded,renewedRetentionStatus:r.status,renewedRetentionReviewDue:due,renewedNextReviewDue:this.#renewedReview?.nextReviewDue??null,renewedDueReached:dueReached,canReviewRenewedRetention:p.renewedDeliveryVerified&&dueReached&&!this.renewedRetentionReviewed,canRenewedCloseout:this.renewedRetentionReviewed&&!this.renewedCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.renewedCloseoutRecorded?"再次週期收尾紀錄已產出（收尾處置／三度週期）":this.renewedRetentionReviewed?"再次週期保存檢視已登記，收尾紀錄可產出":p.renewedDeliveryVerified?(dueReached?"人類執行再次週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`再次週期保存檢視未到期（${due}），維持再次週期運轉`):p.next};}
 renewedDeliveryPlan(opts={}){return this.renewedRetentionReviewPlan(opts);}
 renewedArchivePlan(opts={}){return this.renewedRetentionReviewPlan(opts);}
 renewedOpsPlan(opts={}){return this.renewedRetentionReviewPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.renewedRetentionReviewPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#z.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#z.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#z.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#z.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#z.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#z.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#z.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#z.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#z.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#z.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#z.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#z.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#z.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#z.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#z.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#z.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#z.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#z.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#z.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#z.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#z.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#z.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#z.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#z.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#z.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#z.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#z.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#z.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#z.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#z.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#z.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#z.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#z.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#z.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#z.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#z.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#z.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#z.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#z.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#z.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#z.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#z.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#z.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#z.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("再次週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("再次週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#renewedReview)return{...clone(this.#renewedReview),idempotent:true};
  const plan=this.renewedRetentionReviewPlan();
  if(!plan.renewedDeliveryVerified)throw new Error("再次週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.renewedDueReached)throw new Error(`再次週期保存檢視未到期（${plan.renewedRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.renewedRetentionReviewDue;
  this.#renewedReview={status:"renewed-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.renewedRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#renewedReview.reviewHash=hashOf(this.#renewedReview);
  this.#log(actor,"review-renewed-retention",{result:"reviewed",decision,reviewHash:this.#renewedReview.reviewHash});
  return clone(this.#renewedReview);}
 renewedCloseoutRecord(actor){if(!isHuman(actor))throw new Error("再次週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#renewedCloseout)return{...clone(this.#renewedCloseout),idempotent:true};
  if(!this.#renewedReview)throw new Error("再次週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#renewedCloseout={status:"renewed-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#renewedReview.decision,reviewHash:this.#renewedReview.reviewHash,nextReviewDue:this.#renewedReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#renewedCloseout.recordHash=hashOf(this.#renewedCloseout);
  this.#log(actor,"renewed-closeout-record",{result:"recorded",recordHash:this.#renewedCloseout.recordHash});
  return clone(this.#renewedCloseout);}
 status(){const z=this.#z.status();return{...z,stage:"AA",renewedRetentionReviewed:this.renewedRetentionReviewed,renewedRetentionDecision:this.#renewedReview?.decision??null,renewedCloseoutRecorded:this.renewedCloseoutRecorded,renewedNextReviewDue:this.#renewedReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AA",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAASnapshot(snap);return snap;}
}
export function validateStageAASnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AA")throw new Error("快照 stage 須為 AA");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.renewedCloseoutRecorded&&!snap.status.renewedRetentionReviewed)throw new Error("快照不一致：再次週期收尾紀錄但未保存檢視");
 if(snap.status.renewedRetentionReviewed&&!snap.status.renewedDeliveryVerified)throw new Error("快照不一致：已再次週期保存檢視但未交付驗證");
 if(snap.status.renewedDeliveryVerified&&!snap.status.renewedDelivered)throw new Error("快照不一致：已驗證再次週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,renewedDelivered:snap.status.renewedDelivered,renewedDeliveryVerified:snap.status.renewedDeliveryVerified,renewedRetentionReviewed:snap.status.renewedRetentionReviewed,renewedCloseoutRecorded:snap.status.renewedCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
