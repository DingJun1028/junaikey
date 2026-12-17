// 個人聖櫃階段 CE（2026-12-18）：觸發實跑與十三度週期保存檢視執行
// BZ 計畫：任一觸發依 CD executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十三度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十三度週期收尾處置執行／十四度週期層（包覆 CD）：處置計畫唯讀、
// 收尾處置只准人類且須十三度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、十四度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCDSnapshot } from "./personal-vault-stage-cd.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCE{
 #cd;#now;#ledger=[];#seq=0;#disposition=null;#disposalApproval=null;#fourteenth=null;
 constructor({stageCD,now=()=>new Date()}={}){
  if(!stageCD)throw new Error("須注入 PersonalVaultStageCD");
  this.#cd=stageCD;this.#now=now;
  // 全鏈透傳 CD：原型方法/getter 與 CD 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BZ 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCE.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCD)),...Object.getOwnPropertyNames(stageCD)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCD,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCD),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCD[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.thirteenthCloseoutExecutionPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCD[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirteenthDispositionExecuted(){return this.#disposition!==null;}
 get thirteenthDisposalApproved(){return this.#disposalApproval!==null;}
 get fourteenthCycleStarted(){return this.#fourteenth!==null;}
 thirteenthCloseoutExecutionPlan(opts={}){const p=this.#cd.thirteenthRetentionReviewPlan(opts);
  return{...p,stage:"CE",thirteenthDispositionExecuted:this.thirteenthDispositionExecuted,thirteenthDispositionStatus:this.#disposition?.status??null,thirteenthDisposalApproved:this.thirteenthDisposalApproved,fourteenthCycleStarted:this.fourteenthCycleStarted,canExecuteThirteenthDisposition:!!p.thirteenthCloseoutRecorded&&!this.thirteenthDispositionExecuted,canApproveThirteenthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.thirteenthDisposalApproved,canStartFourteenthCycle:this.thirteenthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.fourteenthCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fourteenthCycleStarted?"十四度週期已啟動（每週健康＋90 天輪換）":this.thirteenthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"十三度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動十四度週期"):p.thirteenthCloseoutRecorded?"人類執行十三度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#cd.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 executeThirteenthDisposition(actor){if(!isHuman(actor))throw new Error("十三度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#cd.thirteenthCloseoutRecorded)throw new Error("十三度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const record=this.#cd.thirteenthCloseoutRecord(actor);const d=record.retentionDecision;
  this.#disposition={status:d==="renew-90"?"thirteenth-renewed-90-scheduled":d==="keep"?"thirteenth-kept":"thirteenth-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:record.recordHash,reviewHash:record.reviewHash,nextReviewDue:record.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-thirteenth-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveThirteenthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("十三度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准十三度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("十三度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"thirteenth-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-thirteenth-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startFourteenthCycle(actor){if(!isHuman(actor))throw new Error("十四度週期啟動只准人類（fail-closed）");
  if(this.#fourteenth)return{...clone(this.#fourteenth),idempotent:true};
  if(!this.#disposition)throw new Error("十三度週期收尾處置未執行，不可啟動十四度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("十三度週期提議處置未結案，不可啟動十四度週期（fail-closed）");
  this.#fourteenth={status:"fourteenth-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#fourteenth.cycleHash=hashOf(this.#fourteenth);
  this.#log(actor,"start-fourteenth-cycle",{result:"active",cycleHash:this.#fourteenth.cycleHash});
  return clone(this.#fourteenth);}
 status(){const a=this.#cd.status();return{...a,stage:"CE",thirteenthDispositionExecuted:this.thirteenthDispositionExecuted,thirteenthDispositionStatus:this.#disposition?.status??null,thirteenthDisposalApproved:this.thirteenthDisposalApproved,fourteenthCycleStarted:this.fourteenthCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CE",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCESnapshot(snap);return snap;}
}
export function validateStageCESnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CE")throw new Error("快照 stage 須為 BZ");
 for(const f of["thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourteenthCycleStarted&&!snap.status.thirteenthDispositionExecuted)throw new Error("快照不一致：十四度週期已啟動但十三度週期處置未執行");
 if(snap.status.thirteenthDispositionExecuted&&!snap.status.thirteenthCloseoutRecorded)throw new Error("快照不一致：十三度週期處置已執行但無十三度週期收尾紀錄");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCDSnapshot({...snap,stage:"CD",status:{...snap.status,stage:"CD"}});
 return{...base,thirteenthDispositionExecuted:snap.status.thirteenthDispositionExecuted,thirteenthDisposalApproved:snap.status.thirteenthDisposalApproved,fourteenthCycleStarted:snap.status.fourteenthCycleStarted,ledgerCount:snap.ledger?.length??0};}
