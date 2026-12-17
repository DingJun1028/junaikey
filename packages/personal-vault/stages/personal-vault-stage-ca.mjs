// 個人聖櫃階段 CA（2026-12-18）：觸發實跑與十二度週期收尾處置執行
// CA 計畫：任一觸發依 BZ executeStep 逐步執行；2026-12-21 健康首次交叉
// 比對；過門開同步 PR、合併逐項核准，人類 confirmActivation 勾選啟動；
// 全鏈至十二度週期收尾處置與十三度週期啟動；未觸發維持 waiting-triggers，不開 PR。
// 本模組是十三度週期運轉執行層（包覆 BZ）：十三度週期計畫唯讀、十三度週期每週
// 運轉只准十三度週期啟動後、異常草稿逐項處置不自動套用、十三度週期檢視人類
// 逐項勾選且無待處置、檢視後才產十三度週期運轉確認書，不假造完成、不收
// 密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";
import { validateStageBZSnapshot } from "./personal-vault-stage-bz.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&!!a.id;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCA{
 #bz;#now;#ledger=[];#seq=0;#thirteenthRuns=0;#thirteenthReview=null;#thirteenthCertificate=null;
 constructor({stageBZ,now=()=>new Date()}={}){
  if(!stageBZ)throw new Error("須注入 PersonalVaultStageBZ");
  this.#bz=stageBZ;this.#now=now;
  // 全鏈透傳 BZ：原型方法/getter 與 BU 實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CA 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCA.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageBZ)),...Object.getOwnPropertyNames(stageBZ)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageBZ,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageBZ),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageBZ[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.thirteenthOpsPlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageBZ[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:actor?.id??null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get thirteenthReviewed(){return this.#thirteenthReview!==null;}
 get thirteenthCertificateIssued(){return this.#thirteenthCertificate!==null;}
 thirteenthOpsPlan(opts={}){const p=this.#bz.twelfthCloseoutExecutionPlan(opts);
  return{...p,stage:"CA",thirteenthWeeklyRuns:this.#thirteenthRuns,thirteenthReviewed:this.thirteenthReviewed,thirteenthCertificateIssued:this.thirteenthCertificateIssued,canRunThirteenthOps:!!p.thirteenthCycleStarted,canThirteenthReview:!!p.thirteenthCycleStarted&&this.#thirteenthRuns>0&&p.pendingAnomalyDrafts===0&&!this.thirteenthReviewed,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#thirteenthCertificate?"十三度週期運轉確認完成（每週健康＋90 天輪換／保存檢視）":this.thirteenthReviewed?"人類產出十三度週期運轉確認書":p.thirteenthCycleStarted?(this.#thirteenthRuns===0?"十三度週期每週運轉（健康彙總＋輪換將屆，異常逐項處置）":p.pendingAnomalyDrafts>0?"異常草稿待人類逐項處置（不自動套用）":"人類十三度週期運轉檢視（逐項勾選運轉三項）"):p.next};}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#bz.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 thirteenthWeeklyOps(actor,opts={}){if(!this.#bz.thirteenthCycleStarted)throw new Error("十三度週期未啟動，不可十三度週期運轉（fail-closed）");
  const out=this.weeklyOpsExecute(actor,opts);this.#thirteenthRuns++;
  const receipt={status:"thirteenth-weekly-ops",thirteenthRun:this.#thirteenthRuns,ranAt:this.#now().toISOString(),notify:!!out.notify,pendingAnomalyDrafts:this.anomalyDrafts().filter(d=>d.status==="pending").length,applied:false,deleted:false,secretsTouched:false};
  receipt.receiptHash=hashOf(receipt);
  this.#log(actor,"thirteenth-weekly-ops",{result:receipt.notify?"notify":"quiet",thirteenthRun:this.#thirteenthRuns,receiptHash:receipt.receiptHash});
  return{...receipt,weekly:out};}
 thirteenthOpsReview(actor,{acknowledgedOps=[]}={}){if(!isHuman(actor))throw new Error("十三度週期運轉檢視只准人類（fail-closed）");
  if(this.#thirteenthReview)return{...clone(this.#thirteenthReview),idempotent:true};
  if(!this.#bz.thirteenthCycleStarted)throw new Error("十三度週期未啟動，不可檢視（fail-closed）");
  if(this.#thirteenthRuns===0)throw new Error("十三度週期尚無每週運轉，不可檢視（fail-closed）");
  const missing=L_OPS.map(o=>o.id).filter(id=>!acknowledgedOps.includes(id));
  if(missing.length)throw new Error(`運轉三項須逐項勾選，缺 ${missing.join("、")}（fail-closed）`);
  const pending=this.anomalyDrafts().filter(d=>d.status==="pending").length;
  if(pending>0)throw new Error(`尚有 ${pending} 筆異常草稿待逐項處置，不可檢視（fail-closed）`);
  this.#thirteenthReview={status:"thirteenth-reviewed",reviewedAt:this.#now().toISOString(),reviewedBy:actor.id,acknowledgedOps:[...acknowledgedOps],thirteenthWeeklyRuns:this.#thirteenthRuns,deleted:false,secretsTouched:false};
  this.#thirteenthReview.receiptHash=hashOf(this.#thirteenthReview);
  this.#log(actor,"thirteenth-ops-review",{result:"reviewed",receiptHash:this.#thirteenthReview.receiptHash});
  return clone(this.#thirteenthReview);}
 thirteenthCertificate(actor){if(!isHuman(actor))throw new Error("十三度週期確認書只准人類產出（fail-closed）");
  if(this.#thirteenthCertificate)return{...clone(this.#thirteenthCertificate),idempotent:true};
  if(!this.#thirteenthReview)throw new Error("十三度週期運轉檢視未完成，不可產確認書（fail-closed）");
  this.#thirteenthCertificate={status:"thirteenth-certificate-issued",issuedAt:this.#now().toISOString(),issuedBy:actor.id,thirteenthReviewHash:this.#thirteenthReview.receiptHash,thirteenthWeeklyRuns:this.#thirteenthRuns,deleted:false,secretsTouched:false};
  this.#thirteenthCertificate.certificateHash=hashOf(this.#thirteenthCertificate);
  this.#log(actor,"thirteenth-certificate",{result:"issued",certificateHash:this.#thirteenthCertificate.certificateHash});
  return clone(this.#thirteenthCertificate);}
 status(){const a=this.#bz.status();return{...a,stage:"CA",thirteenthWeeklyRuns:this.#thirteenthRuns,thirteenthReviewed:this.thirteenthReviewed,thirteenthCertificateIssued:this.thirteenthCertificateIssued,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CA",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCASnapshot(snap);return snap;}
}
export function validateStageCASnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CA")throw new Error("快照 stage 須為 CA");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.thirteenthCertificateIssued&&!snap.status.thirteenthReviewed)throw new Error("快照不一致：已產十三度週期確認書但未十三度週期檢視");
 if(snap.status.thirteenthReviewed&&!snap.status.thirteenthCycleStarted)throw new Error("快照不一致：已十三度週期檢視但十三度週期未啟動");
 if(snap.status.thirteenthCycleStarted&&!snap.status.twelfthDispositionExecuted)throw new Error("快照不一致：十三度週期已啟動但十二度週期處置未執行");
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageBZSnapshot({...snap,stage:"BZ",status:{...snap.status,stage:"BZ"}});
 return{...base,thirteenthCycleStarted:snap.status.thirteenthCycleStarted,thirteenthReviewed:snap.status.thirteenthReviewed,thirteenthCertificateIssued:snap.status.thirteenthCertificateIssued,ledgerCount:snap.ledger?.length??0};}
