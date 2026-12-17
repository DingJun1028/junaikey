// 個人聖櫃階段 BU（2026-12-17）：觸發實跑與十一度週期保存檢視執行
// BU 計畫：任一觸發依 BT executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十一度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十一度週期收尾處置執行／十二度週期層（包覆 BT）：處置計畫唯讀、
// 收尾處置只准人類且須十一度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、十二度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBTSnapshot } from "./personal-vault-stage-bt.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBU{
 #bt;#now;#ledger=[];#seq=0;#disposition=null;#disposalApproval=null;#twelfth=null;
 constructor({stageBT,now=()=>new Date()}={}){
  if(!stageBT)throw new Error("須注入 PersonalVaultStageBT");
  this.#bt=stageBT;this.#now=now;
  // 全鏈透傳 BT：原型方法/getter 與 BT 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BU 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBU.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBT)),...Object.getOwnPropertyNames(stageBT)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBT,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBT),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBT[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.eleventhCloseoutExecutionPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBT[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get eleventhDispositionExecuted(){return this.#disposition!==null;}
 get eleventhDisposalApproved(){return this.#disposalApproval!==null;}
 get twelfthCycleStarted(){return this.#twelfth!==null;}
 eleventhCloseoutExecutionPlan(opts={}){const p=this.#bt.eleventhRetentionReviewPlan(opts);
  return{...p,stage:"BU",eleventhDispositionExecuted:this.eleventhDispositionExecuted,eleventhDispositionStatus:this.#disposition?.status??null,eleventhDisposalApproved:this.eleventhDisposalApproved,twelfthCycleStarted:this.twelfthCycleStarted,canExecuteEleventhDisposition:!!p.eleventhCloseoutRecorded&&!this.eleventhDispositionExecuted,canApproveEleventhDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.eleventhDisposalApproved,canStartTwelfthCycle:this.eleventhDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.twelfthCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.twelfthCycleStarted?"十二度週期已啟動（每週健康＋90 天輪換）":this.eleventhDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"十一度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動十二度週期"):p.eleventhCloseoutRecorded?"人類執行十一度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bt.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 executeEleventhDisposition(actor){if(!isHuman(actor))throw new Error("十一度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#bt.eleventhCloseoutRecorded)throw new Error("十一度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const record=this.#bt.eleventhCloseoutRecord(actor);const d=record.retentionDecision;
  this.#disposition={status:d==="renew-90"?"eleventh-renewed-90-scheduled":d==="keep"?"eleventh-kept":"eleventh-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:record.recordHash,reviewHash:record.reviewHash,nextReviewDue:record.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-eleventh-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveEleventhDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("十一度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准十一度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("十一度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"eleventh-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-eleventh-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startTwelfthCycle(actor){if(!isHuman(actor))throw new Error("十二度週期啟動只准人類（fail-closed）");
  if(this.#twelfth)return{...clone(this.#twelfth),idempotent:true};
  if(!this.#disposition)throw new Error("十一度週期收尾處置未執行，不可啟動十二度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("十一度週期提議處置未結案，不可啟動十二度週期（fail-closed）");
  this.#twelfth={status:"twelfth-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#twelfth.cycleHash=hashOf(this.#twelfth);
  this.#log(actor,"start-twelfth-cycle",{result:"active",cycleHash:this.#twelfth.cycleHash});
  return clone(this.#twelfth);}
 status(){const a=this.#bt.status();return{...a,stage:"BU",eleventhDispositionExecuted:this.eleventhDispositionExecuted,eleventhDispositionStatus:this.#disposition?.status??null,eleventhDisposalApproved:this.eleventhDisposalApproved,twelfthCycleStarted:this.twelfthCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BU",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBUSnapshot(snap);return snap;}
}
export function validateStageBUSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BU")throw new Error("快照 stage 須為 BU");
 for(const f of["eleventhCycleStarted","eleventhReviewed","eleventhCertificateIssued","eleventhSealed","eleventhPackageExported","eleventhDelivered","eleventhDeliveryVerified","eleventhRetentionReviewed","eleventhCloseoutRecorded","eleventhDispositionExecuted","eleventhDisposalApproved","twelfthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.twelfthCycleStarted&&!snap.status.eleventhDispositionExecuted)throw new Error("快照不一致：十二度週期已啟動但十一度週期處置未執行");
 if(snap.status.eleventhDispositionExecuted&&!snap.status.eleventhCloseoutRecorded)throw new Error("快照不一致：十一度週期處置已執行但無十一度週期收尾紀錄");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBTSnapshot({...snap,stage:"BT",status:{...snap.status,stage:"BT"}});
 return{...base,eleventhDispositionExecuted:snap.status.eleventhDispositionExecuted,eleventhDisposalApproved:snap.status.eleventhDisposalApproved,twelfthCycleStarted:snap.status.twelfthCycleStarted,ledgerCount:snap.ledger?.length??0};}
