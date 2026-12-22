// 個人聖櫃階段 CK（2026-12-22）：十五度週期運轉檢視與確認書
// 里程碑原定義：全鏈至十五度週期運轉檢視與確認書（比照 CF 模式）。
// 前提差異：CJ #116 已合併，真實十四度交付／檢視／處置與十五度啟動未
// 發生，本模組落實十五度運轉檢視層，夾具模擬明標、真實啟動／運轉未發生
// 不宣稱。包覆 CJ：計畫唯讀（todayTaipei 同一次觀測不重算）、每週運轉只准
// 十五度啟動後且異常逐項不自動套用、檢視人類勾選三項且無待處置才收據、
// 檢視後才產確認書；simulation 一致性承接 CJ（夾具不得冒充真實）、單次
// now() 擷取 *At 與 *DateTaipei 同源、metadata-only，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
import { validateStageCJSnapshot, } from "./personal-vault-stage-cj.mjs";
import { taipeiDate } from "./personal-vault-stage-ci.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCK{
 #cj;#now;#ledger=[];#seq=0;#fifteenthRuns=0;#fifteenthReview=null;#fifteenthCertificate=null;
 constructor({stageCJ,now=()=>new Date()}={}){
  if(!stageCJ)throw new Error("須注入 PersonalVaultStageCJ");
  this.#cj=stageCJ;this.#now=now;
  // 全鏈透傳 CJ：原型方法/getter 與實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CK 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  // 批次方法沿用 CJ 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCK.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCJ)),...Object.getOwnPropertyNames(stageCJ)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCJ,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCJ),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCJ[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fifteenthOpsPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCJ[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fifteenthReviewed(){return this.#fifteenthReview!==null;}
 get fifteenthCertificateIssued(){return this.#fifteenthCertificate!==null;}
 // simulation 承接 CJ 處置：夾具啟動的運轉仍為夾具，不得升級冒充真實。
 #simulation(){const s=this.#cj.status?.();return s?.fourteenthDispositionSimulation??null;}
 #pending(){return typeof this.anomalyDrafts==="function"?this.anomalyDrafts().filter(d=>d.status==="pending").length:null;}
 fifteenthOpsPlan(opts={}){const p=this.#cj.fourteenthCloseoutExecutionPlan(opts);
  const pending=this.#pending()??p.pendingAnomalyDrafts??0;
  const simulation=this.#simulation();
  // todayTaipei 保留 CJ 計畫同一次觀測值，不重算：跨台北午夜時與到期
  // 判定同源，不回傳互相矛盾的欄位（承 CJ findings 教訓）。
  return{...p,stage:"CK",timezone:"Asia/Taipei",todayTaipei:p.todayTaipei,pendingAnomalyDrafts:pending,fifteenthWeeklyRuns:this.#fifteenthRuns,fifteenthReviewed:this.fifteenthReviewed,fifteenthCertificateIssued:this.fifteenthCertificateIssued,canRunFifteenthOps:!!p.fifteenthCycleStarted,canFifteenthReview:!!p.fifteenthCycleStarted&&this.#fifteenthRuns>0&&pending===0&&!this.fifteenthReviewed,canFifteenthCertificate:this.fifteenthReviewed&&!this.fifteenthCertificateIssued,simulation:p.simulation??null,fifteenthOpsSimulation:this.#fifteenthReview?.simulation??(this.#fifteenthRuns>0?simulation:null),realFifteenthCycleStartOccurred:!!p.fifteenthCycleStarted&&simulation===false,realFifteenthOpsOccurred:this.#fifteenthRuns>0&&simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#fifteenthCertificate?"十五度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.fifteenthReviewed?"人類產出十五度週期運轉確認書":p.fifteenthCycleStarted?(this.#fifteenthRuns===0?"十五度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":pending>0?"異常草稿待人類逐項處置（不自動套用）":"人類十五度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#cj.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 fifteenthWeeklyOps(actor,opts={}){if(!this.#cj.fifteenthCycleStarted)throw new Error("十五度週期未啟動，不可十五度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#fifteenthRuns++;
  const at=this.#now(); // 只擷取一次，ranAt 與 ranDateTaipei 同源
  const simulation=this.#simulation();
  const receipt={status:"fifteenth-weekly-ops",fifteenthRun:this.#fifteenthRuns,ranAt:at.toISOString(),ranDateTaipei:taipeiDate(at),timezone:"Asia/Taipei",notify:!!out.notify,pendingAnomalyDrafts:this.#pending()??0,simulation,evidenceMode:simulation?"fixture-simulation":"real",realOpsOccurred:simulation===false,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"fifteenth-weekly-ops",{result:receipt.notify?"notify":"quiet",fifteenthRun:this.#fifteenthRuns,simulation,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 fifteenthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("十五度週期運轉檢視只准人類（fail-closed）");
  if(this.#fifteenthReview)return{...clone(this.#fifteenthReview),idempotent:true};
  if(!this.#cj.fifteenthCycleStarted)throw new Error("十五度週期未啟動，不可檢視（fail-closed）");
  if(this.#fifteenthRuns===0)throw new Error("十五度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.#pending()??0;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  const at=this.#now(); // 只擷取一次，reviewedAt 與 reviewedDateTaipei 同源
  const simulation=this.#simulation();
  this.#fifteenthReview={status:"fifteenth-reviewed",reviewedAt:at.toISOString(),reviewedDateTaipei:taipeiDate(at),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],fifteenthWeeklyRuns:this.#fifteenthRuns,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realReviewOccurred:simulation===false,deleted:false,secretsTouched:false};
  this.#fifteenthReview.receiptHash=hashOf(this.#fifteenthReview);
  this.#log(actor,"fifteenth-ops-review",{result:"reviewed",simulation,receiptHash:this.#fifteenthReview.receiptHash});
  return clone(this.#fifteenthReview);}
 fifteenthCertificate(actor){if(!isHuman(actor))throw new Error("十五度週期確認書只准人類產出（fail-closed）");
  if(this.#fifteenthCertificate)return{...clone(this.#fifteenthCertificate),idempotent:true};
  if(!this.#fifteenthReview)throw new Error("十五度週期運轉檢視未完成，不可產確認書（fail-closed）");
  const at=this.#now(); // 只擷取一次，issuedAt 與 issuedDateTaipei 同源
  const simulation=this.#fifteenthReview.simulation;
  this.#fifteenthCertificate={status:"fifteenth-certificate-issued",issuedAt:at.toISOString(),issuedDateTaipei:taipeiDate(at),issuedBy:actor.id,fifteenthReviewHash:this.#fifteenthReview.receiptHash,fifteenthWeeklyRuns:this.#fifteenthRuns,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realCertificateOccurred:simulation===false,deleted:false,secretsTouched:false};
  this.#fifteenthCertificate.certificateHash=hashOf(this.#fifteenthCertificate);
  this.#log(actor,"fifteenth-certificate",{result:"issued",simulation,certificateHash:this.#fifteenthCertificate.certificateHash});
  return clone(this.#fifteenthCertificate);}
 status(){const a=this.#cj.status();const simulation=this.#simulation();
  return{...a,stage:"CK",fifteenthWeeklyRuns:this.#fifteenthRuns,fifteenthReviewed:this.fifteenthReviewed,fifteenthCertificateIssued:this.fifteenthCertificateIssued,fifteenthOpsSimulation:this.#fifteenthReview?.simulation??(this.#fifteenthRuns>0?simulation:null),realFifteenthCycleStartOccurred:!!a.fifteenthCycleStarted&&simulation===false,realFifteenthOpsOccurred:this.#fifteenthRuns>0&&simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CK",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCKSnapshot(snap);return snap;}
}
export function validateStageCKSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CK")throw new Error("快照 stage 須為 CK");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted","fifteenthReviewed","fifteenthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(!Number.isInteger(snap.status.fifteenthWeeklyRuns)||snap.status.fifteenthWeeklyRuns<0)throw new Error("快照 fifteenthWeeklyRuns 須為非負整數");
 if(snap.status.fifteenthCertificateIssued&&!snap.status.fifteenthReviewed)throw new Error("快照不一致：已產十五度週期確認書但未十五度週期檢視");
 if(snap.status.fifteenthReviewed&&!snap.status.fifteenthCycleStarted)throw new Error("快照不一致：已十五度週期檢視但十五度週期未啟動");
 if(snap.status.fifteenthReviewed&&snap.status.fifteenthWeeklyRuns===0)throw new Error("快照不一致：已十五度週期檢視但尚無每週運轉");
 if(snap.status.fifteenthWeeklyRuns>0&&!snap.status.fifteenthCycleStarted)throw new Error("快照不一致：十五度週期已有運轉但週期未啟動");
 // simulation 一致性承接 CJ：運轉 simulation 須與處置 simulation 相同，
 // 夾具運轉不得宣稱真實啟動／運轉已發生；未運轉時 simulation 須為 null。
 const ran=snap.status.fifteenthWeeklyRuns>0||snap.status.fifteenthReviewed;
 if(ran){
  if(typeof snap.status.fifteenthOpsSimulation!=="boolean")throw new Error("快照不一致：已運轉 fifteenthOpsSimulation 須為布林");
  if(snap.status.fifteenthOpsSimulation!==snap.status.fourteenthDispositionSimulation)throw new Error("快照不一致：運轉 simulation 與處置 simulation 不符，夾具不得升級冒充真實運轉");
  if(snap.status.realFifteenthOpsOccurred!==(snap.status.fifteenthOpsSimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthOpsOccurred 矛盾");
 }else{
  if(snap.status.fifteenthOpsSimulation!==null)throw new Error("快照不一致：未運轉 fifteenthOpsSimulation 須為 null");
  if(snap.status.realFifteenthOpsOccurred!==false)throw new Error("快照不一致：未運轉 realFifteenthOpsOccurred 須為 false");
 }
 if(snap.status.realFifteenthCycleStartOccurred!==(!!snap.status.fifteenthCycleStarted&&snap.status.fourteenthDispositionSimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthCycleStartOccurred 矛盾，夾具不得冒充真實啟動");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCJSnapshot({...snap,stage:"CJ",status:{...snap.status,stage:"CJ"}});
 return{...base,fifteenthWeeklyRuns:snap.status.fifteenthWeeklyRuns,fifteenthReviewed:snap.status.fifteenthReviewed,fifteenthCertificateIssued:snap.status.fifteenthCertificateIssued,ledgerCount:snap.ledger?.length??0};}
