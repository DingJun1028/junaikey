// 個人聖櫃階段 CN（2026-12-23）：十五度週期保存檢視執行
// 里程碑原定義：全鏈至十五度週期保存檢視執行（比照 CI 模式）。
// 前提：CM 已合併（#128，48187d6）；真實十五度啟動／運轉／封印／匯出／
// 交付／保存檢視皆未發生，夾具模擬明標不宣稱。
// 保存檢視計畫唯讀（todayTaipei 同一次觀測不重算）、到期人類檢視
// （renew-90／keep／propose-dispose 只產草稿不刪除、未到期含台北邊界拒）、
// 檢視後收尾紀錄 metadata-only；處置執行不含（留 CO，比照 CI→CJ 切分）。
// actor id 須非空字串（承 CL finding）、單次 now() 同源、log 成功後才賦值、
// simulation 由交付 simulation 承接不可升級、metadata-only、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCMSnapshot } from "./personal-vault-stage-cm.mjs";
import { taipeiDate } from "./personal-vault-stage-ci.mjs";
import { addCalendarDays } from "./personal-vault-stage-ch.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&typeof a.id==="string"&&a.id.trim().length>0;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const isCalendarDate=(v)=>{if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const[y,m,d]=v.split("-").map(Number);const t=new Date(0);t.setUTCFullYear(y,m-1,d);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
// 跨實例守衛（CodeRabbit #132-1）：同一 CM 的所有 CN wrapper 共用檢視/收尾狀態，
// 替換 wrapper 即 restore 已登記決定（含 renew-90 新日期），不可各產衝突收據。
const sharedByCM=new WeakMap(); // 決定/收尾/審計帳本/seq 皆共用，替換 wrapper 保留 who/when（#132 增量-2）
const identityByCM=new WeakMap();const identityByCN=new WeakMap();
// 下一階段（CO）以此不透明身分共用收據狀態：同一 CM 的替換 CN wrapper
// 對應同一身分，不暴露 CM 本體（#135 Minor-1）。
export function sharedIdentityOfStageCN(cn){return identityByCN.get(cn)??null;}
export class PersonalVaultStageCN{
 #cm;#now;#shared;
 get #ledger(){return this.#shared.ledger;}
 get #fifteenthReview(){return this.#shared.review;}
 set #fifteenthReview(v){this.#shared.review=v;}
 get #fifteenthCloseout(){return this.#shared.closeout;}
 set #fifteenthCloseout(v){this.#shared.closeout=v;}
 constructor({stageCM,now=()=>new Date()}={}){
  if(!stageCM)throw new Error("須注入 PersonalVaultStageCM");
  this.#cm=stageCM;this.#now=now;
  if(!sharedByCM.has(stageCM))sharedByCM.set(stageCM,{review:null,closeout:null,ledger:[],seq:0});
  this.#shared=sharedByCM.get(stageCM);
  if(!identityByCM.has(stageCM))identityByCM.set(stageCM,{});
  identityByCN.set(this,identityByCM.get(stageCM));
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCN.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCM)),...Object.getOwnPropertyNames(stageCM)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCM,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCM),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCM[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fifteenthRetentionReviewPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const at=readonly?null:this.#now();if(at)at.toISOString();const out=stageCM[name](...a);
    if(!readonly)this.#log(a[0],name,out?.idempotent===true?{result:"idempotent",idempotent:true}:{result:"ok"},at);return out;};
  }
 }
 #log(actor,action,detail={},at=null){const atIso=(at??this.#now()).toISOString();this.#ledger.push({seq:++this.#shared.seq,at:atIso,actorType:actor?.type??null,actorId:typeof actor?.id==="string"?actor.id:null,action,...detail});} // 時間戳先建、seq 後推進，無效 Date 不留缺口（#132 增量-1/5）
 ledger(){return clone(this.#ledger);}
 get fifteenthRetentionReviewed(){return this.#fifteenthReview!==null;}
 get fifteenthCloseoutRecorded(){return this.#fifteenthCloseout!==null;}
 fifteenthRetentionReviewPlan(opts={}){const p=this.#cm.fifteenthDeliveryPlan(opts);const r=this.#cm.fifteenthRetentionPlan();
  const due=r.reviewDue??p.fifteenthRetentionReviewDue??null;const today=isCalendarDate(p.todayTaipei)?p.todayTaipei:taipeiDate(this.#now());
  const dueReached=!!due&&today>=due;
  return{...p,stage:"CN",timezone:"Asia/Taipei",todayTaipei:today,fifteenthRetentionReviewed:this.fifteenthRetentionReviewed,fifteenthRetentionDecision:this.#fifteenthReview?.decision??null,fifteenthDisposalProposed:this.#fifteenthReview?.disposalProposed??false,fifteenthCloseoutRecorded:this.fifteenthCloseoutRecorded,fifteenthRetentionStatus:r.status,fifteenthRetentionReviewDue:due,fifteenthNextReviewDue:this.#fifteenthReview?.nextReviewDue??null,fifteenthDueReached:dueReached,canReviewFifteenthRetention:!!p.fifteenthDeliveryVerified&&dueReached&&!this.fifteenthRetentionReviewed,canFifteenthCloseout:this.fifteenthRetentionReviewed&&!this.fifteenthCloseoutRecorded,fifteenthRetentionSimulation:this.#fifteenthReview?.simulation??null,realFifteenthRetentionReviewOccurred:!!this.#fifteenthReview&&this.#fifteenthReview.simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fifteenthCloseoutRecorded?"十五度週期收尾紀錄已產出（收尾處置執行留 CO）":this.fifteenthRetentionReviewed?"十五度週期保存檢視已登記，收尾紀錄可產出":p.fifteenthDeliveryVerified?(dueReached?"人類執行十五度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`十五度週期保存檢視未到期（${due}，Asia/Taipei），維持十五度週期運轉`):p.next};}
 fifteenthDeliveryPlan(opts={}){return this.fifteenthRetentionReviewPlan(opts);}
 fifteenthArchivePlan(opts={}){return this.fifteenthRetentionReviewPlan(opts);}
 fifteenthOpsPlan(opts={}){return this.fifteenthRetentionReviewPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  const at=this.#now();at.toISOString();
  try{const out=this.#cm.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase},at);return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)},at);throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 reviewFifteenthRetention(actor,{decision,simulation}={}){if(!isHuman(actor))throw new Error("十五度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("十五度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(this.#fifteenthReview){
   if(decision!==this.#fifteenthReview.decision)throw new Error("十五度週期保存檢視決定已登記，不可事後改寫（fail-closed）");
   if(simulation!==undefined&&simulation!==this.#fifteenthReview.simulation)throw new Error("十五度週期保存檢視 simulation 與已登記不符，夾具模擬不得冒充真實檢視（fail-closed）");
   return{...clone(this.#fifteenthReview),idempotent:true};}
  const st=this.#cm.status();
  if(!st.fifteenthCycleStarted)throw new Error("十五度週期未啟動，不可保存檢視（fail-closed）");
  if(!st.fifteenthReviewed)throw new Error("十五度週期運轉檢視未完成，不可保存檢視（fail-closed）");
  if(!st.fifteenthCertificateIssued)throw new Error("十五度週期確認書未產出，不可保存檢視（fail-closed）");
  if(!st.fifteenthSealed)throw new Error("十五度週期存證未封印，不可保存檢視（fail-closed）");
  if(!st.fifteenthPackageExported)throw new Error("十五度週期存證包未匯出，不可保存檢視（fail-closed）");
  if(!st.fifteenthDelivered)throw new Error("十五度週期存證尚未交付，不可保存檢視（fail-closed）");
  if(!st.fifteenthDeliveryVerified)throw new Error("十五度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  const sim=st.fifteenthDeliverySimulation;
  if(typeof sim!=="boolean")throw new Error("十五度週期交付 simulation 未明示，不可保存檢視（fail-closed）");
  if(simulation!==undefined&&simulation!==sim)throw new Error("十五度週期保存檢視 simulation 與交付不符，夾具模擬不得冒充真實檢視（fail-closed）");
  const due=st.fifteenthRetentionReviewDue;
  const at=this.#now(); // 只擷取一次，reviewedAt／reviewedDateTaipei／到期判定同源
  const today=taipeiDate(at);
  if(!due||today<due)throw new Error(`十五度週期保存檢視未到期（${due}，Asia/Taipei 今日 ${today}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?addCalendarDays(today,90):due;
  const review={status:"fifteenth-retention-reviewed",reviewedAt:at.toISOString(),reviewedDateTaipei:today,reviewedBy:actor.id,decision,previousReviewDue:due,nextReviewDue:nextDue,timezone:"Asia/Taipei",simulation:sim,evidenceMode:sim?"fixture-simulation":"real",realRetentionReviewOccurred:sim===false,disposalProposed:decision==="propose-dispose",applied:false,deleted:false,autoDelete:false,secretsTouched:false};
  review.reviewHash=hashOf(review);
  this.#log(actor,"review-fifteenth-retention",{result:"reviewed",decision,simulation:sim,reviewHash:review.reviewHash},at);
  this.#fifteenthReview=review; // log 成功後才賦值
  return clone(review);}
 fifteenthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("十五度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#fifteenthCloseout)return{...clone(this.#fifteenthCloseout),idempotent:true};
  if(!this.#fifteenthReview)throw new Error("十五度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  const at=this.#now();
  const closeout={status:"fifteenth-closeout-recorded",recordedAt:at.toISOString(),recordedDateTaipei:taipeiDate(at),recordedBy:actor.id,retentionDecision:this.#fifteenthReview.decision,disposalProposed:this.#fifteenthReview.disposalProposed,reviewHash:this.#fifteenthReview.reviewHash,nextReviewDue:this.#fifteenthReview.nextReviewDue,timezone:"Asia/Taipei",simulation:this.#fifteenthReview.simulation,evidenceMode:this.#fifteenthReview.evidenceMode,realRetentionReviewOccurred:this.#fifteenthReview.simulation===false,applied:false,deleted:false,secretsTouched:false};
  closeout.recordHash=hashOf(closeout);
  this.#log(actor,"fifteenth-closeout-record",{result:"recorded",simulation:closeout.simulation,recordHash:closeout.recordHash},at);
  this.#fifteenthCloseout=closeout;
  return clone(closeout);}
 status(){const a=this.#cm.status();
  return{...a,stage:"CN",fifteenthRetentionReviewed:this.fifteenthRetentionReviewed,fifteenthRetentionDecision:this.#fifteenthReview?.decision??null,fifteenthDisposalProposed:this.#fifteenthReview?.disposalProposed??false,fifteenthCloseoutRecorded:this.fifteenthCloseoutRecorded,fifteenthNextReviewDue:this.#fifteenthReview?.nextReviewDue??null,fifteenthRetentionSimulation:this.#fifteenthReview?.simulation??null,realFifteenthRetentionReviewOccurred:!!this.#fifteenthReview&&this.#fifteenthReview.simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CN",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCNSnapshot(snap);return snap;}
}
export function validateStageCNSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CN")throw new Error("快照 stage 須為 CN");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted","fifteenthReviewed","fifteenthCertificateIssued","fifteenthSealed","fifteenthPackageExported","fifteenthDelivered","fifteenthDeliveryVerified","fifteenthRetentionReviewed","fifteenthCloseoutRecorded","fifteenthDisposalProposed"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fifteenthCloseoutRecorded&&!snap.status.fifteenthRetentionReviewed)throw new Error("快照不一致：十五度週期收尾紀錄但未保存檢視");
 if(snap.status.fifteenthRetentionReviewed&&!snap.status.fifteenthDeliveryVerified)throw new Error("快照不一致：已十五度週期保存檢視但未交付驗證");
 if(snap.status.fifteenthRetentionReviewed&&!snap.status.fifteenthDelivered)throw new Error("快照不一致：已十五度週期保存檢視但未交付");
 if(snap.status.fifteenthRetentionReviewed&&!snap.status.fifteenthPackageExported)throw new Error("快照不一致：已十五度週期保存檢視但未匯出");
 if(snap.status.fifteenthRetentionReviewed&&!snap.status.fifteenthSealed)throw new Error("快照不一致：已十五度週期保存檢視但未封印");
 if(snap.status.fifteenthRetentionReviewed&&!snap.status.fifteenthCertificateIssued)throw new Error("快照不一致：已十五度週期保存檢視但未產確認書");
 if(snap.status.fifteenthRetentionReviewed&&!snap.status.fifteenthReviewed)throw new Error("快照不一致：已十五度週期保存檢視但未運轉檢視");
 if(snap.status.fifteenthRetentionReviewed&&!snap.status.fifteenthCycleStarted)throw new Error("快照不一致：已十五度週期保存檢視但週期未啟動");
 if(snap.status.fifteenthRetentionReviewed){
  if(!DECISIONS.has(snap.status.fifteenthRetentionDecision))throw new Error("快照不一致：已保存檢視 fifteenthRetentionDecision 須為 renew-90／keep／propose-dispose");
  if(snap.status.fifteenthDisposalProposed!==(snap.status.fifteenthRetentionDecision==="propose-dispose"))throw new Error("快照不一致：fifteenthDisposalProposed 與檢視決定不對應");
  if(!isCalendarDate(snap.status.fifteenthNextReviewDue))throw new Error("快照不一致：已保存檢視 fifteenthNextReviewDue 須為有效日曆日期 YYYY-MM-DD");
  if(typeof snap.status.fifteenthRetentionSimulation!=="boolean")throw new Error("快照不一致：已保存檢視 fifteenthRetentionSimulation 須為布林");
  if(snap.status.fifteenthRetentionSimulation!==snap.status.fifteenthDeliverySimulation)throw new Error("快照不一致：保存檢視 simulation 與交付 simulation 不符，夾具不得升級冒充真實檢視");
  if(snap.status.realFifteenthRetentionReviewOccurred!==(snap.status.fifteenthRetentionSimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthRetentionReviewOccurred 矛盾，夾具模擬不得冒充真實檢視");
 }else{
  if(snap.status.fifteenthRetentionDecision!==null)throw new Error("快照不一致：未保存檢視 fifteenthRetentionDecision 須為 null");
  if(snap.status.fifteenthDisposalProposed!==false)throw new Error("快照不一致：未保存檢視 fifteenthDisposalProposed 須為 false");
  if(snap.status.fifteenthNextReviewDue!==null)throw new Error("快照不一致：未保存檢視 fifteenthNextReviewDue 須為 null");
  if(snap.status.fifteenthRetentionSimulation!==null)throw new Error("快照不一致：未保存檢視 fifteenthRetentionSimulation 須為 null");
  if(snap.status.realFifteenthRetentionReviewOccurred!==false)throw new Error("快照不一致：未保存檢視 realFifteenthRetentionReviewOccurred 須為 false");
 }
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 if(typeof snap.statusHash!=="string"||snap.statusHash!==hashOf(snap.status))throw new Error("快照不一致：statusHash 與 status 不符（fail-closed）");
 if(!Array.isArray(snap.ledger))throw new Error("快照不一致：ledger 須為陣列（fail-closed）");
 if(snap.status.ledgerCount!==snap.ledger.length)throw new Error("快照不一致：ledgerCount 與 ledger 長度不符（fail-closed）");
 snap.ledger.forEach((e,i)=>{if(e?.seq!==i+1)throw new Error("快照不一致：ledger seq 須連續遞增（fail-closed）");});
 const reviewEntries=snap.ledger.filter(e=>e?.action==="review-fifteenth-retention");
 const closeoutEntries=snap.ledger.filter(e=>e?.action==="fifteenth-closeout-record");
 const isIsoAt=(v)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v)&&!Number.isNaN(Date.parse(v));
 if(snap.status.fifteenthRetentionReviewed){
  if(reviewEntries.length!==1)throw new Error("快照不一致：已保存檢視帳本檢視條目須恰一筆 who/when（fail-closed）");
  for(const e of reviewEntries){if(e.decision!==snap.status.fifteenthRetentionDecision)throw new Error("快照不一致：帳本檢視決定與 status 不符（fail-closed）");if(e.simulation!==snap.status.fifteenthRetentionSimulation)throw new Error("快照不一致：帳本檢視 simulation 與 status 不符（fail-closed）");if(e.actorType!=="human"||typeof e.actorId!=="string"||!e.actorId.trim()||!isIsoAt(e.at))throw new Error("快照不一致：帳本檢視條目須人類 who 與有效 ISO when（fail-closed）");}
 }else if(reviewEntries.length)throw new Error("快照不一致：未保存檢視但帳本有檢視條目（fail-closed）");
 if(snap.status.fifteenthCloseoutRecorded){
  if(closeoutEntries.length!==1)throw new Error("快照不一致：已收尾帳本收尾條目須恰一筆 who/when（fail-closed）");
  for(const e of closeoutEntries){if(e.simulation!==snap.status.fifteenthRetentionSimulation)throw new Error("快照不一致：帳本收尾 simulation 與 status 不符（fail-closed）");if(e.actorType!=="human"||typeof e.actorId!=="string"||!e.actorId.trim()||!isIsoAt(e.at))throw new Error("快照不一致：帳本收尾條目須人類 who 與有效 ISO when（fail-closed）");}
 }else if(closeoutEntries.length)throw new Error("快照不一致：未收尾但帳本有收尾條目（fail-closed）");
 const base=validateStageCMSnapshot({...snap,stage:"CM",status:{...snap.status,stage:"CM"}});
 return{...base,fifteenthRetentionReviewed:snap.status.fifteenthRetentionReviewed,fifteenthCloseoutRecorded:snap.status.fifteenthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
