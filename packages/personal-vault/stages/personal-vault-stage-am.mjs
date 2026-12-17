// 個人聖櫃階段 AM（2026-12-17）：觸發實跑與四度週期收尾處置執行
// AM 計畫：任一觸發依 AL executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至四度週期收尾處置與五度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是五度週期運轉執行層（包覆 AL）：五度週期計畫唯讀、五度週期每週
// 運轉只准五度週期啟動後、異常草稿逐項處置不自動套用、五度週期檢視人類
// 逐項勾選且無待處置、檢視後才產五度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAM{
 #al;#now;#ledger=[];#seq=0;#fifthRuns=0;#fifthReview=null;#fifthCertificate=null;
 constructor({stageAL,now=()=>new Date()}={}){if(!stageAL)throw new Error("須注入 PersonalVaultStageAL");this.#al=stageAL;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fifthReviewed(){return this.#fifthReview!==null;}
 get fifthCertificateIssued(){return this.#fifthCertificate!==null;}
 fifthOpsPlan(opts={}){const p=this.#al.fourthCloseoutExecutionPlan(opts);
  return{...p,stage:"AM",fifthWeeklyRuns:this.#fifthRuns,fifthReviewed:this.fifthReviewed,fifthCertificateIssued:this.fifthCertificateIssued,canRunFifthOps:p.fifthCycleStarted,canFifthReview:p.fifthCycleStarted&&this.#fifthRuns>0&&p.pendingAnomalyDrafts===0&&!this.fifthReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#fifthCertificate?"五度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.fifthReviewed?"人類產出五度週期運轉確認書":p.fifthCycleStarted?(this.#fifthRuns===0?"五度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類五度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 fourthCloseoutExecutionPlan(opts={}){return this.fifthOpsPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.fifthOpsPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.fifthOpsPlan(opts);}
 fourthArchivePlan(opts={}){return this.fifthOpsPlan(opts);}
 fourthOpsPlan(opts={}){return this.fifthOpsPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.fifthOpsPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.fifthOpsPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.fifthOpsPlan(opts);}
 thirdArchivePlan(opts={}){return this.fifthOpsPlan(opts);}
 thirdOpsPlan(opts={}){return this.fifthOpsPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.fifthOpsPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.fifthOpsPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.fifthOpsPlan(opts);}
 renewedArchivePlan(opts={}){return this.fifthOpsPlan(opts);}
 renewedOpsPlan(opts={}){return this.fifthOpsPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.fifthOpsPlan(opts);}
 retentionPlan(){return this.#al.retentionPlan();}
 retentionReviewPlan(opts={}){return this.fifthOpsPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.fifthOpsPlan(opts);}
 cycleOpsPlan(opts={}){return this.fifthOpsPlan(opts);}
 cycleArchivePlan(opts={}){return this.fifthOpsPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.fifthOpsPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.fifthOpsPlan(opts);}
 cycleRetentionPlan(){return this.#al.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#al.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#al.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#al.fourthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#al.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#al.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#al.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#al.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#al.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#al.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#al.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#al.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#al.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#al.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#al.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#al.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#al.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#al.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#al.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#al.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#al.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#al.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#al.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#al.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#al.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#al.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#al.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#al.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#al.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#al.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#al.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#al.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#al.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#al.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#al.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#al.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#al.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#al.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#al.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#al.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#al.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#al.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#al.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#al.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#al.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#al.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#al.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#al.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#al.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#al.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#al.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#al.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#al.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#al.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#al.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#al.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#al.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#al.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#al.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#al.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#al.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#al.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#al.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#al.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#al.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#al.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#al.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#al.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(actor,opts={}){if(!this.#al.fourthCloseoutExecutionPlan().fifthCycleStarted)throw new Error("五度週期未啟動，不可五度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#fifthRuns++;
  const receipt={status:"fifth-weekly-ops",fifthRun:this.#fifthRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"fifth-weekly-ops",{result:receipt.notify?"notify":"quiet",fifthRun:this.#fifthRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 fifthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("五度週期運轉檢視只准人類（fail-closed）");
  if(this.#fifthReview)return{...clone(this.#fifthReview),idempotent:true};
  if(!this.#al.fourthCloseoutExecutionPlan().fifthCycleStarted)throw new Error("五度週期未啟動，不可檢視（fail-closed）");
  if(this.#fifthRuns===0)throw new Error("五度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#fifthReview={status:"fifth-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],fifthWeeklyRuns:this.#fifthRuns,deleted:false,secretsTouched:false};
  this.#fifthReview.receiptHash=hashOf(this.#fifthReview);
  this.#log(actor,"fifth-ops-review",{result:"reviewed",receiptHash:this.#fifthReview.receiptHash});
  return clone(this.#fifthReview);}
 fifthCertificate(actor){if(!isHuman(actor))throw new Error("五度週期確認書只准人類產出（fail-closed）");
  if(this.#fifthCertificate)return{...clone(this.#fifthCertificate),idempotent:true};
  if(!this.#fifthReview)throw new Error("五度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#fifthCertificate={status:"fifth-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,fifthReviewHash:this.#fifthReview.receiptHash,fifthWeeklyRuns:this.#fifthRuns,deleted:false,secretsTouched:false};
  this.#fifthCertificate.certificateHash=hashOf(this.#fifthCertificate);
  this.#log(actor,"fifth-certificate",{result:"issued",certificateHash:this.#fifthCertificate.certificateHash});
  return clone(this.#fifthCertificate);}
 status(){const a=this.#al.status();return{...a,stage:"AM",fifthWeeklyRuns:this.#fifthRuns,fifthReviewed:this.fifthReviewed,fifthCertificateIssued:this.fifthCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AM",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAMSnapshot(snap);return snap;}
}
export function validateStageAMSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AM")throw new Error("快照 stage 須為 AM");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fifthCertificateIssued&&!snap.status.fifthReviewed)throw new Error("快照不一致：已產五度週期確認書但未五度週期檢視");
 if(snap.status.fifthReviewed&&!snap.status.fifthCycleStarted)throw new Error("快照不一致：已五度週期檢視但五度週期未啟動");
 if(snap.status.fifthCycleStarted&&!snap.status.fourthDispositionExecuted)throw new Error("快照不一致：五度週期已啟動但四度週期處置未執行");
 if(snap.status.fourthDispositionExecuted&&!snap.status.fourthCloseoutRecorded)throw new Error("快照不一致：四度週期處置已執行但無四度週期收尾紀錄");
 if(snap.status.fourthCloseoutRecorded&&!snap.status.fourthRetentionReviewed)throw new Error("快照不一致：四度週期收尾紀錄但未保存檢視");
 if(snap.status.fourthRetentionReviewed&&!snap.status.fourthDeliveryVerified)throw new Error("快照不一致：已四度週期保存檢視但未交付驗證");
 if(snap.status.fourthDeliveryVerified&&!snap.status.fourthDelivered)throw new Error("快照不一致：已驗證四度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,fourthDelivered:snap.status.fourthDelivered,fourthDeliveryVerified:snap.status.fourthDeliveryVerified,fourthRetentionReviewed:snap.status.fourthRetentionReviewed,fourthCloseoutRecorded:snap.status.fourthCloseoutRecorded,fourthDispositionExecuted:snap.status.fourthDispositionExecuted,fifthCycleStarted:snap.status.fifthCycleStarted,fifthReviewed:snap.status.fifthReviewed,fifthCertificateIssued:snap.status.fifthCertificateIssued,ledgerCount:snap.ledger?.length??0};}
