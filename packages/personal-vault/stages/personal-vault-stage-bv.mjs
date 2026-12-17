// 個人聖櫃階段 BV（2026-12-18）：觸發實跑與十一度週期收尾處置執行
// BV 計畫：任一觸發依 BU executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十一度週期收尾處置與十二度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十二度週期運轉執行層（包覆 BU）：十二度週期計畫唯讀、十二度週期每週
// 運轉只准十二度週期啟動後、異常草稿逐項處置不自動套用、十二度週期檢視人類
// 逐項勾選且無待處置、檢視後才產十二度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
import { validateStageBUSnapshot } from "./personal-vault-stage-bu.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBV{
 #bu;#now;#ledger=[];#seq=0;#twelfthRuns=0;#twelfthReview=null;#twelfthCertificate=null;
 constructor({stageBU,now=()=>new Date()}={}){
  if(!stageBU)throw new Error("須注入 PersonalVaultStageBU");
  this.#bu=stageBU;this.#now=now;
  // 全鏈透傳 BU：原型方法/getter 與 BU 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BV 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBV.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBU)),...Object.getOwnPropertyNames(stageBU)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBU,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBU),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBU[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.twelfthOpsPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBU[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get twelfthReviewed(){return this.#twelfthReview!==null;}
 get twelfthCertificateIssued(){return this.#twelfthCertificate!==null;}
 twelfthOpsPlan(opts={}){const p=this.#bu.eleventhCloseoutExecutionPlan(opts);
  return{...p,stage:"BV",twelfthWeeklyRuns:this.#twelfthRuns,twelfthReviewed:this.twelfthReviewed,twelfthCertificateIssued:this.twelfthCertificateIssued,canRunTwelfthOps:!!p.twelfthCycleStarted,canTwelfthReview:!!p.twelfthCycleStarted&&this.#twelfthRuns>0&&p.pendingAnomalyDrafts===0&&!this.twelfthReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#twelfthCertificate?"十二度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.twelfthReviewed?"人類產出十二度週期運轉確認書":p.twelfthCycleStarted?(this.#twelfthRuns===0?"十二度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類十二度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bu.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 twelfthWeeklyOps(actor,opts={}){if(!this.#bu.twelfthCycleStarted)throw new Error("十二度週期未啟動，不可十二度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#twelfthRuns++;
  const receipt={status:"twelfth-weekly-ops",twelfthRun:this.#twelfthRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"twelfth-weekly-ops",{result:receipt.notify?"notify":"quiet",twelfthRun:this.#twelfthRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 twelfthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("十二度週期運轉檢視只准人類（fail-closed）");
  if(this.#twelfthReview)return{...clone(this.#twelfthReview),idempotent:true};
  if(!this.#bu.twelfthCycleStarted)throw new Error("十二度週期未啟動，不可檢視（fail-closed）");
  if(this.#twelfthRuns===0)throw new Error("十二度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#twelfthReview={status:"twelfth-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],twelfthWeeklyRuns:this.#twelfthRuns,deleted:false,secretsTouched:false};
  this.#twelfthReview.receiptHash=hashOf(this.#twelfthReview);
  this.#log(actor,"twelfth-ops-review",{result:"reviewed",receiptHash:this.#twelfthReview.receiptHash});
  return clone(this.#twelfthReview);}
 twelfthCertificate(actor){if(!isHuman(actor))throw new Error("十二度週期確認書只准人類產出（fail-closed）");
  if(this.#twelfthCertificate)return{...clone(this.#twelfthCertificate),idempotent:true};
  if(!this.#twelfthReview)throw new Error("十二度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#twelfthCertificate={status:"twelfth-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,twelfthReviewHash:this.#twelfthReview.receiptHash,twelfthWeeklyRuns:this.#twelfthRuns,deleted:false,secretsTouched:false};
  this.#twelfthCertificate.certificateHash=hashOf(this.#twelfthCertificate);
  this.#log(actor,"twelfth-certificate",{result:"issued",certificateHash:this.#twelfthCertificate.certificateHash});
  return clone(this.#twelfthCertificate);}
 status(){const a=this.#bu.status();return{...a,stage:"BV",twelfthWeeklyRuns:this.#twelfthRuns,twelfthReviewed:this.twelfthReviewed,twelfthCertificateIssued:this.twelfthCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BV",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBVSnapshot(snap);return snap;}
}
export function validateStageBVSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BV")throw new Error("快照 stage 須為 BV");
 for(const f of["eleventhCycleStarted","eleventhReviewed","eleventhCertificateIssued","eleventhSealed","eleventhPackageExported","eleventhDelivered","eleventhDeliveryVerified","eleventhRetentionReviewed","eleventhCloseoutRecorded","eleventhDispositionExecuted","eleventhDisposalApproved","twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.twelfthCertificateIssued&&!snap.status.twelfthReviewed)throw new Error("快照不一致：已產十二度週期確認書但未十二度週期檢視");
 if(snap.status.twelfthReviewed&&!snap.status.twelfthCycleStarted)throw new Error("快照不一致：已十二度週期檢視但十二度週期未啟動");
 if(snap.status.twelfthCycleStarted&&!snap.status.eleventhDispositionExecuted)throw new Error("快照不一致：十二度週期已啟動但十一度週期處置未執行");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBUSnapshot({...snap,stage:"BU",status:{...snap.status,stage:"BU"}});
 return{...base,twelfthCycleStarted:snap.status.twelfthCycleStarted,twelfthReviewed:snap.status.twelfthReviewed,twelfthCertificateIssued:snap.status.twelfthCertificateIssued,ledgerCount:snap.ledger?.length??0};}
