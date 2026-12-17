// 個人聖櫃階段 BL（2026-12-17）：觸發實跑與九度週期收尾處置執行
// BL 計畫：任一觸發依 BK executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至九度週期收尾處置與十度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十度週期運轉執行層（包覆 BK）：十度週期計畫唯讀、十度週期每週
// 運轉只准十度週期啟動後、異常草稿逐項處置不自動套用、十度週期檢視人類
// 逐項勾選且無待處置、檢視後才產十度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
import { validateStageBKSnapshot } from "./personal-vault-stage-bk.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageBL{
 #bk;#now;#ledger=[];#seq=0;#tenthRuns=0;#tenthReview=null;#tenthCertificate=null;
 constructor({stageBK,now=()=>new Date()}={}){
  if(!stageBK)throw new Error("須注入 PersonalVaultStageBK");
  this.#bk=stageBK;this.#now=now;
  // 全鏈透傳 BK：原型方法/getter 與 BK 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 BL 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageBL.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBK)),...Object.getOwnPropertyNames(stageBK)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBK,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBK),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBK[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.tenthOpsPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBK[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get tenthReviewed(){return this.#tenthReview!==null;}
 get tenthCertificateIssued(){return this.#tenthCertificate!==null;}
 tenthOpsPlan(opts={}){const p=this.#bk.ninthCloseoutExecutionPlan(opts);
  return{...p,stage:"BL",tenthWeeklyRuns:this.#tenthRuns,tenthReviewed:this.tenthReviewed,tenthCertificateIssued:this.tenthCertificateIssued,canRunTenthOps:!!p.tenthCycleStarted,canTenthReview:!!p.tenthCycleStarted&&this.#tenthRuns>0&&p.pendingAnomalyDrafts===0&&!this.tenthReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#tenthCertificate?"十度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.tenthReviewed?"人類產出十度週期運轉確認書":p.tenthCycleStarted?(this.#tenthRuns===0?"十度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類十度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bk.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 tenthWeeklyOps(actor,opts={}){if(!this.#bk.tenthCycleStarted)throw new Error("十度週期未啟動，不可十度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#tenthRuns++;
  const receipt={status:"tenth-weekly-ops",tenthRun:this.#tenthRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"tenth-weekly-ops",{result:receipt.notify?"notify":"quiet",tenthRun:this.#tenthRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 tenthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("十度週期運轉檢視只准人類（fail-closed）");
  if(this.#tenthReview)return{...clone(this.#tenthReview),idempotent:true};
  if(!this.#bk.tenthCycleStarted)throw new Error("十度週期未啟動，不可檢視（fail-closed）");
  if(this.#tenthRuns===0)throw new Error("十度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#tenthReview={status:"tenth-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],tenthWeeklyRuns:this.#tenthRuns,deleted:false,secretsTouched:false};
  this.#tenthReview.receiptHash=hashOf(this.#tenthReview);
  this.#log(actor,"tenth-ops-review",{result:"reviewed",receiptHash:this.#tenthReview.receiptHash});
  return clone(this.#tenthReview);}
 tenthCertificate(actor){if(!isHuman(actor))throw new Error("十度週期確認書只准人類產出（fail-closed）");
  if(this.#tenthCertificate)return{...clone(this.#tenthCertificate),idempotent:true};
  if(!this.#tenthReview)throw new Error("十度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#tenthCertificate={status:"tenth-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,tenthReviewHash:this.#tenthReview.receiptHash,tenthWeeklyRuns:this.#tenthRuns,deleted:false,secretsTouched:false};
  this.#tenthCertificate.certificateHash=hashOf(this.#tenthCertificate);
  this.#log(actor,"tenth-certificate",{result:"issued",certificateHash:this.#tenthCertificate.certificateHash});
  return clone(this.#tenthCertificate);}
 status(){const a=this.#bk.status();return{...a,stage:"BL",tenthWeeklyRuns:this.#tenthRuns,tenthReviewed:this.tenthReviewed,tenthCertificateIssued:this.tenthCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"BL",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageBLSnapshot(snap);return snap;}
}
export function validateStageBLSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="BL")throw new Error("快照 stage 須為 BL");
 for(const f of["ninthCycleStarted","ninthReviewed","ninthCertificateIssued","ninthSealed","ninthPackageExported","ninthDelivered","ninthDeliveryVerified","ninthRetentionReviewed","ninthCloseoutRecorded","ninthDispositionExecuted","ninthDisposalApproved","tenthCycleStarted","tenthReviewed","tenthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.tenthCertificateIssued&&!snap.status.tenthReviewed)throw new Error("快照不一致：已產十度週期確認書但未十度週期檢視");
 if(snap.status.tenthReviewed&&!snap.status.tenthCycleStarted)throw new Error("快照不一致：已十度週期檢視但十度週期未啟動");
 if(snap.status.tenthCycleStarted&&!snap.status.ninthDispositionExecuted)throw new Error("快照不一致：十度週期已啟動但九度週期處置未執行");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBKSnapshot({...snap,stage:"BK",status:{...snap.status,stage:"BK"}});
 return{...base,tenthCycleStarted:snap.status.tenthCycleStarted,tenthReviewed:snap.status.tenthReviewed,tenthCertificateIssued:snap.status.tenthCertificateIssued,ledgerCount:snap.ledger?.length??0};}
