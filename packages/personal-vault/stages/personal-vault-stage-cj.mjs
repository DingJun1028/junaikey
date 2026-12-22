// 個人聖櫃階段 CJ（2026-12-22）：十四度週期收尾處置執行與十五度週期啟動
// 里程碑原定義：全鏈至十四度週期收尾處置執行與十五度週期啟動（比照 CE
// 模式）。前提差異：CI #112／CI-2 #115 已合併，真實十四度交付／檢視未
// 發生，本模組落實收尾處置執行層，夾具模擬明標、真實處置未發生不宣稱。
// 本模組是十四度週期收尾處置執行／十五度週期層（包覆 CI）：處置計畫唯讀、
// 收尾處置只准人類且須十四度週期收尾紀錄後（續存排程／維持／提議處置只產
// 草稿不刪除）、處置提案逐項核准≠刪除、十五度週期啟動只准人類且提議處置
// 未結案拒啟動；simulation 一致性承接 CI（夾具不得冒充真實）、日期以
// Asia/Taipei 日曆日錨定、metadata-only，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCISnapshot, taipeiDate } from "./personal-vault-stage-ci.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCJ{
 #ci;#now;#ledger=[];#seq=0;#disposition=null;#disposalApproval=null;#fifteenth=null;
 constructor({stageCI,now=()=>new Date()}={}){
  if(!stageCI)throw new Error("須注入 PersonalVaultStageCI");
  this.#ci=stageCI;this.#now=now;
  // 全鏈透傳 CI：原型方法/getter 與 CI 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CJ 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  // 批次方法沿用 CI 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCJ.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCI)),...Object.getOwnPropertyNames(stageCI)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCI,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCI),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCI[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fourteenthCloseoutExecutionPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCI[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourteenthDispositionExecuted(){return this.#disposition!==null;}
 get fourteenthDisposalApproved(){return this.#disposalApproval!==null;}
 get fifteenthCycleStarted(){return this.#fifteenth!==null;}
 fourteenthCloseoutExecutionPlan(opts={}){const p=this.#ci.fourteenthRetentionReviewPlan(opts);
  // todayTaipei 保留 CI 計畫同一次觀測值，不重算：跨台北午夜時與
  // fourteenthDueReached 到期判定同源，不回傳互相矛盾的欄位。
  return{...p,stage:"CJ",timezone:"Asia/Taipei",todayTaipei:p.todayTaipei,fourteenthDispositionExecuted:this.fourteenthDispositionExecuted,fourteenthDispositionStatus:this.#disposition?.status??null,fourteenthDisposalApproved:this.fourteenthDisposalApproved,fifteenthCycleStarted:this.fifteenthCycleStarted,canExecuteFourteenthDisposition:!!p.fourteenthCloseoutRecorded&&!this.fourteenthDispositionExecuted,canApproveFourteenthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.fourteenthDisposalApproved,canStartFifteenthCycle:this.fourteenthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.fifteenthCycleStarted,simulation:p.simulation??null,realFourteenthReviewOccurred:!!p.realFourteenthReviewOccurred,realFourteenthDispositionOccurred:!!this.#disposition&&this.#disposition.simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fifteenthCycleStarted?"十五度週期已啟動（每週健康＋90 天輪換）":this.fourteenthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"十四度週期提議處置草稿待逐項核准（核准≠刪除，未結案不可啟動十五度）":"人類啟動十五度週期"):p.fourteenthCloseoutRecorded?"人類執行十四度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ci.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 executeFourteenthDisposition(actor){if(!isHuman(actor))throw new Error("十四度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  if(!this.#ci.fourteenthCloseoutRecorded)throw new Error("十四度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const record=this.#ci.fourteenthCloseoutRecord(actor);const d=record.retentionDecision;
  // simulation 承接收尾紀錄：夾具檢視的處置仍為夾具，不得升級冒充真實處置。
  // 時間只擷取一次：executedAt 與 executedDateTaipei 同源，跨台北午夜不晚一天。
  const at=this.#now();
  this.#disposition={status:d==="renew-90"?"fourteenth-renewed-90-scheduled":d==="keep"?"fourteenth-kept":"fourteenth-disposal-proposal-draft",executedAt:at.toISOString(),executedDateTaipei:taipeiDate(at),executedBy:actor.id,decision:d,recordHash:record.recordHash,reviewHash:record.reviewHash,nextReviewDue:record.nextReviewDue,timezone:"Asia/Taipei",simulation:record.simulation,evidenceMode:record.evidenceMode,realDispositionOccurred:record.simulation===false,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,deleted:false,autoDelete:false,secretsTouched:false};
  this.#disposition.dispositionHash=hashOf(this.#disposition);
  this.#log(actor,"execute-fourteenth-disposition",{result:this.#disposition.status,decision:d,simulation:this.#disposition.simulation,dispositionHash:this.#disposition.dispositionHash});
  return clone(this.#disposition);}
 approveFourteenthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("十四度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval)return{...clone(this.#disposalApproval),idempotent:true};
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准十四度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("十四度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  const at=this.#now(); // 只擷取一次，approvedAt 與 approvedDateTaipei 同源
  this.#disposalApproval={status:"fourteenth-disposal-approved-not-deleted",approvedAt:at.toISOString(),approvedDateTaipei:taipeiDate(at),approvedBy:actor.id,dispositionHash:approvalHash,timezone:"Asia/Taipei",simulation:this.#disposition.simulation,evidenceMode:this.#disposition.evidenceMode,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  this.#disposalApproval.approvalHash=hashOf(this.#disposalApproval);
  this.#log(actor,"approve-fourteenth-disposal-proposal",{result:"approved-not-deleted",simulation:this.#disposalApproval.simulation,approvalHash:this.#disposalApproval.approvalHash});
  return clone(this.#disposalApproval);}
 startFifteenthCycle(actor){if(!isHuman(actor))throw new Error("十五度週期啟動只准人類（fail-closed）");
  if(this.#fifteenth)return{...clone(this.#fifteenth),idempotent:true};
  if(!this.#disposition)throw new Error("十四度週期收尾處置未執行，不可啟動十五度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("十四度週期提議處置未結案，不可啟動十五度週期（fail-closed）");
  const at=this.#now(); // 只擷取一次，startedAt 與 startedDateTaipei 同源
  this.#fifteenth={status:"fifteenth-cycle-active",startedAt:at.toISOString(),startedDateTaipei:taipeiDate(at),startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:this.#disposition.nextReviewDue,timezone:"Asia/Taipei",weeklyHealth:true,rotationDays:90,simulation:this.#disposition.simulation,evidenceMode:this.#disposition.evidenceMode,realCycleStartOccurred:this.#disposition.simulation===false,deleted:false,secretsTouched:false};
  this.#fifteenth.cycleHash=hashOf(this.#fifteenth);
  this.#log(actor,"start-fifteenth-cycle",{result:"active",simulation:this.#fifteenth.simulation,cycleHash:this.#fifteenth.cycleHash});
  return clone(this.#fifteenth);}
 status(){const a=this.#ci.status();return{...a,stage:"CJ",fourteenthDispositionExecuted:this.fourteenthDispositionExecuted,fourteenthDispositionStatus:this.#disposition?.status??null,fourteenthDisposalApproved:this.fourteenthDisposalApproved,fifteenthCycleStarted:this.fifteenthCycleStarted,fourteenthDispositionSimulation:this.#disposition?.simulation??null,realFourteenthDispositionOccurred:!!this.#disposition&&this.#disposition.simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CJ",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCJSnapshot(snap);return snap;}
}
export function validateStageCJSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CJ")throw new Error("快照 stage 須為 CJ");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fifteenthCycleStarted&&!snap.status.fourteenthDispositionExecuted)throw new Error("快照不一致：十五度週期已啟動但十四度週期處置未執行");
 if(snap.status.fourteenthDispositionExecuted&&!snap.status.fourteenthCloseoutRecorded)throw new Error("快照不一致：十四度週期處置已執行但無十四度週期收尾紀錄");
 if(snap.status.fourteenthDisposalApproved&&!snap.status.fourteenthDispositionExecuted)throw new Error("快照不一致：十四度週期處置已核准但處置未執行");
 // 提議處置未結案不可啟動十五度（核准≠結案）：快照不得接受執行期拒絕的狀態；
 // renew-90／keep 合法啟動不受影響。
 if(snap.status.fifteenthCycleStarted&&(snap.status.fourteenthRetentionDecision==="propose-dispose"||snap.status.fourteenthDispositionStatus==="fourteenth-disposal-proposal-draft"))throw new Error("快照不一致：十四度週期提議處置未結案但十五度週期已啟動");
 // 核准只存在於提議處置草稿：非提議處置（renew-90／keep）不得標已核准。
 if(snap.status.fourteenthDisposalApproved&&snap.status.fourteenthDispositionStatus!=="fourteenth-disposal-proposal-draft")throw new Error("快照不一致：十四度週期處置已核准但處置狀態非提議處置草稿");
 // 處置狀態↔保存決定對應：已處置時狀態須與決定逐一對應（已核准提案
 // 改 decision 為 keep／renew-90 仍須拒），執行期不會產生不一致組合。
 const dispositionStatusByDecision={"renew-90":"fourteenth-renewed-90-scheduled",keep:"fourteenth-kept","propose-dispose":"fourteenth-disposal-proposal-draft"};
 if(snap.status.fourteenthDispositionExecuted&&dispositionStatusByDecision[snap.status.fourteenthRetentionDecision]!==snap.status.fourteenthDispositionStatus)throw new Error("快照不一致：十四度週期處置狀態與保存決定不對應");
 if(snap.status.fourteenthDisposalApproved&&snap.status.fourteenthRetentionDecision!=="propose-dispose")throw new Error("快照不一致：十四度週期處置已核准但保存決定非提議處置");
 // simulation 一致性承接 CI：處置 simulation 須與檢視 simulation 相同，
 // 夾具處置不得宣稱真實處置已發生；未處置時 simulation 須為 null。
 if(snap.status.fourteenthDispositionExecuted){
  if(typeof snap.status.fourteenthDispositionSimulation!=="boolean")throw new Error("快照不一致：已處置 fourteenthDispositionSimulation 須為布林");
  if(snap.status.fourteenthDispositionSimulation!==snap.status.simulation)throw new Error("快照不一致：處置 simulation 與檢視 simulation 不符，夾具不得升級冒充真實處置");
  if(snap.status.realFourteenthDispositionOccurred!==(snap.status.fourteenthDispositionSimulation===false))throw new Error("快照不一致：simulation 與 realFourteenthDispositionOccurred 矛盾");
 }else{
  if(snap.status.fourteenthDispositionSimulation!==null)throw new Error("快照不一致：未處置 fourteenthDispositionSimulation 須為 null");
  if(snap.status.realFourteenthDispositionOccurred!==false)throw new Error("快照不一致：未處置 realFourteenthDispositionOccurred 須為 false");
 }
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCISnapshot({...snap,stage:"CI",status:{...snap.status,stage:"CI"}});
 return{...base,fourteenthDispositionExecuted:snap.status.fourteenthDispositionExecuted,fourteenthDisposalApproved:snap.status.fourteenthDisposalApproved,fifteenthCycleStarted:snap.status.fifteenthCycleStarted,ledgerCount:snap.ledger?.length??0};}
