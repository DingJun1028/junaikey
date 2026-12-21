// 個人聖櫃階段 CI（2026-12-21）：觸發實跑與十四度週期存證交付執行
// CI 計畫（里程碑原定義）：其餘觸發依 CH executeStep 逐步執行；2026-12-21
// 健康首次實跑交叉比對；過門開同步 PR、合併逐項核准，人類確認啟動；
// 全鏈至十四度週期到期保存檢視執行與收尾紀錄。
// 前提差異（2026-12-21 交叉比對）：觸發 6/6、健康首跑乾淨、同步 PR 與
// test gate 已由現況完成，本模組落實唯一未做部分——保存檢視執行層。
// 本模組是十四度週期保存檢視執行／收尾紀錄層（包覆 CH，與十三度 CD 同
// 模式）：保存檢視計畫唯讀、到期人類檢視（續存／維持／提議處置只登記
// 不刪除）、檢視後收尾紀錄，不假造完成、不收密鑰值、不自動刪除。
// 日期邊界以 Asia/Taipei 日曆日為準（不用 UTC 日期）；檢視須明示
// simulation true/false，夾具模擬不得宣稱真實檢視已發生。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCHSnapshot, taipeiDate, addCalendarDays } from "./personal-vault-stage-ch.mjs";
export { taipeiDate };
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const DECISIONS=new Set(["renew-90","keep","propose-dispose"]);
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
// Asia/Taipei 日曆日（taipeiDate／addCalendarDays 由 CH 匯出共用）：
// 到期判定、首個 90 天到期日與續存起算皆以台北日曆日為準。
export class PersonalVaultStageCI{
 #ch;#now;#ledger=[];#seq=0;#fourteenthReview=null;#fourteenthCloseout=null;
 constructor({stageCH,now=()=>new Date()}={}){
  if(!stageCH)throw new Error("須注入 PersonalVaultStageCH");
  this.#ch=stageCH;this.#now=now;
  // 全鏈透傳 CH：原型方法/getter 與 CH 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CI 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  // 批次方法沿用 CH 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCI.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCH)),...Object.getOwnPropertyNames(stageCH)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCH,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCH),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCH[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fourteenthRetentionReviewPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCH[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourteenthRetentionReviewed(){return this.#fourteenthReview!==null;}
 get fourteenthCloseoutRecorded(){return this.#fourteenthCloseout!==null;}
 fourteenthRetentionReviewPlan(opts={}){const p=this.#ch.fourteenthDeliveryPlan(opts);const r=this.#ch.fourteenthRetentionPlan();
  const due=r.reviewDue??p.fourteenthRetentionReviewDue??null;const today=taipeiDate(this.#now());
  const dueReached=!!due&&today>=due;
  return{...p,stage:"CI",timezone:"Asia/Taipei",todayTaipei:today,fourteenthRetentionReviewed:this.fourteenthRetentionReviewed,fourteenthRetentionDecision:this.#fourteenthReview?.decision??null,fourteenthCloseoutRecorded:this.fourteenthCloseoutRecorded,fourteenthRetentionStatus:r.status,fourteenthRetentionReviewDue:due,fourteenthNextReviewDue:this.#fourteenthReview?.nextReviewDue??null,fourteenthDueReached:dueReached,canReviewFourteenthRetention:!!p.fourteenthDeliveryVerified&&dueReached&&!this.fourteenthRetentionReviewed,canFourteenthCloseout:this.fourteenthRetentionReviewed&&!this.fourteenthCloseoutRecorded,simulation:this.#fourteenthReview?.simulation??null,realFourteenthReviewOccurred:!!this.#fourteenthReview&&this.#fourteenthReview.simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fourteenthCloseoutRecorded?"十四度週期收尾紀錄已產出（收尾處置／十五度週期）":this.fourteenthRetentionReviewed?"十四度週期保存檢視已登記，收尾紀錄可產出":p.fourteenthDeliveryVerified?(dueReached?"人類執行十四度週期 90 天保存檢視（續存／維持／提議處置，不自動刪除）":`十四度週期保存檢視未到期（${due}，Asia/Taipei），維持十四度週期運轉`):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ch.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 reviewFourteenthRetention(actor,{decision,simulation}={}){if(!isHuman(actor))throw new Error("十四度週期保存檢視只准人類（fail-closed）");
  if(!DECISIONS.has(decision))throw new Error("十四度週期保存檢視決定須為 renew-90／keep／propose-dispose（fail-closed）");
  if(typeof simulation!=="boolean")throw new Error("十四度週期保存檢視須明示 simulation true/false，夾具模擬不得冒充真實檢視（fail-closed）");
  if(this.#fourteenthReview)return{...clone(this.#fourteenthReview),idempotent:true};
  const plan=this.fourteenthRetentionReviewPlan();
  if(!plan.fourteenthDeliveryVerified)throw new Error("十四度週期存證尚未交付驗證，不可保存檢視（fail-closed）");
  if(!plan.fourteenthDueReached)throw new Error(`十四度週期保存檢視未到期（${plan.fourteenthRetentionReviewDue}，Asia/Taipei 今日 ${plan.todayTaipei}），拒提前檢視（fail-closed）`);
  const nextDue=decision==="renew-90"?addCalendarDays(plan.todayTaipei,90):plan.fourteenthRetentionReviewDue;
  this.#fourteenthReview={status:"fourteenth-retention-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,decision,previousReviewDue:plan.fourteenthRetentionReviewDue,nextReviewDue:nextDue,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",disposalProposed:decision==="propose-dispose",deleted:false,autoDelete:false,secretsTouched:false};
  this.#fourteenthReview.reviewHash=hashOf(this.#fourteenthReview);
  this.#log(actor,"review-fourteenth-retention",{result:"reviewed",decision,simulation,reviewHash:this.#fourteenthReview.reviewHash});
  return clone(this.#fourteenthReview);}
 fourteenthCloseoutRecord(actor){if(!isHuman(actor))throw new Error("十四度週期收尾紀錄只准人類產出（fail-closed）");
  if(this.#fourteenthCloseout)return{...clone(this.#fourteenthCloseout),idempotent:true};
  if(!this.#fourteenthReview)throw new Error("十四度週期保存檢視未完成，不可產收尾紀錄（fail-closed）");
  this.#fourteenthCloseout={status:"fourteenth-closeout-recorded",recordedAt:this.#now().toISOString(),recordedBy:actor.id,retentionDecision:this.#fourteenthReview.decision,reviewHash:this.#fourteenthReview.reviewHash,nextReviewDue:this.#fourteenthReview.nextReviewDue,timezone:"Asia/Taipei",simulation:this.#fourteenthReview.simulation,evidenceMode:this.#fourteenthReview.evidenceMode,realReviewOccurred:this.#fourteenthReview.simulation===false,deleted:false,secretsTouched:false};
  this.#fourteenthCloseout.recordHash=hashOf(this.#fourteenthCloseout);
  this.#log(actor,"fourteenth-closeout-record",{result:"recorded",simulation:this.#fourteenthCloseout.simulation,recordHash:this.#fourteenthCloseout.recordHash});
  return clone(this.#fourteenthCloseout);}
 status(){const a=this.#ch.status();return{...a,stage:"CI",fourteenthRetentionReviewed:this.fourteenthRetentionReviewed,fourteenthRetentionDecision:this.#fourteenthReview?.decision??null,fourteenthCloseoutRecorded:this.fourteenthCloseoutRecorded,fourteenthNextReviewDue:this.#fourteenthReview?.nextReviewDue??null,simulation:this.#fourteenthReview?.simulation??null,realFourteenthReviewOccurred:!!this.#fourteenthReview&&this.#fourteenthReview.simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CI",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCISnapshot(snap);return snap;}
}
export function validateStageCISnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CI")throw new Error("快照 stage 須為 CI");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourteenthCloseoutRecorded&&!snap.status.fourteenthRetentionReviewed)throw new Error("快照不一致：十四度週期收尾紀錄但未保存檢視");
 if(snap.status.fourteenthRetentionReviewed&&!snap.status.fourteenthDeliveryVerified)throw new Error("快照不一致：已十四度週期保存檢視但未交付驗證");
 // simulation metadata 一致性：檢視前 simulation:null 且真實檢視未發生；
 // 檢視後 simulation 須 boolean，真實檢視只在 simulation===false 時成立，
 // 夾具模擬（simulation:true）不得同時宣稱真實檢視已發生。
 if(snap.status.fourteenthRetentionReviewed){
  if(typeof snap.status.simulation!=="boolean")throw new Error("快照不一致：已保存檢視 simulation 須為布林");
  if(snap.status.realFourteenthReviewOccurred!==(snap.status.simulation===false))throw new Error("快照不一致：simulation 與 realFourteenthReviewOccurred 矛盾，夾具模擬不得冒充真實檢視");
 }else{
  if(snap.status.simulation!==null)throw new Error("快照不一致：未保存檢視 simulation 須為 null");
  if(snap.status.realFourteenthReviewOccurred!==false)throw new Error("快照不一致：未保存檢視 realFourteenthReviewOccurred 須為 false");
 }
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCHSnapshot({...snap,stage:"CH",status:{...snap.status,stage:"CH"}});
 return{...base,fourteenthRetentionReviewed:snap.status.fourteenthRetentionReviewed,fourteenthCloseoutRecorded:snap.status.fourteenthCloseoutRecorded,ledgerCount:snap.ledger?.length??0};}
