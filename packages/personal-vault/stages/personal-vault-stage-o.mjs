// 個人聖櫃階段 O（2026-12-17）：觸發實跑與常態運轉存證執行
// O 計畫：任一觸發依 N executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 之後每週 weeklyOpsExecute、異常草稿逐項處置、opsReview 後
// closeoutArchive 存證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是存證封存層（包覆 N）：存證計畫唯讀、封存封印只准人類且
// 須檢視完成後（封印綁 archiveHash、冪等）、封印後才可匯出存證包
// （metadata only＋雜湊驗證）、未封印拒匯出不假造完成。密鑰值永不經此層。
import { hashOf } from "./personal-vault-ai.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageO{
 #n;#now;#ledger=[];#seq=0;#seal=null;
 constructor({stageN,now=()=>new Date()}={}){if(!stageN)throw new Error("須注入 PersonalVaultStageN");this.#n=stageN;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get sealed(){return this.#seal!==null;}
 archivePlan(opts={}){const p=this.#n.opsPlan(opts);
  return{at:this.#now().toISOString(),stage:"O",phase:p.phase,confirmed:p.confirmed,reviewed:p.reviewed,sealed:this.sealed,canConfirmActivation:p.canConfirmActivation,canSeal:p.reviewed&&!this.sealed,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,pendingAnomalyDrafts:p.pendingAnomalyDrafts,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,secretsTouched:false,
  next:this.sealed?"存證已封印，可匯出存證包":p.reviewed?"人類封印存證後匯出存證包":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#n.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#n.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#n.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#n.weeklyOpsExecute(actor,opts);this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run,pendingDrafts:this.#n.status().pendingAnomalyDrafts});return out;}
 anomalyDrafts(){return this.#n.anomalyDrafts();}
 decideAnomalyDraft(actor,id,decision){const out=this.#n.decideAnomalyDraft(actor,id,decision);this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});return out;}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,opts={}){const out=this.#n.opsReview(actor,opts);this.#log(actor,"ops-review",{result:out.idempotent?"idempotent":"reviewed",receiptHash:out.receiptHash});return out;}
 sealArchive(actor){if(!isHuman(actor))throw new Error("存證封印只准人類（fail-closed）");
  if(this.#seal)return{...clone(this.#seal),idempotent:true};
  const archive=this.#n.closeoutArchive();
  this.#seal={status:"sealed",sealedAt:this.#now().toISOString(),sealedBy:actor.id,archiveHash:archive.archiveHash,certificateHash:archive.certificate.certificateHash,reviewReceiptHash:archive.review.receiptHash,secretsTouched:false};
  this.#seal.sealHash=hashOf(this.#seal);
  this.#log(actor,"seal-archive",{result:"sealed",archiveHash:archive.archiveHash,sealHash:this.#seal.sealHash});
  return clone(this.#seal);}
 exportEvidencePackage(actor){if(!isHuman(actor))throw new Error("存證包匯出只准人類（fail-closed）");
  if(!this.#seal)throw new Error("存證未封印，存證包不可提前匯出（fail-closed）");
  const archive=this.#n.closeoutArchive();
  if(archive.archiveHash!==this.#seal.archiveHash)throw new Error("存證雜湊與封印不符，拒匯出（fail-closed）");
  const pkg={stage:"O",exportedAt:this.#now().toISOString(),exportedBy:actor.id,seal:clone(this.#seal),archive,ledgerCount:this.#ledger.length,secretsTouched:false};
  pkg.packageHash=hashOf(pkg);
  this.#log(actor,"export-evidence",{result:"exported",packageHash:pkg.packageHash});
  return pkg;}
 status(){const n=this.#n.status();return{stage:"O",phase:n.phase,confirmed:n.confirmed,reviewed:n.reviewed,sealed:this.sealed,pendingAnomalyDrafts:n.pendingAnomalyDrafts,anomalyDrafts:n.anomalyDrafts,weeklyReceipts:n.weeklyReceipts,gate:n.gate,syncStatus:n.syncStatus,ledgerCount:this.#ledger.length,secretsTouched:false};}
 snapshot(){const snap={stage:"O",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageOSnapshot(snap);return snap;}
}
export function validateStageOSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="O")throw new Error("快照 stage 須為 O");
 if(typeof snap.status?.sealed!=="boolean")throw new Error("快照 sealed 須為布林");
 if(snap.status.sealed&&!snap.status.reviewed)throw new Error("快照不一致：已封印但未檢視");
 if(snap.status.reviewed&&!snap.status.confirmed)throw new Error("快照不一致：已檢視但未確認啟動");
 return{ok:true,sealed:snap.status.sealed,ledgerCount:snap.ledger?.length??0};}
