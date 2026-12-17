// 個人聖櫃階段 BQ（2026-12-17）：觸發實跑與十度週期收尾處置執行
// BQ 計畫：任一觸發依 BP executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十度週期收尾處置與十一度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十一度週期運轉執行層（包覆 BP）：十一度週期計畫唯讀、十一度週期每週
// 運轉只准十一度週期啟動後、異常草稿逐項處置不自動套用、十一度週期檢視人類
// 逐項勾選且無待處置、檢視後才產十一度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
import { validateStageBPSnapshot } from "./personal-vault-stage-bp.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBQ{
 #bp;#now;#ledger=[];#seq=0;#eleventhRuns=0;#eleventhReview=null;#eleventhCertificate=null;
 constructor({stageBP,now=()=>new Date()}={}){
  if(!stageBP)throw new Error("須注入 PersonalVaultStageBP");
  this.#bp=stageBP;this.#now=now;
  // 全鏈透傳 BP：原型方法/getter 與 BP 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BQ 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBQ.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBP)),...Object.getOwnPropertyNames(stageBP)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBP,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBP),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBP[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.eleventhOpsPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBP[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get eleventhReviewed(){return this.#eleventhReview!==null;}
 get eleventhCertificateIssued(){return this.#eleventhCertificate!==null;}
 eleventhOpsPlan(opts={}){const p=this.#bp.tenthCloseoutExecutionPlan(opts);
  return{...p,stage:"BQ",eleventhWeeklyRuns:this.#eleventhRuns,eleventhReviewed:this.eleventhReviewed,eleventhCertificateIssued:this.eleventhCertificateIssued,canRunEleventhOps:!!p.eleventhCycleStarted,canEleventhReview:!!p.eleventhCycleStarted&&this.#eleventhRuns>0&&p.pendingAnomalyDrafts===0&&!this.eleventhReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#eleventhCertificate?"十一度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.eleventhReviewed?"人類產出十一度週期運轉確認書":p.eleventhCycleStarted?(this.#eleventhRuns===0?"十一度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類十一度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bp.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 eleventhWeeklyOps(actor,opts={}){if(!this.#bp.eleventhCycleStarted)throw new Error("十一度週期未啟動，不可十一度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#eleventhRuns++;
  const receipt={status:"eleventh-weekly-ops",eleventhRun:this.#eleventhRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"eleventh-weekly-ops",{result:receipt.notify?"notify":"quiet",eleventhRun:this.#eleventhRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 eleventhOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("十一度週期運轉檢視只准人類（fail-closed）");
  if(this.#eleventhReview)return{...clone(this.#eleventhReview),idempotent:true};
  if(!this.#bp.eleventhCycleStarted)throw new Error("十一度週期未啟動，不可檢視（fail-closed）");
  if(this.#eleventhRuns===0)throw new Error("十一度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#eleventhReview={status:"eleventh-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],eleventhWeeklyRuns:this.#eleventhRuns,deleted:false,secretsTouched:false};
  this.#eleventhReview.receiptHash=hashOf(this.#eleventhReview);
  this.#log(actor,"eleventh-ops-review",{result:"reviewed",receiptHash:this.#eleventhReview.receiptHash});
  return clone(this.#eleventhReview);}
 eleventhCertificate(actor){if(!isHuman(actor))throw new Error("十一度週期確認書只准人類產出（fail-closed）");
  if(this.#eleventhCertificate)return{...clone(this.#eleventhCertificate),idempotent:true};
  if(!this.#eleventhReview)throw new Error("十一度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#eleventhCertificate={status:"eleventh-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,eleventhReviewHash:this.#eleventhReview.receiptHash,eleventhWeeklyRuns:this.#eleventhRuns,deleted:false,secretsTouched:false};
  this.#eleventhCertificate.certificateHash=hashOf(this.#eleventhCertificate);
  this.#log(actor,"eleventh-certificate",{result:"issued",certificateHash:this.#eleventhCertificate.certificateHash});
  return clone(this.#eleventhCertificate);}
 status(){const a=this.#bp.status();return{...a,stage:"BQ",eleventhWeeklyRuns:this.#eleventhRuns,eleventhReviewed:this.eleventhReviewed,eleventhCertificateIssued:this.eleventhCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BQ",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBQSnapshot(snap);return snap;}
}
export function validateStageBQSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BQ")throw new Error("快照 stage 須為 BQ");
 for(const f of["tenthCycleStarted","tenthReviewed","tenthCertificateIssued","tenthSealed","tenthPackageExported","tenthDelivered","tenthDeliveryVerified","tenthRetentionReviewed","tenthCloseoutRecorded","tenthDispositionExecuted","tenthDisposalApproved","eleventhCycleStarted","eleventhReviewed","eleventhCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.eleventhCertificateIssued&&!snap.status.eleventhReviewed)throw new Error("快照不一致：已產十一度週期確認書但未十一度週期檢視");
 if(snap.status.eleventhReviewed&&!snap.status.eleventhCycleStarted)throw new Error("快照不一致：已十一度週期檢視但十一度週期未啟動");
 if(snap.status.eleventhCycleStarted&&!snap.status.tenthDispositionExecuted)throw new Error("快照不一致：十一度週期已啟動但十度週期處置未執行");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBPSnapshot({...snap,stage:"BP",status:{...snap.status,stage:"BP"}});
 return{...base,eleventhCycleStarted:snap.status.eleventhCycleStarted,eleventhReviewed:snap.status.eleventhReviewed,eleventhCertificateIssued:snap.status.eleventhCertificateIssued,ledgerCount:snap.ledger?.length??0};}
