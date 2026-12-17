// 個人聖櫃階段 AK（2026-12-17）：觸發實跑與四度週期存證交付執行
// AK 計畫：任一觸發依 AJ executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至四度週期存證交付登記與驗證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是四度週期保存檢視執行／收尾紀錄層（包覆 AJ）：檢視計畫唯讀、
// 到期檢視只准人類且須四度週期交付驗證後（續存 90 天／維持／提議處置
// 只登記不刪除）、未到期拒檢視、四度週期收尾紀錄須檢視完成後產出，
// 不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
export class PersonalVaultStageAK{
 #aj;#now;#ledger=[];#seq=0;#fourthReview=null;#fourthCloseout=null;
 constructor({stageAJ,now=()=>new Date()}={}){if(!stageAJ)throw new Error("須注入 PersonalVaultStageAJ");this.#aj=stageAJ;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourthRetentionReviewed(){return this.#fourthReview!==null;}
 get fourthCloseoutRecorded(){return this.#fourthCloseout!==null;}
 fourthRetentionReviewPlan(opts={}){const p=this.#aj.fourthDeliveryPlan(opts);const r=this.#aj.fourthRetentionPlan();
  const due=r.reviewDue??p.fourthRetentionReviewDue??null;const today=this.#now().toISOString().slice(0,10);
  const dueReached=!!due&&today>=due;
  return{...p,stage:"AK",fourthRetentionReviewed:this.fourthRetentionReviewed,fourthRetentionDecision:this.#fourthReview?.decision??null,fourthCloseoutRecorded:this.fourthCloseoutRecorded,fourthRetentionStatus:r.status,fourthRetentionReviewDue:due,fourthNextReviewDue:this.#fourthReview?.nextReviewDue??null,fourthDueReached:dueReached,canReviewFourthRetention:!!p.fourthDeliveryVerified&&dueReached&&!this.fourthRetentionReviewed,canFourthCloseout:this.fourthRetentionReviewed&&!this.fourthCloseoutRecorded,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fourthCloseoutRecorded?"四度週期收尾紀錄已產出（收尾處置／五度週期）":this.fourthRetentionReviewed?"四度週期保存檢視已登記，收尾紀錄可產出":p.fourthDeliveryVerified?(dueReached?"人類執行四度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`四度週期保存檢視未到期（${due}），維持四度週期運轉`):p.next};}
 fourthDeliveryPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 fourthArchivePlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 fourthOpsPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 thirdArchivePlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 thirdOpsPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 renewedArchivePlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 renewedOpsPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.fourthRetentionReviewPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#aj.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#aj.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#aj.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#aj.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#aj.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#aj.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#aj.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#aj.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#aj.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#aj.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#aj.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#aj.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#aj.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#aj.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#aj.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#aj.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#aj.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#aj.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#aj.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#aj.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#aj.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#aj.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#aj.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#aj.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#aj.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#aj.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#aj.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#aj.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#aj.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#aj.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#aj.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#aj.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#aj.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#aj.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#aj.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#aj.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#aj.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#aj.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#aj.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#aj.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#aj.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#aj.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#aj.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#aj.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#aj.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#aj.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#aj.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#aj.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#aj.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#aj.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#aj.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#aj.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#aj.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#aj.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#aj.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#aj.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#aj.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#aj.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#aj.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#aj.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#aj.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 thirdRetentionPlan(){return this.#aj.thirdRetentionPlan();}
 fourthWeeklyOps(...a){const out=this.#aj.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#aj.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#aj.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#aj.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#aj.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#aj.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#aj.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 fourthRetentionPlan(){return this.#aj.fourthRetentionPlan();}
 reviewFourthRetention(actor,{decision}={}){if(!isHuman(actor))throw new Error("四度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("四度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#fourthReview)return{...clone(this.#fourthReview),idempotent:true};
  const plan=this.fourthRetentionReviewPlan();
  if(!plan.fourthDeliveryVerified)throw new Error("四度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.fourthDueReached)throw new Error(`四度週期保存檢視未到期（${plan.fourthRetentionReviewDue}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10):plan.fourthRetentionReviewDue;
  this.#fourthReview={status:"fourth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.fourthRetentionReviewDue,nextReviewDue:nextDue,disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#fourthReview.reviewHash=hashOf(this.#fourthReview);
  this.#log(actor,"review-fourth-retention",{result:"reviewed",decision,reviewHash:this.#fourthReview.reviewHash});
  return clone(this.#fourthReview);}
 fourthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("四度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#fourthCloseout)return{...clone(this.#fourthCloseout),idempotent:true};
  if(!this.#fourthReview)throw new Error("四度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#fourthCloseout={status:"fourth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#fourthReview.decision,reviewHash:this.#fourthReview.reviewHash,nextReviewDue:this.#fourthReview.nextReviewDue,deleted:false,secretsTouched:false};
  this.#fourthCloseout.recordHash=hashOf(this.#fourthCloseout);
  this.#log(actor,"fourth-closeout-record",{result:"recorded",recordHash:this.#fourthCloseout.recordHash});
  return clone(this.#fourthCloseout);}
 status(){const a=this.#aj.status();return{...a,stage:"AK",fourthRetentionReviewed:this.fourthRetentionReviewed,fourthRetentionDecision:this.#fourthReview?.decision??null,fourthCloseoutRecorded:this.fourthCloseoutRecorded,fourthNextReviewDue:this.#fourthReview?.nextReviewDue??null,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AK",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAKSnapshot(snap);return snap;}
}
export function validateStageAKSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AK")throw new Error("快照 stage 須為 AK");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourthCloseoutRecorded&&!snap.status.fourthRetentionReviewed)throw new Error("快照不一致：四度週期收尾紀錄但未保存檢視");
 if(snap.status.fourthRetentionReviewed&&!snap.status.fourthDeliveryVerified)throw new Error("快照不一致：已四度週期保存檢視但未交付驗證");
 if(snap.status.fourthDeliveryVerified&&!snap.status.fourthDelivered)throw new Error("快照不一致：已驗證四度週期交付但未交付");
 if(snap.status.fourthDelivered&&!snap.status.fourthPackageExported)throw new Error("快照不一致：已交付四度週期存證但未匯出");
 if(snap.status.fourthPackageExported&&!snap.status.fourthSealed)throw new Error("快照不一致：已匯出四度週期存證包但未封印");
 if(snap.status.fourthSealed&&!snap.status.fourthCertificateIssued)throw new Error("快照不一致：已封印四度週期存證但未產確認書");
 if(snap.status.fourthCertificateIssued&&!snap.status.fourthReviewed)throw new Error("快照不一致：已產四度週期確認書但未四度週期檢視");
 if(snap.status.fourthReviewed&&!snap.status.fourthCycleStarted)throw new Error("快照不一致：已四度週期檢視但四度週期未啟動");
 if(snap.status.fourthCycleStarted&&!snap.status.thirdDispositionExecuted)throw new Error("快照不一致：四度週期已啟動但三度週期處置未執行");
 if(snap.status.thirdDispositionExecuted&&!snap.status.thirdCloseoutRecorded)throw new Error("快照不一致：三度週期處置已執行但無三度週期收尾紀錄");
 if(snap.status.thirdCloseoutRecorded&&!snap.status.thirdRetentionReviewed)throw new Error("快照不一致：三度週期收尾紀錄但未保存檢視");
 if(snap.status.thirdRetentionReviewed&&!snap.status.thirdDeliveryVerified)throw new Error("快照不一致：已三度週期保存檢視但未交付驗證");
 if(snap.status.thirdDeliveryVerified&&!snap.status.thirdDelivered)throw new Error("快照不一致：已驗證三度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,thirdDelivered:snap.status.thirdDelivered,thirdDeliveryVerified:snap.status.thirdDeliveryVerified,thirdRetentionReviewed:snap.status.thirdRetentionReviewed,thirdCloseoutRecorded:snap.status.thirdCloseoutRecorded,thirdDispositionExecuted:snap.status.thirdDispositionExecuted,fourthCycleStarted:snap.status.fourthCycleStarted,fourthReviewed:snap.status.fourthReviewed,fourthCertificateIssued:snap.status.fourthCertificateIssued,fourthSealed:snap.status.fourthSealed,fourthPackageExported:snap.status.fourthPackageExported,fourthDelivered:snap.status.fourthDelivered,fourthDeliveryVerified:snap.status.fourthDeliveryVerified,ledgerCount:snap.ledger?.length??0,fourthRetentionReviewed:snap.status.fourthRetentionReviewed,fourthCloseoutRecorded:snap.status.fourthCloseoutRecorded};}
