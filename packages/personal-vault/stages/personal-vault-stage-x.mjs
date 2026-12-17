// 個人聖櫃階段 X（2026-12-17）：觸發實跑與次週期收尾處置執行
// X 計畫：任一觸發依 W executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 每週運轉、異常逐項處置、封印交付驗證、到期保存檢視與收尾、收尾處置
// 與次週期啟動、次週期運轉檢視確認書、次週期存證封印匯出交付驗證、
// 次週期到期保存檢視與收尾紀錄、次週期收尾處置與再次週期啟動；未觸發
// 維持 waiting-triggers，不開 PR。
// 本模組是再次週期運轉執行層（包覆 W）：再次週期計畫唯讀、再次週期每週
// 運轉只准再次週期啟動後、異常草稿逐項處置不自動套用、再次週期檢視
// 人類逐項勾選且無待處置、檢視後才產再次週期運轉確認書，不假造完成、
// 不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageX{
 #w;#now;#ledger=[];#seq=0;#renewedRuns=0;#renewedReview=null;#renewedCertificate=null;
 constructor({stageW,now=()=>new Date()}={}){if(!stageW)throw new Error("須注入 PersonalVaultStageW");this.#w=stageW;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get renewedReviewed(){return this.#renewedReview!==null;}
 get renewedCertificateIssued(){return this.#renewedCertificate!==null;}
 renewedOpsPlan(opts={}){const p=this.#w.cycleCloseoutExecutionPlan(opts);
  return{...p,stage:"X",renewedWeeklyRuns:this.#renewedRuns,renewedReviewed:this.renewedReviewed,renewedCertificateIssued:this.renewedCertificateIssued,canRunRenewedOps:p.renewedCycleStarted,canRenewedReview:p.renewedCycleStarted&&this.#renewedRuns>0&&p.pendingAnomalyDrafts===0&&!this.renewedReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#renewedCertificate?"再次週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.renewedReviewed?"人類產出再次週期運轉確認書":p.renewedCycleStarted?(this.#renewedRuns===0?"再次週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類再次週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 cycleCloseoutExecutionPlan(opts={}){return this.renewedOpsPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#w.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 healthFirstRun(...a){const out=this.#w.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#w.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#w.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 anomalyDrafts(...a){return this.#w.anomalyDrafts(...a);}
 decideAnomalyDraft(...a){const out=this.#w.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#w.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#w.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#w.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#w.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#w.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 retentionPlan(...a){const out=this.#w.retentionPlan(...a);this.#log(a[0],"retentionPlan",{result:"ok"});return out;}
 retentionReviewPlan(...a){const out=this.#w.retentionReviewPlan(...a);this.#log(a[0],"retentionReviewPlan",{result:"ok"});return out;}
 closeoutExecutionPlan(...a){const out=this.#w.closeoutExecutionPlan(...a);this.#log(a[0],"closeoutExecutionPlan",{result:"ok"});return out;}
 cycleOpsPlan(...a){const out=this.#w.cycleOpsPlan(...a);this.#log(a[0],"cycleOpsPlan",{result:"ok"});return out;}
 cycleArchivePlan(...a){const out=this.#w.cycleArchivePlan(...a);this.#log(a[0],"cycleArchivePlan",{result:"ok"});return out;}
 cycleDeliveryPlan(...a){const out=this.#w.cycleDeliveryPlan(...a);this.#log(a[0],"cycleDeliveryPlan",{result:"ok"});return out;}
 cycleRetentionReviewPlan(...a){const out=this.#w.cycleRetentionReviewPlan(...a);this.#log(a[0],"cycleRetentionReviewPlan",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#w.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#w.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#w.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#w.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#w.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#w.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#w.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#w.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#w.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#w.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#w.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#w.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 cycleRetentionPlan(...a){const out=this.#w.cycleRetentionPlan(...a);this.#log(a[0],"cycleRetentionPlan",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#w.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#w.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#w.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#w.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#w.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(actor,opts={}){if(!this.#w.cycleCloseoutExecutionPlan().renewedCycleStarted)throw new Error("再次週期未啟動，不可再次週期運轉（fail-closed）");
  const out=this.#w.weeklyOpsExecute(actor,opts);this.#renewedRuns++;
  const receipt={status:"renewed-weekly-ops",renewedRun:this.#renewedRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"renewed-weekly-ops",{result:receipt.notify?"notify":"quiet",renewedRun:this.#renewedRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 renewedOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("再次週期運轉檢視只准人類（fail-closed）");
  if(this.#renewedReview)return{...clone(this.#renewedReview),idempotent:true};
  if(!this.#w.cycleCloseoutExecutionPlan().renewedCycleStarted)throw new Error("再次週期未啟動，不可檢視（fail-closed）");
  if(this.#renewedRuns===0)throw new Error("再次週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#renewedReview={status:"renewed-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],renewedWeeklyRuns:this.#renewedRuns,deleted:false,secretsTouched:false};
  this.#renewedReview.receiptHash=hashOf(this.#renewedReview);
  this.#log(actor,"renewed-ops-review",{result:"reviewed",receiptHash:this.#renewedReview.receiptHash});
  return clone(this.#renewedReview);}
 renewedCertificate(actor){if(!isHuman(actor))throw new Error("再次週期確認書只准人類產出（fail-closed）");
  if(this.#renewedCertificate)return{...clone(this.#renewedCertificate),idempotent:true};
  if(!this.#renewedReview)throw new Error("再次週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#renewedCertificate={status:"renewed-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,renewedReviewHash:this.#renewedReview.receiptHash,renewedWeeklyRuns:this.#renewedRuns,deleted:false,secretsTouched:false};
  this.#renewedCertificate.certificateHash=hashOf(this.#renewedCertificate);
  this.#log(actor,"renewed-certificate",{result:"issued",certificateHash:this.#renewedCertificate.certificateHash});
  return clone(this.#renewedCertificate);}
 status(){const w=this.#w.status();return{...w,stage:"X",renewedWeeklyRuns:this.#renewedRuns,renewedReviewed:this.renewedReviewed,renewedCertificateIssued:this.renewedCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"X",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageXSnapshot(snap);return snap;}
}
export function validateStageXSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="X")throw new Error("快照 stage 須為 X");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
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
 return{ok:true,verified:snap.status.verified,nextCycleStarted:snap.status.nextCycleStarted,cycleReviewed:snap.status.cycleReviewed,cycleSealed:snap.status.cycleSealed,cycleDelivered:snap.status.cycleDelivered,cycleDeliveryVerified:snap.status.cycleDeliveryVerified,cycleRetentionReviewed:snap.status.cycleRetentionReviewed,cycleCloseoutRecorded:snap.status.cycleCloseoutRecorded,cycleDispositionExecuted:snap.status.cycleDispositionExecuted,renewedCycleStarted:snap.status.renewedCycleStarted,renewedReviewed:snap.status.renewedReviewed,renewedCertificateIssued:snap.status.renewedCertificateIssued,ledgerCount:snap.ledger?.length??0};}
