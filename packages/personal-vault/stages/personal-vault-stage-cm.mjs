// 個人聖櫃階段 CM（2026-12-22）：十五度週期存證交付與驗證
// 里程碑原定義：全鏈至十五度週期存證交付與驗證（比照 CH 模式）。
// 前提：CL 同步 PR #125 修復合併由主線執行，本模組包覆本機 CL 介面
// （fifteenthArchivePlan／exportFifteenthEvidencePackage／status），
// 真實十五度啟動／運轉／封印／匯出／交付未發生，夾具模擬明標不宣稱。
// 交付計畫唯讀（todayTaipei 同一次觀測不重算）、人類登記目的地只登記
// 名稱不自動外送、雜湊驗證後才確認、交付後 90 天保存檢視台北錨定；
// actor id 須非空字串（承 CL finding 教訓）、單次 now() 同源、
// log 成功後才賦值（承 CL finding）、metadata-only、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCLSnapshot } from "./personal-vault-stage-cl.mjs";
import { taipeiDate } from "./personal-vault-stage-ci.mjs";
import { addCalendarDays } from "./personal-vault-stage-ch.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&typeof a.id==="string"&&a.id.trim().length>0;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
// 疑似密鑰值樣式（同 personal-vault.mjs FORBIDDEN_VALUE）：destinationRef 只登記名稱，命中即拒不留存。
const FORBIDDEN_VALUE=/(sb_secret_|sbp_|ghp_|github_pat_|sk-[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;
const isCalendarDate=(v)=>{if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const[y,m,d]=v.split("-").map(Number);const t=new Date(0);t.setUTCFullYear(y,m-1,d);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
export class PersonalVaultStageCM{
 #cl;#now;#ledger=[];#seq=0;#fifteenthDelivery=null;#fifteenthVerified=null;
 constructor({stageCL,now=()=>new Date()}={}){
  if(!stageCL)throw new Error("須注入 PersonalVaultStageCL");
  this.#cl=stageCL;this.#now=now;
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCM.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCL)),...Object.getOwnPropertyNames(stageCL)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCL,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCL),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCL[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fifteenthDeliveryPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCL[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:typeof actor?.id==="string"?actor.id:null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fifteenthDelivered(){return this.#fifteenthDelivery!==null;}
 get fifteenthDeliveryVerified(){return this.#fifteenthVerified!==null;}
 #simulation(){return this.#fifteenthDelivery?.simulation??this.#cl.status?.()?.fifteenthArchiveSimulation??null;}
 fifteenthDeliveryPlan(opts={}){const p=this.#cl.fifteenthArchivePlan(opts);
  const simulation=this.#simulation();
  return{...p,stage:"CM",timezone:"Asia/Taipei",todayTaipei:p.todayTaipei,fifteenthDelivered:this.fifteenthDelivered,fifteenthDeliveryVerified:this.fifteenthDeliveryVerified,fifteenthRetentionReviewDue:this.#fifteenthDelivery?.retentionReviewDue??null,canDeliverFifteenth:!!p.fifteenthPackageExported&&!this.fifteenthDelivered,canVerifyFifteenthDelivery:this.fifteenthDelivered&&!this.fifteenthDeliveryVerified,fifteenthDeliverySimulation:this.fifteenthDelivered?simulation:null,realFifteenthDeliveryOccurred:this.fifteenthDelivered&&simulation===false,realFifteenthDeliveryVerifiedOccurred:this.fifteenthDeliveryVerified&&simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.fifteenthDeliveryVerified?"十五度週期存證已交付驗證（90 天保存檢視）":this.fifteenthDelivered?"驗證十五度週期存證交付雜湊":p.fifteenthPackageExported?"登記十五度週期存證交付目的地":p.next};}
 fifteenthArchivePlan(opts={}){return this.fifteenthDeliveryPlan(opts);}
 fifteenthOpsPlan(opts={}){return this.fifteenthDeliveryPlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#cl.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 deliverFifteenthEvidence(actor,{destinationRef}={}){if(!isHuman(actor))throw new Error("十五度週期存證交付登記只准人類（fail-closed）");
  if(typeof destinationRef!=="string"||!destinationRef.trim())throw new Error("交付目的地名稱必填（只登記名稱，不收密鑰值）");
  if(FORBIDDEN_VALUE.test(destinationRef))throw new Error("交付目的地疑似密鑰值，拒絕登記（只登記名稱，fail-closed）");
  if(this.#fifteenthDelivery)return{...clone(this.#fifteenthDelivery),idempotent:true};
  const st=this.#cl.status();
  if(!st.fifteenthCycleStarted)throw new Error("十五度週期未啟動，不可登記交付（fail-closed）");
  if(!st.fifteenthReviewed)throw new Error("十五度週期運轉檢視未完成，不可登記交付（fail-closed）");
  if(!st.fifteenthCertificateIssued)throw new Error("十五度週期確認書未產出，不可登記交付（fail-closed）");
  if(!st.fifteenthSealed)throw new Error("十五度週期存證未封印，不可登記交付（fail-closed）");
  if(!st.fifteenthPackageExported)throw new Error("十五度週期存證包未匯出，不可登記交付（fail-closed）");
  const pkg=this.#cl.exportFifteenthEvidencePackage(actor);
  const simulation=pkg.simulation??st.fifteenthArchiveSimulation??null;
  const at=this.#now(); // 只擷取一次，deliveredAt／deliveredDateTaipei／保存檢視到期同源
  const deliveredDateTaipei=taipeiDate(at);
  const delivery={status:"fifteenth-delivered-registered",deliveredAt:at.toISOString(),deliveredDateTaipei,deliveredBy:actor.id,destinationRef:destinationRef.trim(),packageHash:pkg.packageHash,archiveHash:pkg.archiveHash,sealHash:pkg.sealHash,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realDeliveryOccurred:simulation===false,applied:false,sent:false,autoSent:false,retentionReviewDue:addCalendarDays(deliveredDateTaipei,90),deleted:false,secretsTouched:false};
  delivery.deliveryHash=hashOf(delivery);
  this.#log(actor,"deliver-fifteenth-evidence",{result:"registered",simulation,deliveryHash:delivery.deliveryHash,retentionReviewDue:delivery.retentionReviewDue});
  this.#fifteenthDelivery=delivery; // log 成功後才賦值
  return clone(delivery);}
 verifyFifteenthDelivery(actor,{packageHash}={}){if(!isHuman(actor))throw new Error("十五度週期存證交付驗證只准人類（fail-closed）");
  if(!this.#fifteenthDelivery)throw new Error("十五度週期存證尚未交付，不可驗證（fail-closed）");
  if(packageHash!==this.#fifteenthDelivery.packageHash)throw new Error("存證包雜湊與交付登記不符，拒絕驗證（fail-closed）");
  if(this.#fifteenthVerified)return{...clone(this.#fifteenthVerified),idempotent:true};
  const simulation=this.#fifteenthDelivery.simulation;
  const at=this.#now();
  const verified={status:"fifteenth-delivery-verified",verifiedAt:at.toISOString(),verifiedDateTaipei:taipeiDate(at),verifiedBy:actor.id,packageHash,deliveryHash:this.#fifteenthDelivery.deliveryHash,retentionReviewDue:this.#fifteenthDelivery.retentionReviewDue,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realDeliveryVerifiedOccurred:simulation===false,deleted:false,secretsTouched:false};
  verified.verificationHash=hashOf(verified);
  this.#log(actor,"verify-fifteenth-delivery",{result:"verified",simulation,verificationHash:verified.verificationHash});
  this.#fifteenthVerified=verified;
  return clone(verified);}
 fifteenthRetentionPlan(){if(!this.#fifteenthDelivery)return{status:"not-delivered",intervalDays:90,autoDelete:false,secretsTouched:false,next:"十五度週期存證交付後排 90 天保存檢視"};
  return{status:this.#fifteenthVerified?"active":"pending-verification",reviewDue:this.#fifteenthDelivery.retentionReviewDue,intervalDays:90,autoDelete:false,secretsTouched:false,next:"到期由人類檢視保存／續存，不自動刪除"};}
 status(){const a=this.#cl.status();const simulation=this.fifteenthDelivered?this.#fifteenthDelivery.simulation:null;
  return{...a,stage:"CM",fifteenthDelivered:this.fifteenthDelivered,fifteenthDeliveryVerified:this.fifteenthDeliveryVerified,fifteenthRetentionReviewDue:this.#fifteenthDelivery?.retentionReviewDue??null,fifteenthDeliverySimulation:simulation,realFifteenthDeliveryOccurred:this.fifteenthDelivered&&simulation===false,realFifteenthDeliveryVerifiedOccurred:this.fifteenthDeliveryVerified&&simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CM",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCMSnapshot(snap);return snap;}
}
export function validateStageCMSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CM")throw new Error("快照 stage 須為 CM");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted","fifteenthReviewed","fifteenthCertificateIssued","fifteenthSealed","fifteenthPackageExported","fifteenthDelivered","fifteenthDeliveryVerified"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fifteenthDeliveryVerified&&!snap.status.fifteenthDelivered)throw new Error("快照不一致：已驗證十五度週期交付但未交付");
 if(snap.status.fifteenthDelivered&&!snap.status.fifteenthPackageExported)throw new Error("快照不一致：已交付十五度週期存證但未匯出");
 if(snap.status.fifteenthDelivered&&!snap.status.fifteenthSealed)throw new Error("快照不一致：已交付十五度週期存證但未封印");
 if(snap.status.fifteenthDelivered&&!snap.status.fifteenthCertificateIssued)throw new Error("快照不一致：已交付十五度週期存證但未產確認書");
 if(snap.status.fifteenthDelivered&&!snap.status.fifteenthReviewed)throw new Error("快照不一致：已交付十五度週期存證但未檢視");
 if(snap.status.fifteenthDelivered&&!snap.status.fifteenthCycleStarted)throw new Error("快照不一致：已交付十五度週期存證但週期未啟動");
 if(snap.status.fifteenthDelivered){
  if(typeof snap.status.fifteenthDeliverySimulation!=="boolean")throw new Error("快照不一致：已交付 fifteenthDeliverySimulation 須為布林");
  if(snap.status.fifteenthDeliverySimulation!==snap.status.fifteenthArchiveSimulation)throw new Error("快照不一致：交付 simulation 與封存 simulation 不符，夾具不得升級冒充真實交付");
  if(snap.status.realFifteenthDeliveryOccurred!==(snap.status.fifteenthDeliverySimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthDeliveryOccurred 矛盾，夾具不得冒充真實交付");
  if(snap.status.realFifteenthDeliveryVerifiedOccurred!==(snap.status.fifteenthDeliveryVerified&&snap.status.fifteenthDeliverySimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthDeliveryVerifiedOccurred 矛盾，夾具不得冒充真實驗證");
  if(!isCalendarDate(snap.status.fifteenthRetentionReviewDue))throw new Error("快照不一致：已交付 fifteenthRetentionReviewDue 須為有效日曆日期 YYYY-MM-DD");
 }else{
  if(snap.status.fifteenthDeliverySimulation!==null)throw new Error("快照不一致：未交付 fifteenthDeliverySimulation 須為 null");
  if(snap.status.realFifteenthDeliveryOccurred!==false)throw new Error("快照不一致：未交付 realFifteenthDeliveryOccurred 須為 false");
  if(snap.status.realFifteenthDeliveryVerifiedOccurred!==false)throw new Error("快照不一致：未交付 realFifteenthDeliveryVerifiedOccurred 須為 false");
  if(snap.status.fifteenthRetentionReviewDue!==null)throw new Error("快照不一致：未交付 fifteenthRetentionReviewDue 須為 null");
 }
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCLSnapshot({...snap,stage:"CL",status:{...snap.status,stage:"CL"}});
 return{...base,fifteenthDelivered:snap.status.fifteenthDelivered,fifteenthDeliveryVerified:snap.status.fifteenthDeliveryVerified,ledgerCount:snap.ledger?.length??0};}
