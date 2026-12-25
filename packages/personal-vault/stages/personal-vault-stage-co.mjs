// 個人聖櫃階段 CO（2026-12-24）：十五度週期收尾處置執行與十六度週期啟動
// 里程碑原定義：全鏈至十五度週期收尾處置執行與十六度週期啟動（比照 CJ
// 模式）。前提：CN 已合併（#132，12525da）；真實十五度啟動／運轉／封印／
// 匯出／交付／保存檢視／處置與十六度啟動皆未發生，夾具模擬明標不宣稱。
// 處置計畫唯讀（todayTaipei 同一次觀測不重算）、收尾處置只准人類且須
// 十五度收尾紀錄後（續存排程／維持／提議處置只產草稿不刪除）、處置提案
// 逐項核准≠刪除、十六度啟動只准人類且提議處置未結案拒啟動（核准後仍
// 未結案，比照 CJ）；actor id 非空字串、單次 now() 同源、log 成功後才
// 賦值、跨 wrapper WeakMap 共用帳本（承 CN 三輪 findings 教訓）、
// simulation 由收尾紀錄承接不可升級、metadata-only、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCNSnapshot, sharedIdentityOfStageCN } from "./personal-vault-stage-cn.mjs";
import { addCalendarDays } from "./personal-vault-stage-ch.mjs";
import { taipeiDate } from "./personal-vault-stage-ci.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&typeof a.id==="string"&&a.id.trim().length>0;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const isCalendarDate=(v)=>{if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const[y,m,d]=v.split("-").map(Number);const t=new Date(0);t.setUTCFullYear(y,m-1,d);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
const isIsoAt=(v)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v)&&!Number.isNaN(Date.parse(v));
// 跨實例守衛（承 CN #132-1、#135 Minor-1）：以 CN 底層 CM 的不透明身分
// 為 key，同一 CM 的替換 CN wrapper 上的 CO 共用處置／核准／十六度啟動／
// 審計帳本／seq，替換 wrapper 即 restore，不可各產衝突收據；無身分
// （stub）時退回以 CN 物件本身為 key。
const sharedByIdentity=new WeakMap();
const identityByCO=new WeakMap();
// 下一階段（CP）以此不透明身分共用運轉狀態：同一 CN 身分的替換 CO wrapper 對應同一身分。
export function sharedIdentityOfStageCO(co){return identityByCO.get(co)??null;}
// 運轉凍結寫入 CO 共用狀態（#150 follow-up Major）：CP 檢視／確認書／封印
// 後呼叫此函式；CO 委派運轉方法本身查共用狀態，CP 建構前保存的方法
// 參考（繞過原地守衛替換）呼叫時同樣被拒（fail-closed）。
export function freezeStageCOOps(co){const identity=sharedIdentityOfStageCO(co)??co;const shared=sharedByIdentity.get(identity);if(shared)shared.opsFrozen=true;}
export class PersonalVaultStageCO{
 #cn;#now;#shared;
 get #ledger(){return this.#shared.ledger;}
 get #disposition(){return this.#shared.disposition;}
 set #disposition(v){this.#shared.disposition=v;}
 get #disposalApproval(){return this.#shared.approval;}
 set #disposalApproval(v){this.#shared.approval=v;}
 get #sixteenth(){return this.#shared.sixteenth;}
 set #sixteenth(v){this.#shared.sixteenth=v;}
 constructor({stageCN,now=()=>new Date()}={}){
  if(!stageCN)throw new Error("須注入 PersonalVaultStageCN");
  this.#cn=stageCN;this.#now=now;
  const identity=sharedIdentityOfStageCN(stageCN)??stageCN;
  if(!sharedByIdentity.has(identity))sharedByIdentity.set(identity,{disposition:null,approval:null,sixteenth:null,opsFrozen:false,ledger:[],seq:0});
  this.#shared=sharedByIdentity.get(identity);identityByCO.set(this,identity);
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCO.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCN)),...Object.getOwnPropertyNames(stageCN)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCN,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCN),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCN[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fifteenthCloseoutExecutionPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   const ops=name==="weeklyOpsExecute"||name.endsWith("WeeklyOps");
   this[name]=(...a)=>{if(ops&&this.#shared.opsFrozen)throw new Error("十六度週期檢視／確認書／封印後運轉凍結，保存的 CO 運轉參考不可再呼叫（fail-closed）");const at=readonly?null:this.#now();if(at)at.toISOString();const out=stageCN[name](...a);
    if(!readonly)this.#log(a[0],name,out?.idempotent===true?{result:"idempotent",idempotent:true}:{result:"ok"},at);return out;};
  }
 }
 #log(actor,action,detail={},at=null){const atIso=(at??this.#now()).toISOString();this.#ledger.push({seq:++this.#shared.seq,at:atIso,actorType:actor?.type??null,actorId:typeof actor?.id==="string"?actor.id:null,action,...detail});} // 時間戳先建、seq 後推進，無效 Date 不留缺口
 ledger(){return clone(this.#ledger);}
 mergedLedger(){return [...this.#cn.ledger(),...this.#ledger].map((e,i)=>({...e,seq:i+1}));} // CN+CO 合併帳本（CP 快照用）
 get fifteenthDispositionExecuted(){return this.#disposition!==null;}
 get fifteenthDisposalApproved(){return this.#disposalApproval!==null;}
 get sixteenthCycleStarted(){return this.#sixteenth!==null;}
 fifteenthCloseoutExecutionPlan(opts={}){const p=this.#cn.fifteenthRetentionReviewPlan(opts);
  const today=isCalendarDate(p.todayTaipei)?p.todayTaipei:taipeiDate(this.#now());
  return{...p,stage:"CO",timezone:"Asia/Taipei",todayTaipei:today,fifteenthDispositionExecuted:this.fifteenthDispositionExecuted,fifteenthDispositionStatus:this.#disposition?.status??null,fifteenthDisposalApproved:this.fifteenthDisposalApproved,sixteenthCycleStarted:this.sixteenthCycleStarted,canExecuteFifteenthDisposition:!!p.fifteenthCloseoutRecorded&&!this.fifteenthDispositionExecuted,canApproveFifteenthDisposal:!!this.#disposition&&this.#disposition.decision==="propose-dispose"&&!this.fifteenthDisposalApproved,canStartSixteenthCycle:this.fifteenthDispositionExecuted&&this.#disposition.decision!=="propose-dispose"&&!this.sixteenthCycleStarted,simulation:this.#disposition?.simulation??p.fifteenthRetentionSimulation??p.simulation??null,realFifteenthRetentionReviewOccurred:!!p.realFifteenthRetentionReviewOccurred,realFifteenthDispositionOccurred:!!this.#disposition&&this.#disposition.simulation===false,realSixteenthCycleStartOccurred:!!this.#sixteenth&&this.#sixteenth.simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.sixteenthCycleStarted?"十六度週期已啟動（每週健康＋90 天輪換）":this.fifteenthDispositionExecuted?(this.#disposition.decision==="propose-dispose"?"十五度週期提議處置草稿待逐項核准（核准≠刪除，未結案不可啟動十六度）":"人類啟動十六度週期"):p.fifteenthCloseoutRecorded?"人類執行十五度週期收尾處置（續存／維持／提議處置，不自動刪除）":p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  const at=this.#now();at.toISOString();
  try{const out=this.#cn.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase},at);return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)},at);throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 executeFifteenthDisposition(actor){if(!isHuman(actor))throw new Error("十五度週期收尾處置只准人類（fail-closed）");
  if(this.#disposition)return{...clone(this.#disposition),idempotent:true};
  const st=this.#cn.status();
  if(!st.fifteenthRetentionReviewed)throw new Error("十五度週期保存檢視未完成，不可執行處置（fail-closed）");
  if(!st.fifteenthCloseoutRecorded)throw new Error("十五度週期收尾紀錄未產出，不可執行處置（fail-closed）");
  const record=this.#cn.fifteenthCloseoutRecord(actor);const d=record.retentionDecision;
  const at=this.#now(); // 只擷取一次，executedAt 與 executedDateTaipei 同源
  const disposition={status:d==="renew-90"?"fifteenth-renewed-90-scheduled":d==="keep"?"fifteenth-kept":"fifteenth-disposal-proposal-draft",executedAt:at.toISOString(),executedDateTaipei:taipeiDate(at),executedBy:actor.id,decision:d,recordHash:record.recordHash,reviewHash:record.reviewHash,nextReviewDue:record.nextReviewDue,timezone:"Asia/Taipei",simulation:record.simulation,evidenceMode:record.evidenceMode,realDispositionOccurred:record.simulation===false,disposalProposal:d==="propose-dispose"?{status:"draft-not-applied",requiresPerItemApproval:true,deleted:false}:null,applied:false,deleted:false,autoDelete:false,secretsTouched:false};
  disposition.dispositionHash=hashOf(disposition);
  this.#log(actor,"execute-fifteenth-disposition",{result:disposition.status,decision:d,simulation:disposition.simulation,dispositionHash:disposition.dispositionHash},at);
  this.#disposition=disposition; // log 成功後才賦值
  return clone(disposition);}
 approveFifteenthDisposalProposal(actor,{approvalHash}={}){if(!isHuman(actor))throw new Error("十五度週期處置提案核准只准人類（fail-closed）");
  if(this.#disposalApproval){
   if(approvalHash!==undefined&&approvalHash!==this.#disposalApproval.dispositionHash)throw new Error("十五度週期處置提案雜湊不符，拒絕核准（fail-closed）");
   return{...clone(this.#disposalApproval),idempotent:true};}
  if(!this.#disposition||this.#disposition.decision!=="propose-dispose")throw new Error("無待核准十五度週期處置提案（fail-closed）");
  if(approvalHash!==this.#disposition.dispositionHash)throw new Error("十五度週期處置提案雜湊不符，拒絕核准（fail-closed）");
  const at=this.#now();
  const approval={status:"fifteenth-disposal-approved-not-deleted",approvedAt:at.toISOString(),approvedDateTaipei:taipeiDate(at),approvedBy:actor.id,dispositionHash:approvalHash,timezone:"Asia/Taipei",simulation:this.#disposition.simulation,evidenceMode:this.#disposition.evidenceMode,applied:false,deleted:false,actualDisposalRequiresSeparateApproval:true,secretsTouched:false};
  approval.approvalHash=hashOf(approval);
  this.#log(actor,"approve-fifteenth-disposal-proposal",{result:"approved-not-deleted",simulation:approval.simulation,approvalHash:approval.approvalHash},at);
  this.#disposalApproval=approval;
  return clone(approval);}
 startSixteenthCycle(actor){if(!isHuman(actor))throw new Error("十六度週期啟動只准人類（fail-closed）");
  if(this.#sixteenth)return{...clone(this.#sixteenth),idempotent:true};
  if(!this.#disposition)throw new Error("十五度週期收尾處置未執行，不可啟動十六度週期（fail-closed）");
  if(this.#disposition.decision==="propose-dispose")throw new Error("十五度週期提議處置未結案，不可啟動十六度週期（fail-closed）");
  const at=this.#now();
  const startedDateTaipei=taipeiDate(at); // 到期以啟動日台北錨定+90（#135 Minor-2），不複製處置到期日（keep/晚啟動會成過去日期）
  const cycle={status:"sixteenth-cycle-active",startedAt:at.toISOString(),startedDateTaipei,startedBy:actor.id,decision:this.#disposition.decision,nextReviewDue:addCalendarDays(startedDateTaipei,90),timezone:"Asia/Taipei",weeklyHealth:true,rotationDays:90,simulation:this.#disposition.simulation,evidenceMode:this.#disposition.evidenceMode,realCycleStartOccurred:this.#disposition.simulation===false,applied:false,deleted:false,secretsTouched:false};
  cycle.cycleHash=hashOf(cycle);
  this.#log(actor,"start-sixteenth-cycle",{result:"active",simulation:cycle.simulation,cycleHash:cycle.cycleHash},at);
  this.#sixteenth=cycle;
  return clone(cycle);}
 status(){const a=this.#cn.status();
  return{...a,stage:"CO",fifteenthDispositionExecuted:this.fifteenthDispositionExecuted,fifteenthDispositionStatus:this.#disposition?.status??null,fifteenthDisposalApproved:this.fifteenthDisposalApproved,sixteenthCycleStarted:this.sixteenthCycleStarted,fifteenthDispositionSimulation:this.#disposition?.simulation??null,realFifteenthDispositionOccurred:!!this.#disposition&&this.#disposition.simulation===false,realSixteenthCycleStartOccurred:!!this.#sixteenth&&this.#sixteenth.simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const merged=[...this.#cn.ledger(),...this.#ledger].map((e,i)=>({...e,seq:i+1}));const status={...this.status(),ledgerCount:merged.length};const snap={stage:"CO",exportedAt:this.#now().toISOString(),status,ledger:merged,statusHash:hashOf(status),secretsTouched:false};validateStageCOSnapshot(snap);return snap;} // 快照帳本合併 CN+CO 並重編 seq，CN 檢視/收尾條目恰一筆可驗
}
export function validateStageCOSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CO")throw new Error("快照 stage 須為 CO");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted","fifteenthReviewed","fifteenthCertificateIssued","fifteenthSealed","fifteenthPackageExported","fifteenthDelivered","fifteenthDeliveryVerified","fifteenthRetentionReviewed","fifteenthCloseoutRecorded","fifteenthDisposalProposed","fifteenthDispositionExecuted","fifteenthDisposalApproved","sixteenthCycleStarted"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.sixteenthCycleStarted&&!snap.status.fifteenthDispositionExecuted)throw new Error("快照不一致：十六度週期已啟動但十五度週期處置未執行");
 if(snap.status.fifteenthDispositionExecuted&&!snap.status.fifteenthCloseoutRecorded)throw new Error("快照不一致：十五度週期處置已執行但無十五度週期收尾紀錄");
 if(snap.status.fifteenthDispositionExecuted&&!snap.status.fifteenthRetentionReviewed)throw new Error("快照不一致：十五度週期處置已執行但未保存檢視");
 if(snap.status.fifteenthDisposalApproved&&!snap.status.fifteenthDispositionExecuted)throw new Error("快照不一致：十五度週期處置已核准但處置未執行");
 if(snap.status.sixteenthCycleStarted&&(snap.status.fifteenthRetentionDecision==="propose-dispose"||snap.status.fifteenthDispositionStatus==="fifteenth-disposal-proposal-draft"))throw new Error("快照不一致：十五度週期提議處置未結案但十六度週期已啟動");
 if(snap.status.fifteenthDisposalApproved&&snap.status.fifteenthDispositionStatus!=="fifteenth-disposal-proposal-draft")throw new Error("快照不一致：十五度週期處置已核准但處置狀態非提議處置草稿");
 const dispositionStatusByDecision={"renew-90":"fifteenth-renewed-90-scheduled",keep:"fifteenth-kept","propose-dispose":"fifteenth-disposal-proposal-draft"};
 if(snap.status.fifteenthDispositionExecuted&&dispositionStatusByDecision[snap.status.fifteenthRetentionDecision]!==snap.status.fifteenthDispositionStatus)throw new Error("快照不一致：十五度週期處置狀態與保存決定不對應");
 if(snap.status.fifteenthDisposalApproved&&snap.status.fifteenthRetentionDecision!=="propose-dispose")throw new Error("快照不一致：十五度週期處置已核准但保存決定非提議處置");
 if(snap.status.fifteenthDispositionExecuted){
  if(typeof snap.status.fifteenthDispositionSimulation!=="boolean")throw new Error("快照不一致：已處置 fifteenthDispositionSimulation 須為布林");
  if(snap.status.fifteenthDispositionSimulation!==snap.status.fifteenthRetentionSimulation)throw new Error("快照不一致：處置 simulation 與檢視 simulation 不符，夾具不得升級冒充真實處置");
  if(snap.status.realFifteenthDispositionOccurred!==(snap.status.fifteenthDispositionSimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthDispositionOccurred 矛盾");
 }else{
  if(snap.status.fifteenthDispositionSimulation!==null)throw new Error("快照不一致：未處置 fifteenthDispositionSimulation 須為 null");
  if(snap.status.realFifteenthDispositionOccurred!==false)throw new Error("快照不一致：未處置 realFifteenthDispositionOccurred 須為 false");
  if(snap.status.fifteenthDispositionStatus!==null)throw new Error("快照不一致：未處置 fifteenthDispositionStatus 須為 null");
 }
 if(snap.status.sixteenthCycleStarted){
  if(snap.status.realSixteenthCycleStartOccurred!==(snap.status.fifteenthDispositionSimulation===false))throw new Error("快照不一致：simulation 與 realSixteenthCycleStartOccurred 矛盾");
 }else if(snap.status.realSixteenthCycleStartOccurred!==false)throw new Error("快照不一致：未啟動 realSixteenthCycleStartOccurred 須為 false");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 if(typeof snap.statusHash!=="string"||snap.statusHash!==hashOf(snap.status))throw new Error("快照不一致：statusHash 與 status 不符（fail-closed）");
 if(!Array.isArray(snap.ledger))throw new Error("快照不一致：ledger 須為陣列（fail-closed）");
 if(snap.status.ledgerCount!==snap.ledger.length)throw new Error("快照不一致：ledgerCount 與 ledger 長度不符（fail-closed）");
 snap.ledger.forEach((e,i)=>{if(e?.seq!==i+1)throw new Error("快照不一致：ledger seq 須連續遞增（fail-closed）");});
 const checkEntries=(action,flag,label,extra)=>{const entries=snap.ledger.filter(e=>e?.action===action);
  if(flag){if(entries.length!==1)throw new Error(`快照不一致：已${label}帳本條目須恰一筆 who/when（fail-closed）`);
   for(const e of entries){if(e.simulation!==snap.status.fifteenthDispositionSimulation)throw new Error(`快照不一致：帳本${label} simulation 與 status 不符（fail-closed）`);if(e.actorType!=="human"||typeof e.actorId!=="string"||!e.actorId.trim()||!isIsoAt(e.at))throw new Error(`快照不一致：帳本${label}條目須人類 who 與有效 ISO when（fail-closed）`);extra?.(e);}}
  else if(entries.length)throw new Error(`快照不一致：未${label}但帳本有條目（fail-closed）`);};
 checkEntries("execute-fifteenth-disposition",snap.status.fifteenthDispositionExecuted,"處置",(e)=>{if(e.decision!==snap.status.fifteenthRetentionDecision)throw new Error("快照不一致：帳本處置決定與 status 不符（fail-closed）");});
 checkEntries("approve-fifteenth-disposal-proposal",snap.status.fifteenthDisposalApproved,"核准");
 checkEntries("start-sixteenth-cycle",snap.status.sixteenthCycleStarted,"啟動");
 const cnStatus={...snap.status,stage:"CN"};
 const base=validateStageCNSnapshot({...snap,stage:"CN",status:cnStatus,statusHash:hashOf(cnStatus)});
 return{...base,fifteenthDispositionExecuted:snap.status.fifteenthDispositionExecuted,fifteenthDisposalApproved:snap.status.fifteenthDisposalApproved,sixteenthCycleStarted:snap.status.sixteenthCycleStarted,ledgerCount:snap.ledger.length};}
