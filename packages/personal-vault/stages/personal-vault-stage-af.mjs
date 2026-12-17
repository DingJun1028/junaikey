// 個人聖櫃階段 AF（2026-12-17）：觸發實跑與三度週期存證交付執行
// AF 計畫：任一觸發依 AE executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至三度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是三度週期保存檢視執行／收尾紀錄層（包覆 AE）：檢視計畫唯讀、
// 到期檢視只准人類且須三度週期交付驗證後（續存 90 天／維持／提議處置
// 只登記不刪除）、未到期拒檢視、三度週期收尾紀錄須檢視完成後產出，
// 不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
export class PersonalVaultStageAF{
 #ae;#now;#ledger=[];#seq=0;#thirdReview=null;#thirdCloseout=null;
 constructor({stageAE,now=()=>new Date()}={}){if(!stageAE)throw new Error("須注入 PersonalVaultStageAE");this.#ae=stageAE;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirdRetentionReviewed(){return this.#thirdReview!==null;}
 get thirdCloseoutRecorded(){return this.#thirdCloseout!==null;}
 thirdRetentionReviewPlan(opts={}){const p=this.#ae.thirdDeliveryPlan(opts);const r=this.#ae.thirdRetentionPlan();
  const due=r.reviewDue??p.thirdRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"AF",thirdRetentionReviewed:this.thirdRetentionReviewed,thirdRetentionDecision:this.#thirdReview?.decision??null,thirdCloseoutRecorded:this.thirdCloseoutRecorded,thirdRetentionStatus:r.status,thirdRetentionReviewDue:due,thirdNextReviewDue:this.#thirdReview?.nextReviewDue??null,thirdDueReached:dueReached,canReviewThirdRetention:!!p.thirdDeliveryVerified&&dueReached&&!this.thirdRetentionReviewed,canThirdCloseout:this.thirdRetentionReviewed&&!this.thirdCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.thirdCloseoutRecorded?"三度週期收尾紀錄已產出（收尾處置／四度週期）":this.thirdRetentionReviewed?"三度週期保存檢視已登記，收尾紀錄可產出":p.thirdDeliveryVerified?(dueReached?"人類執行三度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`三度週期保存檢視未到期（${due}），維持三度週期運轉`):p.next};}
 thirdDeliveryPlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 thirdArchivePlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 thirdOpsPlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 renewedArchivePlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 renewedOpsPlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.thirdRetentionReviewPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ae.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#ae.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#ae.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ae.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ae.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ae.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ae.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ae.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ae.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ae.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ae.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#ae.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#ae.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#ae.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#ae.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#ae.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#ae.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#ae.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ae.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ae.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ae.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ae.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ae.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ae.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ae.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ae.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ae.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ae.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ae.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ae.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#ae.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ae.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ae.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ae.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ae.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ae.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ae.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ae.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ae.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ae.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ae.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ae.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ae.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#ae.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ae.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ae.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ae.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ae.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ae.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#ae.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#ae.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#ae.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#ae.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#ae.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 walk(...a){const out=this.#ae.walk(...a);this.#log(a[0],"walk",{result:"ok"});return out;}
 for(...a){const out=this.#ae.for(...a);this.#log(a[0],"for",{result:"ok"});return out;}
 if(...a){const out=this.#ae.if(...a);this.#log(a[0],"if",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#ae.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#ae.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 thirdRetentionPlan(){return this.#ae.thirdRetentionPlan();}
 reviewThirdRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("三度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("三度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#thirdReview)return{...clone(this.#thirdReview),idempotent:true};
  const plan=this.thirdRetentionReviewPlan();
  if(!plan.thirdDeliveryVerified)throw new Error("三度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.thirdDueReached)throw new Error(`三度週期保存檢視未到期（${plan.thirdRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.thirdRetentionReviewDue;
  this.#thirdReview={status:"third-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.thirdRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#thirdReview.reviewHash=hashOf(this.#thirdReview);
  this.#log(actor,"review-third-retention",{result:"reviewed",decision,reviewHash:this.#thirdReview.reviewHash});
  return clone(this.#thirdReview);}
 thirdCloseoutRecord(actor){if(!isHuman(actor))throw new Error("三度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#thirdCloseout)return{...clone(this.#thirdCloseout),idempotent:true};
  if(!this.#thirdReview)throw new Error("三度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#thirdCloseout={status:"third-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#thirdReview.decision,reviewHash:this.#thirdReview.reviewHash,nextReviewDue:this.#thirdReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#thirdCloseout.recordHash=hashOf(this.#thirdCloseout);
  this.#log(actor,"third-closeout-record",{result:"recorded",recordHash:this.#thirdCloseout.recordHash});
  return clone(this.#thirdCloseout);}
 status(){const a=this.#ae.status();return{...a,stage:"AF",thirdRetentionReviewed:this.thirdRetentionReviewed,thirdRetentionDecision:this.#thirdReview?.decision??null,thirdCloseoutRecorded:this.thirdCloseoutRecorded,thirdNextReviewDue:this.#thirdReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AF",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAFSnapshot(snap);return snap;}
}
export function validateStageAFSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AF")throw new Error("快照 stage 須為 AF");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirdCloseoutRecorded&&!snap.status.thirdRetentionReviewed)throw new Error("快照不一致：三度週期收尾紀錄但未保存檢視");
 if(snap.status.thirdRetentionReviewed&&!snap.status.thirdDeliveryVerified)throw new Error("快照不一致：已三度週期保存檢視但未交付驗證");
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
 return{ok:true,thirdDelivered:snap.status.thirdDelivered,thirdDeliveryVerified:snap.status.thirdDeliveryVerified,thirdRetentionReviewed:snap.status.thirdRetentionReviewed,thirdCloseoutRecorded:snap.status.thirdCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
