// 個人聖櫃階段 CF（2026-12-18）：觸發實跑與十三度週期收尾處置執行
// CF 計畫：任一觸發依 CE executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十三度週期收尾處置與十四度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十四度週期運轉執行層（包覆 CE）：十四度週期計畫唯讀、十四度週期每週
// 運轉只准十四度週期啟動後、異常草稿逐項處置不自動套用、十四度週期檢視人類
// 逐項勾選且無待處置、檢視後才產十四度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
import { validateStageCESnapshot } from "./personal-vault-stage-ce.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCF{
 #ce;#now;#ledger=[];#seq=0;#fourteenthRuns=0;#fourteenthReview=null;#fourteenthCertificate=null;
 constructor({stageCE,now=()=>new Date()}={}){
  if(!stageCE)throw new Error("須注入 PersonalVaultStageCE");
  this.#ce=stageCE;this.#now=now;
  // 全鏈透傳 CE：原型方法/getter 與 CD 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CF 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCF.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCE)),...Object.getOwnPropertyNames(stageCE)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCE,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCE),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCE[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fourteenthOpsPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCE[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fourteenthReviewed(){return this.#fourteenthReview!==null;}
 get fourteenthCertificateIssued(){return this.#fourteenthCertificate!==null;}
 fourteenthOpsPlan(opts={}){const p=this.#ce.thirteenthCloseoutExecutionPlan(opts);
  return{...p,stage:"CF",fourteenthWeeklyRuns:this.#fourteenthRuns,fourteenthReviewed:this.fourteenthReviewed,fourteenthCertificateIssued:this.fourteenthCertificateIssued,canRunFourteenthOps:!!p.fourteenthCycleStarted,canFourteenthReview:!!p.fourteenthCycleStarted&&this.#fourteenthRuns>0&&p.pendingAnomalyDrafts===0&&!this.fourteenthReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#fourteenthCertificate?"十四度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.fourteenthReviewed?"人類產出十四度週期運轉確認書":p.fourteenthCycleStarted?(this.#fourteenthRuns===0?"十四度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類十四度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ce.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 fourteenthWeeklyOps(actor,opts={}){if(!this.#ce.fourteenthCycleStarted)throw new Error("十四度週期未啟動，不可十四度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#fourteenthRuns++;
  const receipt={status:"fourteenth-weekly-ops",fourteenthRun:this.#fourteenthRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"fourteenth-weekly-ops",{result:receipt.notify?"notify":"quiet",fourteenthRun:this.#fourteenthRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 fourteenthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("十四度週期運轉檢視只准人類（fail-closed）");
  if(this.#fourteenthReview)return{...clone(this.#fourteenthReview),idempotent:true};
  if(!this.#ce.fourteenthCycleStarted)throw new Error("十四度週期未啟動，不可檢視（fail-closed）");
  if(this.#fourteenthRuns===0)throw new Error("十四度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#fourteenthReview={status:"fourteenth-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],fourteenthWeeklyRuns:this.#fourteenthRuns,deleted:false,secretsTouched:false};
  this.#fourteenthReview.receiptHash=hashOf(this.#fourteenthReview);
  this.#log(actor,"fourteenth-ops-review",{result:"reviewed",receiptHash:this.#fourteenthReview.receiptHash});
  return clone(this.#fourteenthReview);}
 fourteenthCertificate(actor){if(!isHuman(actor))throw new Error("十四度週期確認書只准人類產出（fail-closed）");
  if(this.#fourteenthCertificate)return{...clone(this.#fourteenthCertificate),idempotent:true};
  if(!this.#fourteenthReview)throw new Error("十四度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#fourteenthCertificate={status:"fourteenth-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,fourteenthReviewHash:this.#fourteenthReview.receiptHash,fourteenthWeeklyRuns:this.#fourteenthRuns,deleted:false,secretsTouched:false};
  this.#fourteenthCertificate.certificateHash=hashOf(this.#fourteenthCertificate);
  this.#log(actor,"fourteenth-certificate",{result:"issued",certificateHash:this.#fourteenthCertificate.certificateHash});
  return clone(this.#fourteenthCertificate);}
 status(){const a=this.#ce.status();return{...a,stage:"CF",fourteenthWeeklyRuns:this.#fourteenthRuns,fourteenthReviewed:this.fourteenthReviewed,fourteenthCertificateIssued:this.fourteenthCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CF",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCFSnapshot(snap);return snap;}
}
export function validateStageCFSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CF")throw new Error("快照 stage 須為 CF");
 for(const f of["thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fourteenthCertificateIssued&&!snap.status.fourteenthReviewed)throw new Error("快照不一致：已產十四度週期確認書但未十四度週期檢視");
 if(snap.status.fourteenthReviewed&&!snap.status.fourteenthCycleStarted)throw new Error("快照不一致：已十四度週期檢視但十四度週期未啟動");
 if(snap.status.fourteenthCycleStarted&&!snap.status.thirteenthDispositionExecuted)throw new Error("快照不一致：十四度週期已啟動但十三度週期處置未執行");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCESnapshot({...snap,stage:"CE",status:{...snap.status,stage:"CE"}});
 return{...base,fourteenthCycleStarted:snap.status.fourteenthCycleStarted,fourteenthReviewed:snap.status.fourteenthReviewed,fourteenthCertificateIssued:snap.status.fourteenthCertificateIssued,ledgerCount:snap.ledger?.length??0};}
