// 個人聖櫃階段 N（2026-12-17）：觸發實跑與常態運轉確認執行
// N 計畫：任一觸發依 M executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 之後每週 weeklyOpsConfirm、90 天輪換提醒、異常提案逐項核准，
// closeoutCertificate 存證；未觸發維持 waiting-triggers，不開 PR。
// 本模組是運轉執行層（包覆 M）：運轉計畫唯讀、異常草稿逐項處置登記
// （核准只登記處置、不自動套用聖櫃，實際提案仍走 A3 逐項核准）、
// 運轉檢視（人類逐項勾選三項、收據 hash）、收尾存證封包（確認＋檢視
// 後才產，未達拒產不假造完成）。密鑰值永不經此層。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageN{
 #m;#now;#ledger=[];#seq=0;#drafts=new Map();#review=null;
 constructor({stageM,now=()=>new Date()}={}){if(!stageM)throw new Error("須注入 PersonalVaultStageM");this.#m=stageM;this.#now=now;}
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get reviewed(){return this.#review!==null;}
 opsPlan(opts={}){const p=this.#m.confirmationPlan(opts);const pending=[...this.#drafts.values()].filter(d=>d.status==="pending").length;
  return{at:this.#now().toISOString(),stage:"N",phase:p.phase,confirmed:p.confirmed,reviewed:this.reviewed,canConfirmActivation:p.canConfirmActivation,doneCount:p.doneCount,blockerCount:p.blockerCount,items:p.items,gate:p.gate,requiredAcknowledgements:p.requiredAcknowledgements,pendingAnomalyDrafts:pending,nextWeeklyRun:p.nextWeeklyRun,triggered:false,proposalCreated:false,secretsTouched:false,
  next:p.confirmed?(pending?"異常草稿逐項處置登記，實際提案走 A3 逐項核准":"每週運轉＋運轉檢視勾選三項後收尾存證"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#m.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 healthFirstRun(actor,opts={}){const out=this.#m.healthFirstRun(actor,opts);this.#log(actor,"health-first-run",{result:out.crossCheck?.consistent===false?"diff":"ok",phase:out.phase});return out;}
 confirmActivation(actor,opts={}){const out=this.#m.confirmActivation(actor,opts);this.#log(actor,"confirm-activation",{result:out.idempotent?"idempotent":"confirmed",receiptHash:out.receiptHash});return out;}
 weeklyOpsExecute(actor,opts={}){const out=this.#m.weeklyOpsConfirm(actor,opts);
  for(const d of out.anomalyDrafts){const id=hashOf({run:out.run,draft:d}).slice(0,16);if(!this.#drafts.has(id))this.#drafts.set(id,{id,run:out.run,status:"pending",draft:clone(d)});}
  this.#log(actor,"weekly-ops",{result:out.notify?"notify":"quiet",run:out.run,receiptHash:out.receipt.receiptHash,pendingDrafts:[...this.#drafts.values()].filter(d=>d.status==="pending").length});
  return{...out,anomalyDraftIds:[...this.#drafts.values()].filter(d=>d.run===out.run).map(d=>d.id)};}
 anomalyDrafts(){return clone([...this.#drafts.values()]);}
 decideAnomalyDraft(actor,id,decision){if(!isHuman(actor))throw new Error("異常草稿處置只准人類（fail-closed）");
  if(!["approved-for-proposal","rejected"].includes(decision))throw new Error("處置須 approved-for-proposal 或 rejected（fail-closed）");
  const d=this.#drafts.get(id);if(!d)throw new Error("異常草稿不存在（fail-closed）");
  if(d.status!=="pending")return{...clone(d),idempotent:true};
  d.status=decision;d.decidedBy=actor.id;d.decidedAt=this.#now().toISOString();d.applied=false;
  this.#log(actor,"anomaly-draft-decision",{draftId:id,decision,applied:false});
  return clone(d);}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 opsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("運轉檢視只准人類（fail-closed）");
  if(!this.#m.confirmed)throw new Error("常態未確認啟動，運轉檢視不可提前（fail-closed）");
  if(this.#review)return{...clone(this.#review),idempotent:true};
  const required=L_OPS.map(o=>o.id);const missing=required.filter(id=>!acknowledgedOps.includes(id));
  if(missing.length){this.#log(actor,"ops-review",{result:"denied",missingCount:missing.length});throw new Error(`運轉檢視未逐項勾選（缺 ${missing.join("/")}），拒存證（fail-closed）`);}
  const pending=[...this.#drafts.values()].filter(d=>d.status==="pending").length;
  if(pending)throw new Error(`仍有 ${pending} 筆異常草稿未逐項處置，拒檢視存證（fail-closed）`);
  this.#review={status:"reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:required,anomalyDrafts:this.#drafts.size,secretsTouched:false};
  this.#review.receiptHash=hashOf(this.#review);
  this.#log(actor,"ops-review",{result:"reviewed",receiptHash:this.#review.receiptHash});
  return clone(this.#review);}
 closeoutArchive(){if(!this.reviewed)throw new Error("運轉檢視未完成，收尾存證封包不可提前產出（fail-closed）");
  const cert=this.#m.closeoutCertificate();
  const archive={stage:"N",issuedAt:this.#now().toISOString(),certificate:cert,review:clone(this.#review),anomalyDrafts:this.anomalyDrafts(),ledgerCount:this.#ledger.length,secretsTouched:false};
  archive.archiveHash=hashOf(archive);return archive;}
 status(){const m=this.#m.status();return{stage:"N",phase:m.phase,confirmed:m.confirmed,reviewed:this.reviewed,pendingAnomalyDrafts:[...this.#drafts.values()].filter(d=>d.status==="pending").length,anomalyDrafts:this.#drafts.size,weeklyReceipts:m.weeklyReceipts,gate:m.gate,syncStatus:m.syncStatus,ledgerCount:this.#ledger.length,secretsTouched:false};}
 snapshot(){const snap={stage:"N",exportedAt:this.#now().toISOString(),status:this.status(),ledger:this.ledger(),statusHash:hashOf(this.status()),secretsTouched:false};validateStageNSnapshot(snap);return snap;}
}
export function validateStageNSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="N")throw new Error("快照 stage 須為 N");
 if(typeof snap.status?.reviewed!=="boolean")throw new Error("快照 reviewed 須為布林");
 if(snap.status.reviewed&&!snap.status.confirmed)throw new Error("快照不一致：已檢視但未確認啟動");
 return{ok:true,reviewed:snap.status.reviewed,ledgerCount:snap.ledger?.length??0};}
