// 個人聖櫃階段 P（2026-12-17）：觸發實跑與常態運轉存證封存執行
// P 計畫：任一觸發依 O executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 之後每週 weeklyOpsExecute、異常草稿逐項處置、opsReview 後 sealArchive
// 封印並 exportEvidencePackage 存證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是存證交付／保存層（包覆 O）：交付計畫唯讀、交付登記只准人類且
// 須封印後（只登記目的地名稱與 packageHash，不自動外送、不收密鑰值）、
// 交付後雜湊驗證與保存檢視排程（90 天）、未封印拒交付不假造完成。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageP{
 #o;#now;#ledger=[];#seq=0;#delivery=null;#verified=null;
 constructor({stageO,now=()=>new Date()}={}){if(!stageO)throw new Error("須注入 PersonalVaultStageO");this.#o=stageO;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get delivered(){return this.#delivery!==null;}
 deliveryPlan(opts={}){const p=this.#o.archivePlan(opts);
  return{at:this.#now().toISOString(),stage:"P",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:p.sealed,delivered:this.delivered,verified:this.#verified!==null,canConfirmActivation:p.canConfirmActivation,canSeal:p.canSeal,canDeliver:p.sealed&&!this.delivered,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,autoSent:false,secretsTouched:false,
  next:this.#verified?"存證已交付並驗證，依保存排程定期檢視":this.delivered?"人類驗證交付雜湊":p.sealed?"人類登記存證交付目的地（不自動外送）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#o.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#o.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#o.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#o.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run});return out;}
 anomalyDrafts(){return this.#o.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#o.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#o.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){const out=this.#o.sealArchive(actor);this.#log(actor,"seal-archive",{result:out.idempotent?"idempotent":"sealed",sealHash:out.sealHash});return out;}
 exportEvidencePackage(actor){const out=this.#o.exportEvidencePackage(actor);this.#log(actor,"export-evidence",{result:"exported",packageHash:out.packageHash});return out;}
 deliverEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(this.#delivery)return{...clone(this.#delivery),idempotent:true};
  const pkg=this.#o.exportEvidencePackage(actor);
  const reviewDue=new Date(this.#now().getTime()+90*864e5).toISOString().slice(0,10);
  this.#delivery={status:"delivered-registered",deliveredAt:this.#now().toISOString(),deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archive.archiveHash,sealHash:pkg.seal.sealHash,autoSent:false,retentionReviewDue:reviewDue,secretsTouched:false};
  this.#delivery.deliveryHash=hashOf(this.#delivery);
  this.#log(actor,"deliver-evidence",{result:"registered",packageHash:pkg.packageHash,deliveryHash:this.#delivery.deliveryHash});
  return clone(this.#delivery);}
 verifyDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("交付驗證只准人類（fail-closed）");
  if(!this.#delivery)throw new Error("存證尚未交付登記，不可驗證（fail-closed）");
  if(packageHash!==this.#delivery.packageHash)throw new Error("交付雜湊不符，拒驗證（fail-closed）");
  if(this.#verified)return{...clone(this.#verified),idempotent:true};
  this.#verified={status:"delivery-verified",verifiedAt:this.#now().toISOString(),verifiedBy:actor.id,packageHash,deliveryHash:this.#delivery.deliveryHash,retentionReviewDue:this.#delivery.retentionReviewDue,secretsTouched:false};
  this.#verified.verificationHash=hashOf(this.#verified);
  this.#log(actor,"verify-delivery",{result:"verified",verificationHash:this.#verified.verificationHash});
  return clone(this.#verified);}
 retentionPlan(){if(!this.#delivery)return{status:"not-delivered",reviewDue:null,secretsTouched:false,next:"封印並交付登記後才有保存檢視排程"};
  return{status:this.#verified?"active":"pending-verification",reviewDue:this.#delivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const o=this.#o.status();return{stage:"P",phase:o.phase,confirmed:o.confirmed,reviewed:o.reviewed,sealed:o.sealed,delivered:this.delivered,verified:this.#verified!==null,pendingAnomalyDrafts:o.pendingAnomalyDrafts,anomalyDrafts:o.anomalyDrafts,weeklyReceipts:o.weeklyReceipts,gate:o.gate,syncStatus:o.syncStatus,ledgerCount:this.#ledger.length,secretsTouched:false};}
 snapshot(){const snap={stage:"P",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStagePSnapshot(snap);return snap;}
}
export function validateStagePSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="P")throw new Error("快照 stage 須為 P");
 if(typeof snap.status?.delivered!=="boolean"||typeof snap.status?.verified!=="boolean")throw new Error("快照 delivered/verified 須為布林");
 if(snap.status.delivered&&!snap.status.sealed)throw new Error("快照不一致：已交付但未封印");
 if(snap.status.verified&&!snap.status.delivered)throw new Error("快照不一致：已驗證但未交付");
 if(snap.status.sealed&&!snap.status.reviewed)throw new Error("快照不一致：已封印但未檢視");
 return{ok:true,delivered:snap.status.delivered,verified:snap.status.verified,ledgerCount:snap.ledger?.length??0};}
