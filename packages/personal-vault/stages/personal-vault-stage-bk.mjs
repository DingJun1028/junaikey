// 個人聖櫃階段 BK（2026-12-17）：觸發實跑與九度週期保存檢視執行
// BK 計畫：任一觸發依 BJ executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至九度週期到期保存檢視與收尾紀錄；未觸發維持 waiting-triggers，不開 PR。
// 本模組是九度週期收尾處置執行／十度週期層（包覆 BJ）：處置計畫唯讀、
// 收尾處置只准人類且須九度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、十度週期啟動只准人類且提議處置
// 未結案拒啟動，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageBJSnapshot } from "./personal-vault-stage-bj.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBK{
 #bj;#now;#ledger=[];#seq=0;#disposition=null;#disposalApproval=null;#tenth=null;
 constructor({stageBJ,now=()=>new Date()}={}){
  if(!stageBJ)throw new Error("須注入 PersonalVaultStageBJ");
  this.#bj=stageBJ;this.#now=now;
  // 全鏈透傳 BJ：原型方法/getter 與 BJ 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BK 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBK.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBJ)),...Object.getOwnPropertyNames(stageBJ)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBJ,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBJ),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBJ[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.ninthCloseoutExecutionPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBJ[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get ninthDispositionExecuted(){return this.#disposition!==null;}
 get ninthDisposalApproved(){return this.#disposalApproval!==null;}
 get tenthCycleStarted(){return this.#tenth!==null;}
 ninthCloseoutExecutionPlan(opts={}){const p=this.#bj.ninthRetentionReviewPlan(opts);
  return{...p,stage:"BK",ninthDispositionExecuted:this.ninthDispositionExecuted,ninthDispositionStatus:this.#disposition?.status??null,ninthDisposalApproved:this.ninthDisposalApproved,tenthCycleStarted:this.tenthCycleStarted,canExecuteNinthDisposition:!!p.ninthCloseoutRecorded&&!this.ninthDispositionExecuted,canApproveNinthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.ninthDisposalApproved,canStartTenthCycle:this.ninthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.tenthCycleStarted,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.tenthCycleStarted?"十度週期已啟動（每週健康＋90 天輪換）":this.ninthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"九度週期提議處置草稿待逐項核准（核准≠刪除）":"人類啟動十度週期"):p.ninthCloseoutRecorded?"人類執行九度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bj.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 executeNinthDisposition(actor){if(!isHuman(actor))throw new Error("九度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#bj.ninthCloseoutRecorded)throw new Error("九度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const record=this.#bj.ninthCloseoutRecord(actor);const d=record.retentionDecision;
  this.#disposition={status:d==="renew-90"?"ninth-renewed-90-scheduled":d==="keep"?"ninth-kept":"ninth-disposal-proposal-draft",executedAt:this.#now().toISOString(),executedBy:actor.id,decision:d,recordHash:record.recordHash,reviewHash:record.reviewHash,nextReviewDue:record.nextReviewDue,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-ninth-disposition",{result:this.#disposition.status,decision:d,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveNinthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("九度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准九度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("九度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  this.#disposalApproval={status:"ninth-disposal-approved-not-deleted",approvedAt:this.#now().toISOString(),approvedBy:actor.id,dispositionHash:approvalHash,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-ninth-disposal-proposal",{result:"approved-not-deleted",approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startTenthCycle(actor){if(!isHuman(actor))throw new Error("十度週期啟動只准人類（fail-closed）");
  if(this.#tenth)return{...clone(this.#tenth),idempotent:true};
  if(!this.#disposition)throw new Error("九度週期收尾處置未執行，不可啟動十度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("九度週期提議處置未結案，不可啟動十度週期（fail-closed）");
  this.#tenth={status:"tenth-cycle-active",startedAt:this.#now().toISOString(),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,weeklyHealth:true,rotationDays:90,deleted:false,secretsTouched:false};
  this.#tenth.cycleHash=hashOf(this.#tenth);
  this.#log(actor,"start-tenth-cycle",{result:"active",cycleHash:this.#tenth.cycleHash});
  return clone(this.#tenth);}
 status(){const a=this.#bj.status();return{...a,stage:"BK",ninthDispositionExecuted:this.ninthDispositionExecuted,ninthDispositionStatus:this.#disposition?.status??null,ninthDisposalApproved:this.ninthDisposalApproved,tenthCycleStarted:this.tenthCycleStarted,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BK",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBKSnapshot(snap);return snap;}
}
export function validateStageBKSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BK")throw new Error("快照 stage 須為 BK");
 for(const f of["ninthCycleStarted","ninthReviewed","ninthCertificateIssued","ninthSealed","ninthPackageExported","ninthDelivered","ninthDeliveryVerified","ninthRetentionReviewed","ninthCloseoutRecorded","ninthDispositionExecuted","ninthDisposalApproved","tenthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.tenthCycleStarted&&!snap.status.ninthDispositionExecuted)throw new Error("快照不一致：十度週期已啟動但九度週期處置未執行");
 if(snap.status.ninthDispositionExecuted&&!snap.status.ninthCloseoutRecorded)throw new Error("快照不一致：九度週期處置已執行但無九度週期收尾紀錄");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBJSnapshot({...snap,stage:"BJ",status:{...snap.status,stage:"BJ"}});
 return{...base,ninthDispositionExecuted:snap.status.ninthDispositionExecuted,ninthDisposalApproved:snap.status.ninthDisposalApproved,tenthCycleStarted:snap.status.tenthCycleStarted,ledgerCount:snap.ledger?.length??0};}
