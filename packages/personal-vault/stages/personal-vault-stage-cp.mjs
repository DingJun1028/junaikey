// 個人聖櫃階段 CP（2026-12-25）：十六度週期運轉檢視與確認書
// 里程碑原定義：全鏈至十六度週期運轉檢視與確認書（比照 CK 模式）。
// 前提：CO 已合併（#135，2b69c53）；真實十五度處置與十六度啟動／運轉
// 皆未發生，夾具模擬明標不宣稱。包覆 CO：計畫唯讀（todayTaipei 同一次
// 觀測不重算）、每週運轉只准十六度啟動後且異常逐項只登記不自動套用、
// 檢視人類勾選三項且無待決處置才收據、檢視後才發確認書綁檢視雜湊；
// actor id 非空字串、單次 now() 同源、log 成功後才賦值、跨 wrapper
// WeakMap 共用帳本（承 CN／CO 教訓）、simulation 由處置承接不可升級、
// metadata-only、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
import { validateStageCOSnapshot, sharedIdentityOfStageCO, freezeStageCOOps } from "./personal-vault-stage-co.mjs";
import { taipeiDate } from "./personal-vault-stage-ci.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&typeof a.id==="string"&&a.id.trim().length>0;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const isCalendarDate=(v)=>{if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const[y,m,d]=v.split("-").map(Number);const t=new Date(0);t.setUTCFullYear(y,m-1,d);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
const isIsoAt=(v)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v)&&!Number.isNaN(Date.parse(v));
// 跨實例守衛（承 CN #132-1、CO #135-1）：以 CO 不透明身分為 key，同一
// 身分的替換 CO wrapper 上的 CP 共用運轉計數／檢視／確認書／帳本／seq。
const sharedByIdentity=new WeakMap();
const identityByCP=new WeakMap();
// 下一階段（CQ）以此不透明身分共用封印狀態：同一 CO 身分的替換 CP wrapper 對應同一身分。
export function sharedIdentityOfStageCP(cp){return identityByCP.get(cp)??null;}
// 共用狀態凍結（#148 follow-up Major）：檢視／確認書／封印後運轉凍結寫入
// 共用狀態，並原地守衛注入物件的運轉方法，保留的底層參考同受約束、
// 不可繞過 wrapper 凍結；同一物件多 predicate 任一成立即拒（fail-closed）。
const guardedOpsByTarget=new WeakMap();
export function guardWeeklyOpsInPlace(target,predicate,message,dedupeKey=null){
 let byName=guardedOpsByTarget.get(target);
 if(!byName){byName=new Map();guardedOpsByTarget.set(target,byName);}
 const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(target)??{}),...Object.getOwnPropertyNames(target)]);
 for(const name of names){
  if(name!=="weeklyOpsExecute"&&!name.endsWith("WeeklyOps"))continue;
  const existing=byName.get(name);
  if(existing){if(dedupeKey&&existing.keys.has(dedupeKey))continue;if(dedupeKey)existing.keys.add(dedupeKey);existing.predicates.add(predicate);continue;}
  const orig=target[name];if(typeof orig!=="function")continue;
  const entry={predicates:new Set([predicate]),keys:new Set(dedupeKey?[dedupeKey]:[])};byName.set(name,entry);
  Object.defineProperty(target,name,{value:(...a)=>{for(const p of entry.predicates)if(p())throw new Error(message);return orig.apply(target,a);},writable:true,configurable:true});
 }
}
export function guardedOpsPredicateCount(target,name){return guardedOpsByTarget.get(target)?.get(name)?.predicates.size??0;}
const coByIdentity=new WeakMap();
export function freezeStageCPOps(stageCP){const identity=sharedIdentityOfStageCP(stageCP)??stageCP;const shared=sharedByIdentity.get(identity);if(shared)shared.frozen=true;const co=coByIdentity.get(identity);if(co)freezeStageCOOps(co);}
export function isStageCPOpsFrozen(stageCP){const identity=sharedIdentityOfStageCP(stageCP)??stageCP;return sharedByIdentity.get(identity)?.frozen===true;}
export class PersonalVaultStageCP{
 #co;#now;#shared;
 get #ledger(){return this.#shared.ledger;}
 get #runs(){return this.#shared.runs;}
 set #runs(v){this.#shared.runs=v;}
 get #review(){return this.#shared.review;}
 set #review(v){this.#shared.review=v;}
 get #certificate(){return this.#shared.certificate;}
 set #certificate(v){this.#shared.certificate=v;}
 constructor({stageCO,now=()=>new Date()}={}){
  if(!stageCO)throw new Error("須注入 PersonalVaultStageCO");
  this.#co=stageCO;this.#now=now;
  const identity=sharedIdentityOfStageCO(stageCO)??stageCO;
  if(!sharedByIdentity.has(identity))sharedByIdentity.set(identity,{runs:0,review:null,certificate:null,frozen:false,ledger:[],seq:0});
  this.#shared=sharedByIdentity.get(identity);identityByCP.set(this,identity);coByIdentity.set(identity,stageCO);
  guardWeeklyOpsInPlace(stageCO,()=>this.#shared.frozen||this.#review||this.#certificate,"十六度週期檢視／確認書／封印後運轉凍結，保留的底層運轉不可再呼叫（fail-closed）",this.#shared);
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCP.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCO)),...Object.getOwnPropertyNames(stageCO)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCO,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCO),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCO[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.sixteenthOpsPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   const ops=name==="weeklyOpsExecute"||name.endsWith("WeeklyOps");
   this[name]=(...a)=>{if(ops&&(this.#shared.frozen||this.#review||this.#certificate))throw new Error("十六度週期檢視／確認書後運轉凍結，委派運轉不可再呼叫（fail-closed）");const at=readonly?null:this.#now();if(at)at.toISOString();const out=stageCO[name](...a);
    if(!readonly)this.#log(a[0],name,out?.idempotent===true?{result:"idempotent",idempotent:true}:{result:"ok"},at);return out;};
  }
 }
 #log(actor,action,detail={},at=null){const atIso=(at??this.#now()).toISOString();this.#ledger.push({seq:++this.#shared.seq,at:atIso,actorType:actor?.type??null,actorId:typeof actor?.id==="string"?actor.id:null,action,...detail});} // 時間戳先建、seq 後推進
 ledger(){return clone(this.#ledger);}
 mergedLedger(){const base=typeof this.#co.mergedLedger==="function"?this.#co.mergedLedger():this.#co.ledger();return[...base,...this.#ledger].map((e,i)=>({...clone(e),seq:i+1}));} // CN+CO+CP 合併帳本（CQ 快照用）
 get sixteenthReviewed(){return this.#review!==null;}
 get sixteenthCertificateIssued(){return this.#certificate!==null;}
 #simulation(){const s=this.#co.status?.();return s?.fifteenthDispositionSimulation??null;}
 #pending(){return typeof this.anomalyDrafts==="function"?this.anomalyDrafts().filter(d=>d.status==="pending").length:null;}
 sixteenthOpsPlan(opts={}){const p=this.#co.fifteenthCloseoutExecutionPlan(opts);
  const pending=this.#pending()??p.pendingAnomalyDrafts??0;
  const today=isCalendarDate(p.todayTaipei)?p.todayTaipei:taipeiDate(this.#now());
  const simulation=this.#review?.simulation??(this.#runs>0?this.#simulation():null);
  const canRun=!!p.sixteenthCycleStarted&&!this.#shared.frozen&&!this.sixteenthReviewed&&!this.sixteenthCertificateIssued,canReview=canRun&&this.#runs>0&&pending===0&&!this.sixteenthReviewed,canCertify=this.sixteenthReviewed&&!this.sixteenthCertificateIssued;
  return{...p,stage:"CP",timezone:"Asia/Taipei",todayTaipei:today,pendingAnomalyDrafts:pending,sixteenthWeeklyRuns:this.#runs,sixteenthReviewed:this.sixteenthReviewed,sixteenthCertificateIssued:this.sixteenthCertificateIssued,canRunWeeklyOps:canRun,canRunSixteenthOps:canRun,canReview,canSixteenthReview:canReview,canCertify,canSixteenthCertificate:canCertify,simulation:p.simulation??null,sixteenthOpsSimulation:simulation,realSixteenthCycleStartOccurred:!!p.realSixteenthCycleStartOccurred,realSixteenthOpsOccurred:this.#runs>0&&simulation===false,realSixteenthCertificateOccurred:!!this.#certificate&&this.#certificate.simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#certificate?"十六度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.#review?"人類產出十六度週期運轉確認書":p.sixteenthCycleStarted?(this.#runs===0?"十六度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":pending>0?"異常草稿待人類逐項處置（不自動套用）":"人類十六度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  const at=this.#now();at.toISOString();
  try{const out=this.#co.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase},at);return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)},at);throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 sixteenthWeeklyOps(actor,opts={}){if(this.#shared.frozen||this.#review||this.#certificate)throw new Error("十六度週期檢視／確認書後運轉計數凍結，不可再運轉（fail-closed）");if(!this.#co.sixteenthCycleStarted)throw new Error("十六度週期未啟動，不可十六度週期運轉（fail-closed）");
  const at=this.#now();at.toISOString(); // 時鐘先擷取驗證，失敗時底層未提交
  const out=this.weeklyOpsExecute(actor,opts);
  const simulation=this.#simulation();const run=this.#runs+1;
  const receipt={status:"sixteenth-weekly-ops",sixteenthRun:run,ranAt:at.toISOString(),ranDateTaipei:taipeiDate(at),timezone:"Asia/Taipei",notify:!!out.notify,pendingAnomalyDrafts:this.#pending()??0,simulation,evidenceMode:simulation?"fixture-simulation":"real",realOpsOccurred:simulation===false,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"sixteenth-weekly-ops",{result:receipt.notify?"notify":"quiet",sixteenthRun:run,simulation,receiptHash:receipt.receiptHash},at);
  this.#runs=run; // log 成功後才賦值
  return{...receipt,weekly:out};}
 sixteenthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("十六度週期運轉檢視只准人類（fail-closed）");
  if(this.#review){if(this.#review.simulation!==this.#simulation())throw new Error("十六度週期運轉檢視 simulation 不符，拒絕冪等（fail-closed）");return{...clone(this.#review),idempotent:true};}
  if(!this.#co.sixteenthCycleStarted)throw new Error("十六度週期未啟動，不可檢視（fail-closed）");
  if(this.#runs===0)throw new Error("十六度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.#pending()??0;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  const at=this.#now();
  const simulation=this.#simulation();
  const review={status:"sixteenth-reviewed",reviewedAt:at.toISOString(),reviewedDateTaipei:taipeiDate(at),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],sixteenthWeeklyRuns:this.#runs,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realReviewOccurred:simulation===false,deleted:false,secretsTouched:false};
  review.receiptHash=hashOf(review);
  this.#log(actor,"sixteenth-ops-review",{result:"reviewed",simulation,receiptHash:review.receiptHash},at);
  this.#shared.frozen=true;freezeStageCOOps(this.#co);this.#review=review;
  return clone(review);}
 sixteenthCertificate(actor){if(!isHuman(actor))throw new Error("十六度週期確認書只准人類產出（fail-closed）");
  if(this.#certificate)return{...clone(this.#certificate),idempotent:true};
  if(!this.#review)throw new Error("十六度週期運轉檢視未完成，不可產確認書（fail-closed）");
  const at=this.#now();
  const simulation=this.#review.simulation;
  const certificate={status:"sixteenth-certificate-issued",issuedAt:at.toISOString(),issuedDateTaipei:taipeiDate(at),issuedBy:actor.id,sixteenthReviewHash:this.#review.receiptHash,sixteenthWeeklyRuns:this.#runs,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realCertificateOccurred:simulation===false,deleted:false,secretsTouched:false};
  certificate.certificateHash=hashOf(certificate);
  this.#log(actor,"sixteenth-certificate",{result:"issued",simulation,certificateHash:certificate.certificateHash},at);
  this.#shared.frozen=true;freezeStageCOOps(this.#co);this.#certificate=certificate;
  return clone(certificate);}
 status(){const a=this.#co.status();const simulation=this.#review?.simulation??(this.#runs>0?this.#simulation():null);
  return{...a,stage:"CP",sixteenthWeeklyRuns:this.#runs,sixteenthReviewed:this.sixteenthReviewed,sixteenthCertificateIssued:this.sixteenthCertificateIssued,sixteenthOpsSimulation:simulation,realSixteenthOpsOccurred:this.#runs>0&&simulation===false,realSixteenthCertificateOccurred:!!this.#certificate&&this.#certificate.simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const base=typeof this.#co.mergedLedger==="function"?this.#co.mergedLedger():this.#co.ledger();const merged=[...base,...this.#ledger].map((e,i)=>({...clone(e),seq:i+1}));const status={...this.status(),ledgerCount:merged.length};const snap={stage:"CP",exportedAt:this.#now().toISOString(),status,ledger:merged,statusHash:hashOf(status),secretsTouched:false};validateStageCPSnapshot(snap);return snap;}
}
export function validateStageCPSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CP")throw new Error("快照 stage 須為 CP");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted","fifteenthReviewed","fifteenthCertificateIssued","fifteenthSealed","fifteenthPackageExported","fifteenthDelivered","fifteenthDeliveryVerified","fifteenthRetentionReviewed","fifteenthCloseoutRecorded","fifteenthDisposalProposed","fifteenthDispositionExecuted","fifteenthDisposalApproved","sixteenthCycleStarted","sixteenthReviewed","sixteenthCertificateIssued"])if(typeof snap.status?.[f]!== "boolean")throw new Error(`快照 ${f} 須為布林`);
 if(!Number.isInteger(snap.status.sixteenthWeeklyRuns)||snap.status.sixteenthWeeklyRuns<0)throw new Error("快照 sixteenthWeeklyRuns 須為非負整數");
 if(snap.status.sixteenthCertificateIssued&&!snap.status.sixteenthReviewed)throw new Error("快照不一致：已產十六度週期確認書但未十六度週期檢視");
 if(snap.status.sixteenthReviewed&&!snap.status.sixteenthCycleStarted)throw new Error("快照不一致：已十六度週期檢視但十六度週期未啟動");
 if(snap.status.sixteenthReviewed&&snap.status.sixteenthWeeklyRuns===0)throw new Error("快照不一致：已十六度週期檢視但尚無每週運轉");
 if(snap.status.sixteenthWeeklyRuns>0&&!snap.status.sixteenthCycleStarted)throw new Error("快照不一致：十六度週期已有運轉但週期未啟動");
 const ran=snap.status.sixteenthWeeklyRuns>0||snap.status.sixteenthReviewed;
 if(ran){
  if(typeof snap.status.sixteenthOpsSimulation!=="boolean")throw new Error("快照不一致：已運轉 sixteenthOpsSimulation 須為布林");
  if(snap.status.sixteenthOpsSimulation!==snap.status.fifteenthDispositionSimulation)throw new Error("快照不一致：運轉 simulation 與處置 simulation 不符，夾具不得升級冒充真實運轉");
  if(snap.status.realSixteenthOpsOccurred!==(snap.status.sixteenthOpsSimulation===false))throw new Error("快照不一致：simulation 與 realSixteenthOpsOccurred 矛盾");
 }else{
  if(snap.status.sixteenthOpsSimulation!==null)throw new Error("快照不一致：未運轉 sixteenthOpsSimulation 須為 null");
  if(snap.status.realSixteenthOpsOccurred!==false)throw new Error("快照不一致：未運轉 realSixteenthOpsOccurred 須為 false");
 }
 if(snap.status.sixteenthCertificateIssued){
  if(snap.status.realSixteenthCertificateOccurred!==(snap.status.sixteenthOpsSimulation===false))throw new Error("快照不一致：simulation 與 realSixteenthCertificateOccurred 矛盾，夾具不得冒充真實確認書");
 }else if(snap.status.realSixteenthCertificateOccurred!==false)throw new Error("快照不一致：未發確認書 realSixteenthCertificateOccurred 須為 false");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 if(typeof snap.statusHash!=="string"||snap.statusHash!==hashOf(snap.status))throw new Error("快照不一致：statusHash 與 status 不符（fail-closed）");
 if(!Array.isArray(snap.ledger))throw new Error("快照不一致：ledger 須為陣列（fail-closed）");
 if(snap.status.ledgerCount!==snap.ledger.length)throw new Error("快照不一致：ledgerCount 與 ledger 長度不符（fail-closed）");
 snap.ledger.forEach((e,i)=>{if(e?.seq!==i+1)throw new Error("快照不一致：ledger seq 須連續遞增（fail-closed）");});
 const opsEntries=snap.ledger.filter(e=>e?.action==="sixteenth-weekly-ops");
 if(opsEntries.length!==snap.status.sixteenthWeeklyRuns)throw new Error("快照不一致：十六度運轉帳本條目數與運轉計數不符（fail-closed）");
 for(const e of opsEntries){if(e.simulation!==snap.status.sixteenthOpsSimulation||!isIsoAt(e.at))throw new Error("快照不一致：帳本運轉 simulation／ISO when 不符（fail-closed）");}
 const checkEntries=(action,flag,label)=>{const entries=snap.ledger.filter(e=>e?.action===action);
  if(flag){if(entries.length!==1)throw new Error(`快照不一致：已${label}帳本條目須恰一筆 who/when（fail-closed）`);
   for(const e of entries){if(e.simulation!==snap.status.sixteenthOpsSimulation)throw new Error(`快照不一致：帳本${label} simulation 與 status 不符（fail-closed）`);if(e.actorType!=="human"||typeof e.actorId!=="string"||!e.actorId.trim()||!isIsoAt(e.at))throw new Error(`快照不一致：帳本${label}條目須人類 who 與有效 ISO when（fail-closed）`);}}
  else if(entries.length)throw new Error(`快照不一致：未${label}但帳本有條目（fail-closed）`);};
 checkEntries("sixteenth-ops-review",snap.status.sixteenthReviewed,"檢視");
 checkEntries("sixteenth-certificate",snap.status.sixteenthCertificateIssued,"確認書");
 const coStatus={...snap.status,stage:"CO"};
 const base=validateStageCOSnapshot({...snap,stage:"CO",status:coStatus,statusHash:hashOf(coStatus)});
 return{...base,sixteenthWeeklyRuns:snap.status.sixteenthWeeklyRuns,sixteenthReviewed:snap.status.sixteenthReviewed,sixteenthCertificateIssued:snap.status.sixteenthCertificateIssued,ledgerCount:snap.ledger.length};}
