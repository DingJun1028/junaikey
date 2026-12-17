// 個人聖櫃階段 AW（2026-12-17）：觸發實跑與六度週期收尾處置執行
// AW 計畫：任一觸發依 AV executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至六度週期收尾處置與七度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是七度週期運轉執行層（包覆 AV）：七度週期計畫唯讀、七度週期每週
// 運轉只准七度週期啟動後、異常草稿逐項處置不自動套用、七度週期檢視人類
// 逐項勾選且無待處置、檢視後才產七度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageAW{
 #av;#now;#ledger=[];#seq=0;#seventhRuns=0;#seventhReview=null;#seventhCertificate=null;
 constructor({stageAV,now=()=>new Date()}={}){if(!stageAV)throw new Error("須注入 PersonalVaultStageAV");this.#av=stageAV;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sixthDispositionExecuted(){return this.#av.sixthDispositionExecuted;}
 get sixthDisposalApproved(){return this.#av.sixthDisposalApproved;}
 get seventhCycleStarted(){return this.#av.seventhCycleStarted;}
 get seventhReviewed(){return this.#seventhReview!==null;}
 get seventhCertificateIssued(){return this.#seventhCertificate!==null;}
 seventhOpsPlan(opts={}){const p={...this.#av.sixthOpsPlan(opts),...this.#av.sixthArchivePlan(opts),...this.#av.sixthDeliveryPlan(opts),...this.#av.sixthRetentionReviewPlan(opts),...this.#av.sixthCloseoutExecutionPlan(opts)};
  return{...p,stage:"AW",seventhWeeklyRuns:this.#seventhRuns,seventhReviewed:this.seventhReviewed,seventhCertificateIssued:this.seventhCertificateIssued,canRunSeventhOps:!!p.seventhCycleStarted,canSeventhReview:!!p.seventhCycleStarted&&this.#seventhRuns>0&&p.pendingAnomalyDrafts===0&&!this.seventhReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#seventhCertificate?"七度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.seventhReviewed?"人類產出七度週期運轉確認書":p.seventhCycleStarted?(this.#seventhRuns===0?"七度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類七度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 sixthCloseoutExecutionPlan(opts={}){return this.seventhOpsPlan(opts);}
 sixthRetentionReviewPlan(opts={}){return this.seventhOpsPlan(opts);}
 sixthDeliveryPlan(opts={}){return this.seventhOpsPlan(opts);}
 sixthArchivePlan(opts={}){return this.seventhOpsPlan(opts);}
 sixthOpsPlan(opts={}){return this.seventhOpsPlan(opts);}
 fifthCloseoutExecutionPlan(opts={}){return this.seventhOpsPlan(opts);}
 fifthRetentionReviewPlan(opts={}){return this.seventhOpsPlan(opts);}
 fifthDeliveryPlan(opts={}){return this.seventhOpsPlan(opts);}
 fifthArchivePlan(opts={}){return this.seventhOpsPlan(opts);}
 fifthOpsPlan(opts={}){return this.seventhOpsPlan(opts);}
 fourthCloseoutExecutionPlan(opts={}){return this.seventhOpsPlan(opts);}
 fourthRetentionReviewPlan(opts={}){return this.seventhOpsPlan(opts);}
 fourthDeliveryPlan(opts={}){return this.seventhOpsPlan(opts);}
 fourthArchivePlan(opts={}){return this.seventhOpsPlan(opts);}
 fourthOpsPlan(opts={}){return this.seventhOpsPlan(opts);}
 thirdCloseoutExecutionPlan(opts={}){return this.seventhOpsPlan(opts);}
 thirdRetentionReviewPlan(opts={}){return this.seventhOpsPlan(opts);}
 thirdDeliveryPlan(opts={}){return this.seventhOpsPlan(opts);}
 thirdArchivePlan(opts={}){return this.seventhOpsPlan(opts);}
 thirdOpsPlan(opts={}){return this.seventhOpsPlan(opts);}
 renewedCloseoutExecutionPlan(opts={}){return this.seventhOpsPlan(opts);}
 renewedRetentionReviewPlan(opts={}){return this.seventhOpsPlan(opts);}
 renewedDeliveryPlan(opts={}){return this.seventhOpsPlan(opts);}
 renewedArchivePlan(opts={}){return this.seventhOpsPlan(opts);}
 renewedOpsPlan(opts={}){return this.seventhOpsPlan(opts);}
 cycleCloseoutExecutionPlan(opts={}){return this.seventhOpsPlan(opts);}
 retentionReviewPlan(opts={}){return this.seventhOpsPlan(opts);}
 closeoutExecutionPlan(opts={}){return this.seventhOpsPlan(opts);}
 cycleOpsPlan(opts={}){return this.seventhOpsPlan(opts);}
 cycleArchivePlan(opts={}){return this.seventhOpsPlan(opts);}
 cycleDeliveryPlan(opts={}){return this.seventhOpsPlan(opts);}
 cycleRetentionReviewPlan(opts={}){return this.seventhOpsPlan(opts);}
 retentionPlan(){return this.#av.retentionPlan();}
 cycleRetentionPlan(){return this.#av.cycleRetentionPlan();}
 renewedRetentionPlan(){return this.#av.renewedRetentionPlan();}
 thirdRetentionPlan(){return this.#av.thirdRetentionPlan();}
 fourthRetentionPlan(){return this.#av.fourthRetentionPlan();}
 fifthRetentionPlan(){return this.#av.fifthRetentionPlan();}
 sixthRetentionPlan(){return this.#av.sixthRetentionPlan();}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#av.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 anomalyDrafts(...a){const out=this.#av.anomalyDrafts(...a);this.#log(a[0],"anomalyDrafts",{result:"ok"});return out;}
 healthFirstRun(...a){const out=this.#av.healthFirstRun(...a);this.#log(a[0],"healthFirstRun",{result:"ok"});return out;}
 confirmActivation(...a){const out=this.#av.confirmActivation(...a);this.#log(a[0],"confirmActivation",{result:"ok"});return out;}
 weeklyOpsExecute(...a){const out=this.#av.weeklyOpsExecute(...a);this.#log(a[0],"weeklyOpsExecute",{result:"ok"});return out;}
 decideAnomalyDraft(...a){const out=this.#av.decideAnomalyDraft(...a);this.#log(a[0],"decideAnomalyDraft",{result:"ok"});return out;}
 opsReview(...a){const out=this.#av.opsReview(...a);this.#log(a[0],"opsReview",{result:"ok"});return out;}
 sealArchive(...a){const out=this.#av.sealArchive(...a);this.#log(a[0],"sealArchive",{result:"ok"});return out;}
 exportEvidencePackage(...a){const out=this.#av.exportEvidencePackage(...a);this.#log(a[0],"exportEvidencePackage",{result:"ok"});return out;}
 deliverEvidence(...a){const out=this.#av.deliverEvidence(...a);this.#log(a[0],"deliverEvidence",{result:"ok"});return out;}
 verifyDelivery(...a){const out=this.#av.verifyDelivery(...a);this.#log(a[0],"verifyDelivery",{result:"ok"});return out;}
 reviewRetention(...a){const out=this.#av.reviewRetention(...a);this.#log(a[0],"reviewRetention",{result:"ok"});return out;}
 closeoutRecord(...a){const out=this.#av.closeoutRecord(...a);this.#log(a[0],"closeoutRecord",{result:"ok"});return out;}
 executeDisposition(...a){const out=this.#av.executeDisposition(...a);this.#log(a[0],"executeDisposition",{result:"ok"});return out;}
 approveDisposalProposal(...a){const out=this.#av.approveDisposalProposal(...a);this.#log(a[0],"approveDisposalProposal",{result:"ok"});return out;}
 startNextCycle(...a){const out=this.#av.startNextCycle(...a);this.#log(a[0],"startNextCycle",{result:"ok"});return out;}
 cycleWeeklyOps(...a){const out=this.#av.cycleWeeklyOps(...a);this.#log(a[0],"cycleWeeklyOps",{result:"ok"});return out;}
 cycleOpsReview(...a){const out=this.#av.cycleOpsReview(...a);this.#log(a[0],"cycleOpsReview",{result:"ok"});return out;}
 cycleCertificate(...a){const out=this.#av.cycleCertificate(...a);this.#log(a[0],"cycleCertificate",{result:"ok"});return out;}
 sealCycleArchive(...a){const out=this.#av.sealCycleArchive(...a);this.#log(a[0],"sealCycleArchive",{result:"ok"});return out;}
 exportCycleEvidencePackage(...a){const out=this.#av.exportCycleEvidencePackage(...a);this.#log(a[0],"exportCycleEvidencePackage",{result:"ok"});return out;}
 deliverCycleEvidence(...a){const out=this.#av.deliverCycleEvidence(...a);this.#log(a[0],"deliverCycleEvidence",{result:"ok"});return out;}
 verifyCycleDelivery(...a){const out=this.#av.verifyCycleDelivery(...a);this.#log(a[0],"verifyCycleDelivery",{result:"ok"});return out;}
 reviewCycleRetention(...a){const out=this.#av.reviewCycleRetention(...a);this.#log(a[0],"reviewCycleRetention",{result:"ok"});return out;}
 cycleCloseoutRecord(...a){const out=this.#av.cycleCloseoutRecord(...a);this.#log(a[0],"cycleCloseoutRecord",{result:"ok"});return out;}
 executeCycleDisposition(...a){const out=this.#av.executeCycleDisposition(...a);this.#log(a[0],"executeCycleDisposition",{result:"ok"});return out;}
 approveCycleDisposalProposal(...a){const out=this.#av.approveCycleDisposalProposal(...a);this.#log(a[0],"approveCycleDisposalProposal",{result:"ok"});return out;}
 startRenewedCycle(...a){const out=this.#av.startRenewedCycle(...a);this.#log(a[0],"startRenewedCycle",{result:"ok"});return out;}
 renewedWeeklyOps(...a){const out=this.#av.renewedWeeklyOps(...a);this.#log(a[0],"renewedWeeklyOps",{result:"ok"});return out;}
 renewedOpsReview(...a){const out=this.#av.renewedOpsReview(...a);this.#log(a[0],"renewedOpsReview",{result:"ok"});return out;}
 renewedCertificate(...a){const out=this.#av.renewedCertificate(...a);this.#log(a[0],"renewedCertificate",{result:"ok"});return out;}
 sealRenewedArchive(...a){const out=this.#av.sealRenewedArchive(...a);this.#log(a[0],"sealRenewedArchive",{result:"ok"});return out;}
 exportRenewedEvidencePackage(...a){const out=this.#av.exportRenewedEvidencePackage(...a);this.#log(a[0],"exportRenewedEvidencePackage",{result:"ok"});return out;}
 deliverRenewedEvidence(...a){const out=this.#av.deliverRenewedEvidence(...a);this.#log(a[0],"deliverRenewedEvidence",{result:"ok"});return out;}
 verifyRenewedDelivery(...a){const out=this.#av.verifyRenewedDelivery(...a);this.#log(a[0],"verifyRenewedDelivery",{result:"ok"});return out;}
 reviewRenewedRetention(...a){const out=this.#av.reviewRenewedRetention(...a);this.#log(a[0],"reviewRenewedRetention",{result:"ok"});return out;}
 renewedCloseoutRecord(...a){const out=this.#av.renewedCloseoutRecord(...a);this.#log(a[0],"renewedCloseoutRecord",{result:"ok"});return out;}
 executeRenewedDisposition(...a){const out=this.#av.executeRenewedDisposition(...a);this.#log(a[0],"executeRenewedDisposition",{result:"ok"});return out;}
 approveRenewedDisposalProposal(...a){const out=this.#av.approveRenewedDisposalProposal(...a);this.#log(a[0],"approveRenewedDisposalProposal",{result:"ok"});return out;}
 startThirdCycle(...a){const out=this.#av.startThirdCycle(...a);this.#log(a[0],"startThirdCycle",{result:"ok"});return out;}
 thirdWeeklyOps(...a){const out=this.#av.thirdWeeklyOps(...a);this.#log(a[0],"thirdWeeklyOps",{result:"ok"});return out;}
 thirdOpsReview(...a){const out=this.#av.thirdOpsReview(...a);this.#log(a[0],"thirdOpsReview",{result:"ok"});return out;}
 thirdCertificate(...a){const out=this.#av.thirdCertificate(...a);this.#log(a[0],"thirdCertificate",{result:"ok"});return out;}
 sealThirdArchive(...a){const out=this.#av.sealThirdArchive(...a);this.#log(a[0],"sealThirdArchive",{result:"ok"});return out;}
 exportThirdEvidencePackage(...a){const out=this.#av.exportThirdEvidencePackage(...a);this.#log(a[0],"exportThirdEvidencePackage",{result:"ok"});return out;}
 deliverThirdEvidence(...a){const out=this.#av.deliverThirdEvidence(...a);this.#log(a[0],"deliverThirdEvidence",{result:"ok"});return out;}
 verifyThirdDelivery(...a){const out=this.#av.verifyThirdDelivery(...a);this.#log(a[0],"verifyThirdDelivery",{result:"ok"});return out;}
 reviewThirdRetention(...a){const out=this.#av.reviewThirdRetention(...a);this.#log(a[0],"reviewThirdRetention",{result:"ok"});return out;}
 thirdCloseoutRecord(...a){const out=this.#av.thirdCloseoutRecord(...a);this.#log(a[0],"thirdCloseoutRecord",{result:"ok"});return out;}
 executeThirdDisposition(...a){const out=this.#av.executeThirdDisposition(...a);this.#log(a[0],"executeThirdDisposition",{result:"ok"});return out;}
 approveThirdDisposalProposal(...a){const out=this.#av.approveThirdDisposalProposal(...a);this.#log(a[0],"approveThirdDisposalProposal",{result:"ok"});return out;}
 startFourthCycle(...a){const out=this.#av.startFourthCycle(...a);this.#log(a[0],"startFourthCycle",{result:"ok"});return out;}
 fourthWeeklyOps(...a){const out=this.#av.fourthWeeklyOps(...a);this.#log(a[0],"fourthWeeklyOps",{result:"ok"});return out;}
 fourthOpsReview(...a){const out=this.#av.fourthOpsReview(...a);this.#log(a[0],"fourthOpsReview",{result:"ok"});return out;}
 fourthCertificate(...a){const out=this.#av.fourthCertificate(...a);this.#log(a[0],"fourthCertificate",{result:"ok"});return out;}
 sealFourthArchive(...a){const out=this.#av.sealFourthArchive(...a);this.#log(a[0],"sealFourthArchive",{result:"ok"});return out;}
 exportFourthEvidencePackage(...a){const out=this.#av.exportFourthEvidencePackage(...a);this.#log(a[0],"exportFourthEvidencePackage",{result:"ok"});return out;}
 deliverFourthEvidence(...a){const out=this.#av.deliverFourthEvidence(...a);this.#log(a[0],"deliverFourthEvidence",{result:"ok"});return out;}
 verifyFourthDelivery(...a){const out=this.#av.verifyFourthDelivery(...a);this.#log(a[0],"verifyFourthDelivery",{result:"ok"});return out;}
 reviewFourthRetention(...a){const out=this.#av.reviewFourthRetention(...a);this.#log(a[0],"reviewFourthRetention",{result:"ok"});return out;}
 fourthCloseoutRecord(...a){const out=this.#av.fourthCloseoutRecord(...a);this.#log(a[0],"fourthCloseoutRecord",{result:"ok"});return out;}
 executeFourthDisposition(...a){const out=this.#av.executeFourthDisposition(...a);this.#log(a[0],"executeFourthDisposition",{result:"ok"});return out;}
 approveFourthDisposalProposal(...a){const out=this.#av.approveFourthDisposalProposal(...a);this.#log(a[0],"approveFourthDisposalProposal",{result:"ok"});return out;}
 startFifthCycle(...a){const out=this.#av.startFifthCycle(...a);this.#log(a[0],"startFifthCycle",{result:"ok"});return out;}
 fifthWeeklyOps(...a){const out=this.#av.fifthWeeklyOps(...a);this.#log(a[0],"fifthWeeklyOps",{result:"ok"});return out;}
 fifthOpsReview(...a){const out=this.#av.fifthOpsReview(...a);this.#log(a[0],"fifthOpsReview",{result:"ok"});return out;}
 fifthCertificate(...a){const out=this.#av.fifthCertificate(...a);this.#log(a[0],"fifthCertificate",{result:"ok"});return out;}
 sealFifthArchive(...a){const out=this.#av.sealFifthArchive(...a);this.#log(a[0],"sealFifthArchive",{result:"ok"});return out;}
 exportFifthEvidencePackage(...a){const out=this.#av.exportFifthEvidencePackage(...a);this.#log(a[0],"exportFifthEvidencePackage",{result:"ok"});return out;}
 deliverFifthEvidence(...a){const out=this.#av.deliverFifthEvidence(...a);this.#log(a[0],"deliverFifthEvidence",{result:"ok"});return out;}
 verifyFifthDelivery(...a){const out=this.#av.verifyFifthDelivery(...a);this.#log(a[0],"verifyFifthDelivery",{result:"ok"});return out;}
 reviewFifthRetention(...a){const out=this.#av.reviewFifthRetention(...a);this.#log(a[0],"reviewFifthRetention",{result:"ok"});return out;}
 fifthCloseoutRecord(...a){const out=this.#av.fifthCloseoutRecord(...a);this.#log(a[0],"fifthCloseoutRecord",{result:"ok"});return out;}
 executeFifthDisposition(...a){const out=this.#av.executeFifthDisposition(...a);this.#log(a[0],"executeFifthDisposition",{result:"ok"});return out;}
 approveFifthDisposalProposal(...a){const out=this.#av.approveFifthDisposalProposal(...a);this.#log(a[0],"approveFifthDisposalProposal",{result:"ok"});return out;}
 startSixthCycle(...a){const out=this.#av.startSixthCycle(...a);this.#log(a[0],"startSixthCycle",{result:"ok"});return out;}
 sixthWeeklyOps(...a){const out=this.#av.sixthWeeklyOps(...a);this.#log(a[0],"sixthWeeklyOps",{result:"ok"});return out;}
 sixthOpsReview(...a){const out=this.#av.sixthOpsReview(...a);this.#log(a[0],"sixthOpsReview",{result:"ok"});return out;}
 sixthCertificate(...a){const out=this.#av.sixthCertificate(...a);this.#log(a[0],"sixthCertificate",{result:"ok"});return out;}
 sealSixthArchive(...a){const out=this.#av.sealSixthArchive(...a);this.#log(a[0],"sealSixthArchive",{result:"ok"});return out;}
 exportSixthEvidencePackage(...a){const out=this.#av.exportSixthEvidencePackage(...a);this.#log(a[0],"exportSixthEvidencePackage",{result:"ok"});return out;}
 deliverSixthEvidence(...a){const out=this.#av.deliverSixthEvidence(...a);this.#log(a[0],"deliverSixthEvidence",{result:"ok"});return out;}
 verifySixthDelivery(...a){const out=this.#av.verifySixthDelivery(...a);this.#log(a[0],"verifySixthDelivery",{result:"ok"});return out;}
 sixthRetentionPlan(){return this.#av.sixthRetentionPlan();}
 reviewSixthRetention(...a){const out=this.#av.reviewSixthRetention(...a);this.#log(a[0],"reviewSixthRetention",{result:"ok"});return out;}
 sixthCloseoutRecord(...a){const out=this.#av.sixthCloseoutRecord(...a);this.#log(a[0],"sixthCloseoutRecord",{result:"ok"});return out;}
 executeSixthDisposition(...a){const out=this.#av.executeSixthDisposition(...a);this.#log(a[0],"executeSixthDisposition",{result:"ok"});return out;}
 approveSixthDisposalProposal(...a){const out=this.#av.approveSixthDisposalProposal(...a);this.#log(a[0],"approveSixthDisposalProposal",{result:"ok"});return out;}
 startSeventhCycle(...a){const out=this.#av.startSeventhCycle(...a);this.#log(a[0],"startSeventhCycle",{result:"ok"});return out;}
 seventhWeeklyOps(actor,opts={}){if(!this.#av.sixthCloseoutExecutionPlan().seventhCycleStarted)throw new Error("七度週期未啟動，不可七度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#seventhRuns++;
  const receipt={status:"seventh-weekly-ops",seventhRun:this.#seventhRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"seventh-weekly-ops",{result:receipt.notify?"notify":"quiet",seventhRun:this.#seventhRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 seventhOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("七度週期運轉檢視只准人類（fail-closed）");
  if(this.#seventhReview)return{...clone(this.#seventhReview),idempotent:true};
  if(!this.#av.sixthCloseoutExecutionPlan().seventhCycleStarted)throw new Error("七度週期未啟動，不可檢視（fail-closed）");
  if(this.#seventhRuns===0)throw new Error("七度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#seventhReview={status:"seventh-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],seventhWeeklyRuns:this.#seventhRuns,deleted:false,secretsTouched:false};
  this.#seventhReview.receiptHash=hashOf(this.#seventhReview);
  this.#log(actor,"seventh-ops-review",{result:"reviewed",receiptHash:this.#seventhReview.receiptHash});
  return clone(this.#seventhReview);}
 seventhCertificate(actor){if(!isHuman(actor))throw new Error("七度週期確認書只准人類產出（fail-closed）");
  if(this.#seventhCertificate)return{...clone(this.#seventhCertificate),idempotent:true};
  if(!this.#seventhReview)throw new Error("七度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#seventhCertificate={status:"seventh-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,seventhReviewHash:this.#seventhReview.receiptHash,seventhWeeklyRuns:this.#seventhRuns,deleted:false,secretsTouched:false};
  this.#seventhCertificate.certificateHash=hashOf(this.#seventhCertificate);
  this.#log(actor,"seventh-certificate",{result:"issued",certificateHash:this.#seventhCertificate.certificateHash});
  return clone(this.#seventhCertificate);}
 status(){const a=this.#av.status();return{...a,stage:"AW",seventhWeeklyRuns:this.#seventhRuns,seventhReviewed:this.seventhReviewed,seventhCertificateIssued:this.seventhCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const snap={stage:"AW",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageAWSnapshot(snap);return snap;}
}
export function validateStageAWSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="AW")throw new Error("快照 stage 須為 AW");
 for(const f of["verified","retentionReviewed","closeoutRecorded","dispositionExecuted","nextCycleStarted","cycleReviewed","certificateIssued","cycleSealed","cyclePackageExported","cycleDelivered","cycleDeliveryVerified","cycleRetentionReviewed","cycleCloseoutRecorded","cycleDispositionExecuted","cycleDisposalApproved","renewedCycleStarted","renewedReviewed","renewedCertificateIssued","renewedSealed","renewedPackageExported","renewedDelivered","renewedDeliveryVerified","renewedRetentionReviewed","renewedCloseoutRecorded","renewedDispositionExecuted","renewedDisposalApproved","thirdCycleStarted","thirdReviewed","thirdCertificateIssued","thirdSealed","thirdPackageExported","thirdDelivered","thirdDeliveryVerified","thirdRetentionReviewed","thirdCloseoutRecorded","thirdDispositionExecuted","thirdDisposalApproved","fourthCycleStarted","fourthReviewed","fourthCertificateIssued","fourthSealed","fourthPackageExported","fourthDelivered","fourthDeliveryVerified","fourthRetentionReviewed","fourthCloseoutRecorded","fourthDispositionExecuted","fourthDisposalApproved","fifthCycleStarted","fifthReviewed","fifthCertificateIssued","fifthSealed","fifthPackageExported","fifthDelivered","fifthDeliveryVerified","fifthRetentionReviewed","fifthCloseoutRecorded","fifthDispositionExecuted","fifthDisposalApproved","sixthCycleStarted","sixthReviewed","sixthCertificateIssued","sixthSealed","sixthPackageExported","sixthDelivered","sixthDeliveryVerified","sixthRetentionReviewed","sixthCloseoutRecorded","sixthDispositionExecuted","sixthDisposalApproved","seventhCycleStarted","seventhReviewed","seventhCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.seventhCertificateIssued&&!snap.status.seventhReviewed)throw new Error("快照不一致：已產七度週期確認書但未七度週期檢視");
 if(snap.status.seventhReviewed&&!snap.status.seventhCycleStarted)throw new Error("快照不一致：已七度週期檢視但七度週期未啟動");
 if(snap.status.seventhCycleStarted&&!snap.status.sixthDispositionExecuted)throw new Error("快照不一致：七度週期已啟動但六度週期處置未執行");
 if(snap.status.sixthDispositionExecuted&&!snap.status.sixthCloseoutRecorded)throw new Error("快照不一致：六度週期處置已執行但無六度週期收尾紀錄");
 if(snap.status.sixthCloseoutRecorded&&!snap.status.sixthRetentionReviewed)throw new Error("快照不一致：六度週期收尾紀錄但未保存檢視");
 if(snap.status.sixthRetentionReviewed&&!snap.status.sixthDeliveryVerified)throw new Error("快照不一致：已六度週期保存檢視但未交付驗證");
 if(snap.status.sixthDeliveryVerified&&!snap.status.sixthDelivered)throw new Error("快照不一致：已驗證六度週期交付但未交付");
 if(snap.status.sixthDelivered&&!snap.status.sixthPackageExported)throw new Error("快照不一致：已交付六度週期存證但未匯出");
 if(snap.status.sixthPackageExported&&!snap.status.sixthSealed)throw new Error("快照不一致：已匯出六度週期存證包但未封印");
 if(snap.status.sixthSealed&&!snap.status.sixthCertificateIssued)throw new Error("快照不一致：已封印六度週期存證但未產確認書");
 if(snap.status.sixthCertificateIssued&&!snap.status.sixthReviewed)throw new Error("快照不一致：已產六度週期確認書但未六度週期檢視");
 if(snap.status.sixthReviewed&&!snap.status.sixthCycleStarted)throw new Error("快照不一致：已六度週期檢視但六度週期未啟動");
 if(snap.status.sixthCycleStarted&&!snap.status.fifthDispositionExecuted)throw new Error("快照不一致：六度週期已啟動但五度週期處置未執行");
 if(snap.status.fifthDispositionExecuted&&!snap.status.fifthCloseoutRecorded)throw new Error("快照不一致：五度週期處置已執行但無五度週期收尾紀錄");
 if(snap.status.fifthCloseoutRecorded&&!snap.status.fifthRetentionReviewed)throw new Error("快照不一致：五度週期收尾紀錄但未保存檢視");
 if(snap.status.fifthRetentionReviewed&&!snap.status.fifthDeliveryVerified)throw new Error("快照不一致：已五度週期保存檢視但未交付驗證");
 if(snap.status.fifthDeliveryVerified&&!snap.status.fifthDelivered)throw new Error("快照不一致：已驗證五度週期交付但未交付");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 return{ok:true,fifthDelivered:snap.status.fifthDelivered,fifthDeliveryVerified:snap.status.fifthDeliveryVerified,fifthRetentionReviewed:snap.status.fifthRetentionReviewed,fifthCloseoutRecorded:snap.status.fifthCloseoutRecorded,fifthDispositionExecuted:snap.status.fifthDispositionExecuted,sixthCycleStarted:snap.status.sixthCycleStarted,sixthReviewed:snap.status.sixthReviewed,sixthCertificateIssued:snap.status.sixthCertificateIssued,sixthSealed:snap.status.sixthSealed,sixthPackageExported:snap.status.sixthPackageExported,sixthDelivered:snap.status.sixthDelivered,sixthDeliveryVerified:snap.status.sixthDeliveryVerified,sixthRetentionReviewed:snap.status.sixthRetentionReviewed,sixthCloseoutRecorded:snap.status.sixthCloseoutRecorded,sixthDispositionExecuted:snap.status.sixthDispositionExecuted,sixthDisposalApproved:snap.status.sixthDisposalApproved,seventhCycleStarted:snap.status.seventhCycleStarted,seventhReviewed:snap.status.seventhReviewed,seventhCertificateIssued:snap.status.seventhCertificateIssued,ledgerCount:snap.ledger?.length??0};}
