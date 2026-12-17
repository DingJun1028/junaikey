// 個人聖櫃階段 AC（2026-12-17）：觸發實跑與再次週期收尾處置執行
// AC 計畫：任一觸發依 AB executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾、收尾處置
// 與次週期啟動、次週期運轉檢視確認書、次週期存證封印匯出交付驗證、
// 次週期到期保存檢視與收尾紀錄、次週期收尾處置與再次週期啟動、再次週期
// 運轉檢視與確認書、再次週期存證封印匯出交付驗證、再次週期到期保存檢視
// 與收尾紀錄、再次週期收尾處置與三度週期啟動；未觸發維持
// waiting-triggers，不開 PR。
// 本模組是三度週期運轉執行層（包覆 AB）：三度週期計畫唯讀、三度週期每週
// 運轉只准三度週期啟動後、異常草稿逐項處置不自動套用、三度週期檢視人類
// 逐項勾選且無待處置、檢視後才產三度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAC{
 #ab;#now;#ledger=[];#seq=0;#thirdRuns=0;#thirdReview=null;#thirdCertificate=null;
 constructor({stageAB,now=()=>new Date()}={}){if(!stageAB)throw new Error("須注入 PersonalVaultStageAB");this.#ab=stageAB;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirdReviewed(){return this.#thirdReview!==null;}
 get thirdCertificateIssued(){return this.#thirdCertificate!==null;}
 thirdOpsPlan(opts={}){const p=this.#ab.renewedCloseoutExecutionPlan(opts);
  return{...p,stage:"AC",thirdWeeklyRuns:this.#thirdRuns,thirdReviewed:this.thirdReviewed,thirdCertificateIssued:this.thirdCertificateIssued,canRunThirdOps:p.thirdCycleStarted,canThirdReview:p.thirdCycleStarted&&this.#thirdRuns>0&&p.pendingAnomalyDrafts===0&&!this.thirdReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#thirdCertificate?"三度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.thirdReviewed?"人類產出三度週期運轉確認書":p.thirdCycleStarted?(this.#thirdRuns===0?"三度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類三度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 renewedCloseoutExecutionPlan(opts={}){return this.thirdOpsPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.thirdOpsPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.thirdOpsPlan(opts);}
 renewedArchivePlan(opts={}){return this.thirdOpsPlan(opts);}
 renewedOpsPlan(opts={}){return this.thirdOpsPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.thirdOpsPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ab.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){return this.#ab.anomalyDrafts(...a);}
 healthFirstRun(...a){const out=this.#ab.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#ab.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#ab.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#ab.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#ab.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#ab.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#ab.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#ab.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#ab.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#ab.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#ab.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#ab.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#ab.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#ab.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#ab.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#ab.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#ab.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#ab.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#ab.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#ab.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#ab.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#ab.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#ab.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#ab.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#ab.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#ab.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#ab.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#ab.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#ab.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#ab.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#ab.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#ab.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#ab.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#ab.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#ab.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#ab.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#ab.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#ab.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#ab.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#ab.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#ab.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 renewedRetentionPlan(...a){const out=this.#ab.renewedRetentionPlan(...a);this.#log(a[0],"renewedRetentionPlan",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#ab.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#ab.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#ab.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#ab.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#ab.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(actor,opts={}){if(!this.#ab.renewedCloseoutExecutionPlan().thirdCycleStarted)throw new Error("三度週期未啟動，不可三度週期運轉（fail-closed）");
  const out=this.#ab.weeklyOpsExecute(actor,opts);this.#thirdRuns++;
  const receipt={status:"third-weekly-ops",thirdRun:this.#thirdRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"third-weekly-ops",{result:receipt.notify?"notify":"quiet",thirdRun:this.#thirdRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 thirdOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("三度週期運轉檢視只准人類（fail-closed）");
  if(this.#thirdReview)return{...clone(this.#thirdReview),idempotent:true};
  if(!this.#ab.renewedCloseoutExecutionPlan().thirdCycleStarted)throw new Error("三度週期未啟動，不可檢視（fail-closed）");
  if(this.#thirdRuns===0)throw new Error("三度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#thirdReview={status:"third-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],thirdWeeklyRuns:this.#thirdRuns,deleted:false,secretsTouched:false};
  this.#thirdReview.receiptHash=hashOf(this.#thirdReview);
  this.#log(actor,"third-ops-review",{result:"reviewed",receiptHash:this.#thirdReview.receiptHash});
  return clone(this.#thirdReview);}
 thirdCertificate(actor){if(!isHuman(actor))throw new Error("三度週期確認書只准人類產出（fail-closed）");
  if(this.#thirdCertificate)return{...clone(this.#thirdCertificate),idempotent:true};
  if(!this.#thirdReview)throw new Error("三度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#thirdCertificate={status:"third-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,thirdReviewHash:this.#thirdReview.receiptHash,thirdWeeklyRuns:this.#thirdRuns,deleted:false,secretsTouched:false};
  this.#thirdCertificate.certificateHash=hashOf(this.#thirdCertificate);
  this.#log(actor,"third-certificate",{result:"issued",certificateHash:this.#thirdCertificate.certificateHash});
  return clone(this.#thirdCertificate);}
 status(){const a=this.#ab.status();return{...a,stage:"AC",thirdWeeklyRuns:this.#thirdRuns,thirdReviewed:this.thirdReviewed,thirdCertificateIssued:this.thirdCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AC",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageACSnapshot(snap);return snap;}
}
export function validateStageACSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AC")throw new Error("快照 stage 須為 AC");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirdCertificateIssued&&!snap.status.thirdReviewed)throw new Error("快照不一致：已產三度週期確認書但未三度週期檢視");
 if(snap.status.thirdReviewed&&!snap.status.thirdCycleStarted)throw new Error("快照不一致：已三度週期檢視但三度週期未啟動");
 if(snap.status.thirdCycleStarted&&!snap.status.renewedDispositionExecuted)throw new Error("快照不一致：三度週期已啟動但再次週期處置未執行");
 if(snap.status.renewedDispositionExecuted&&!snap.status.renewedCloseoutRecorded)throw new Error("快照不一致：再次週期處置已執行但無再次週期收尾紀錄");
 if(snap.status.renewedCloseoutRecorded&&!snap.status.renewedRetentionReviewed)throw new Error("快照不一致：再次週期收尾紀錄但未保存檢視");
 if(snap.status.renewedRetentionReviewed&&!snap.status.renewedDeliveryVerified)throw new Error("快照不一致：已再次週期保存檢視但未交付驗證");
 if(snap.status.renewedDeliveryVerified&&!snap.status.renewedDelivered)throw new Error("快照不一致：已驗證再次週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,renewedDelivered:snap.status.renewedDelivered,renewedDeliveryVerified:snap.status.renewedDeliveryVerified,renewedRetentionReviewed:snap.status.renewedRetentionReviewed,renewedCloseoutRecorded:snap.status.renewedCloseoutRecorded,renewedDispositionExecuted:snap.status.renewedDispositionExecuted,thirdCycleStarted:snap.status.thirdCycleStarted,thirdReviewed:snap.status.thirdReviewed,thirdCertificateIssued:snap.status.thirdCertificateIssued,ledgerCount:snap.ledger?.length??0};}

