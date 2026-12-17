// 個人聖櫃階段 BP（2026-12-17）：觸發實跑與十度週期保存檢視執行
// BP 計畫：任一觸發依 BO executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十度週期收尾處置執行／十一度週期層（包覆 BJ）：處置計畫唯讀、
// 收尾處置只准人類且須十度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、十一度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBOSnapshot } from "./personal-vault-stage-bo.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBP{
 #bo;#now;#ledger=[];#seq=0;#disposition=null;#disposalApproval=null;#eleventh=null;
 constructor({stageBO,now=()=>new Date()}={}){
  if(!stageBO)throw new Error("須注入 PersonalVaultStageBO");
  this.#bo=stageBO;this.#now=now;
  // 全鏈透傳 BJ：原型方法/getter 與 BJ 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BK 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBP.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBO)),...Object.getOwnPropertyNames(stageBO)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBO,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBO),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBO[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.tenthCloseoutExecutionPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBO[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get tenthDispositionExecuted(){return this.#disposition!==null;}
 get tenthDisposalApproved(){return this.#disposalApproval!==null;}
 get eleventhCycleStarted(){return this.#eleventh!==null;}
 tenthCloseoutExecutionPlan(opts={}){const p=this.#bo.tenthRetentionReviewPlan(opts);
  return{...p,stage:"BP",tenthDispositionExecuted:this.tenthDispositionExecuted,tenthDispositionStatus:this.#disposition?.status??null,tenthDisposalApproved:this.tenthDisposalApproved,eleventhCycleStarted:this.eleventhCycleStarted,canExecuteTenthDisposition:!!p.tenthCloseoutRecorded&&!this.tenthDispositionExecuted,canApproveTenthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.tenthDisposalApproved,canStartEleventhCycle:this.tenthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.eleventhCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.eleventhCycleStarted?"十一度週期已啟動（每週健康＋90 天輪換）":this.tenthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"十度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動十一度週期"):p.tenthCloseoutRecorded?"人類執行十度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bo.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 executeTenthDisposition(actor){if(!isHuman(actor))throw new Error("十度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#bo.tenthCloseoutRecorded)throw new Error("十度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const record=this.#bo.tenthCloseoutRecord(actor);const d=record.retentionDecision;
  this.#disposition={status:d==="renew-90"?"tenth-renewed-90-scheduled":d==="keep"?"tenth-kept":"tenth-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:record.recordHash,reviewHash:record.reviewHash,nextReviewDue:record.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-tenth-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveTenthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("十度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准十度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("十度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"tenth-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-tenth-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startEleventhCycle(actor){if(!isHuman(actor))throw new Error("十一度週期啟動只准人類（fail-closed）");
  if(this.#eleventh)return{...clone(this.#eleventh),idempotent:true};
  if(!this.#disposition)throw new Error("十度週期收尾處置未執行，不可啟動十一度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("十度週期提議處置未結案，不可啟動十一度週期（fail-closed）");
  this.#eleventh={status:"eleventh-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#eleventh.cycleHash=hashOf(this.#eleventh);
  this.#log(actor,"start-eleventh-cycle",{result:"active",cycleHash:this.#eleventh.cycleHash});
  return clone(this.#eleventh);}
 status(){const a=this.#bo.status();return{...a,stage:"BP",tenthDispositionExecuted:this.tenthDispositionExecuted,tenthDispositionStatus:this.#disposition?.status??null,tenthDisposalApproved:this.tenthDisposalApproved,eleventhCycleStarted:this.eleventhCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BP",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBPSnapshot(snap);return snap;}
}
export function validateStageBPSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BP")throw new Error("快照 stage 須為 BK");
 for(const f of["tenthCycleStarted","tenthReviewed","tenthCertificateIssued","tenthSealed","tenthPackageExported","tenthDelivered","tenthDeliveryVerified","tenthRetentionReviewed","tenthCloseoutRecorded","tenthDispositionExecuted","tenthDisposalApproved","eleventhCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.eleventhCycleStarted&&!snap.status.tenthDispositionExecuted)throw new Error("快照不一致：十一度週期已啟動但十度週期處置未執行");
 if(snap.status.tenthDispositionExecuted&&!snap.status.tenthCloseoutRecorded)throw new Error("快照不一致：十度週期處置已執行但無十度週期收尾紀錄");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBOSnapshot({...snap,stage:"BO",status:{...snap.status,stage:"BO"}});
 return{...base,tenthDispositionExecuted:snap.status.tenthDispositionExecuted,tenthDisposalApproved:snap.status.tenthDisposalApproved,eleventhCycleStarted:snap.status.eleventhCycleStarted,ledgerCount:snap.ledger?.length??0};}
