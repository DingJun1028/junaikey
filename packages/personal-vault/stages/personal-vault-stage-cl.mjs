// 個人聖櫃階段 CL（2026-12-22）：十五度週期存證封印與匯出
// 里程碑原定義：全鏈至十五度週期存證封印與匯出（比照 CG 模式）。
// 前提差異：CK #122 已合併，真實十五度啟動／運轉未發生，本模組落實
// 十五度封存層，夾具模擬明標、真實封印／匯出未發生不宣稱。包覆 CK：
// 封存計畫唯讀（todayTaipei 同一次觀測不重算）、確認書後人類封印綁
// archiveHash 冪等、封印後才匯出核對雜湊不自動外送；simulation 一致性
// 承接 CK（夾具不得冒充真實封印／匯出）、單次 now() 擷取 *At 與
// *DateTaipei 同源、metadata-only，不假造完成、不收密鑰值、不自動刪除。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCKSnapshot } from "./personal-vault-stage-ck.mjs";
import { taipeiDate } from "./personal-vault-stage-ci.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&typeof a.id==="string"&&a.id.trim().length>0;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export class PersonalVaultStageCL{
 #ck;#now;#ledger=[];#seq=0;#fifteenthSeal=null;#fifteenthPackage=null;#fifteenthArchive=null;
 constructor({stageCK,now=()=>new Date()}={}){
  if(!stageCK)throw new Error("須注入 PersonalVaultStageCK");
  this.#ck=stageCK;this.#now=now;
  // 全鏈透傳 CK：原型方法/getter 與實例動態委派方法逐項透傳並記帳本；
  // *Plan（保存排程除外）改回 CL 計畫，沿用歷階段「計畫唯讀回最新層」慣例。
  // 批次方法沿用 CK 明文拒絕。
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCL.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCK)),...Object.getOwnPropertyNames(stageCK)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCK,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCK),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCK[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.fifteenthArchivePlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   this[name]=(...a)=>{const out=stageCK[name](...a);
    if(!readonly)this.#log(a[0],name,{result:"ok"});return out;};
  }
 }
 #log(actor,action,detail={}){this.#ledger.push({seq:++this.#seq,at:this.#now().toISOString(),actorType:actor?.type??null,actorId:typeof actor?.id==="string"?actor.id:null,action,...detail});}
 ledger(){return clone(this.#ledger);}
 get fifteenthSealed(){return this.#fifteenthSeal!==null;}
 get fifteenthPackageExported(){return this.#fifteenthPackage!==null;}
 // simulation 承接 CK 運轉：夾具確認書的封印／匯出仍為夾具，不得冒充真實。
 #simulation(){const s=this.#ck.status?.();return s?.fifteenthOpsSimulation??null;}
 fifteenthArchivePlan(opts={}){const p=this.#ck.fifteenthOpsPlan(opts);
  const simulation=this.#fifteenthSeal?.simulation??null;
  // todayTaipei 保留 CK 計畫同一次觀測值，不重算（承 CJ/CK findings 教訓）。
  return{...p,stage:"CL",timezone:"Asia/Taipei",todayTaipei:p.todayTaipei,fifteenthSealed:this.fifteenthSealed,fifteenthPackageExported:this.fifteenthPackageExported,canSealFifteenthArchive:!!p.fifteenthCertificateIssued&&!this.fifteenthSealed,canExportFifteenthPackage:this.fifteenthSealed&&!this.fifteenthPackageExported,fifteenthArchiveSimulation:simulation,realFifteenthSealOccurred:this.fifteenthSealed&&simulation===false,realFifteenthExportOccurred:this.fifteenthPackageExported&&simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#fifteenthPackage?"十五度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.fifteenthSealed?"匯出十五度週期存證包（核對封印雜湊）":p.fifteenthCertificateIssued?"人類封印十五度週期存證":p.next};}
 fifteenthOpsPlan(opts={}){return this.fifteenthArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  try{const out=this.#ck.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase});return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)});throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 fifteenthWeeklyOps(actor,opts={}){if(this.#fifteenthSeal)throw new Error("十五度週期存證已封印，不可再十五度週期運轉（fail-closed）");
  if(this.#ck.fifteenthCertificateIssued)throw new Error("十五度週期確認書已產出，運轉計數凍結，不可再十五度週期運轉（fail-closed）");
  const out=this.#ck.fifteenthWeeklyOps(actor,opts);this.#log(actor,"fifteenthWeeklyOps",{result:"ok"});return out;}
 sealFifteenthArchive(actor){if(!isHuman(actor))throw new Error("十五度週期存證封印只准人類（fail-closed）");
  if(this.#fifteenthSeal)return{...clone(this.#fifteenthSeal),idempotent:true};
  const st=this.#ck.status();
  if(!st.fifteenthCycleStarted)throw new Error("十五度週期未啟動，不可封印十五度週期存證（fail-closed）");
  if(!st.fifteenthReviewed)throw new Error("十五度週期運轉檢視未完成，不可封印十五度週期存證（fail-closed）");
  if(!st.fifteenthCertificateIssued)throw new Error("十五度週期確認書未產出，不可封印十五度週期存證（fail-closed）");
  const simulation=this.#simulation();
  // 封印綁定確認書身分與確認書當下計數：取冪等確認書收據核對，
  // 計數已偏離確認書（確認書後運轉）即拒封印，不封即時計數冒充。
  const cert=this.#ck.fifteenthCertificate?.(actor);
  if(typeof cert?.certificateHash!=="string"||!cert.certificateHash||!Number.isInteger(cert.fifteenthWeeklyRuns))throw new Error("十五度週期確認書收據不可核對，不可封印（fail-closed）");
  if(cert.fifteenthWeeklyRuns!==st.fifteenthWeeklyRuns)throw new Error("十五度週期運轉計數與確認書不符，不可封印（fail-closed）");
  const archive={stage:"CL",fifteenthWeeklyRuns:cert.fifteenthWeeklyRuns,fifteenthCertificateHash:cert.certificateHash,fifteenthReviewHash:cert.fifteenthReviewHash??null,fifteenthCertificateIssued:true,simulation,deleted:false,secretsTouched:false};
  const at=this.#now(); // 只擷取一次，sealedAt 與 sealedDateTaipei 同源
  const seal={status:"fifteenth-sealed",sealedAt:at.toISOString(),sealedDateTaipei:taipeiDate(at),sealedBy:actor.id,fifteenthWeeklyRuns:cert.fifteenthWeeklyRuns,fifteenthCertificateHash:cert.certificateHash,archiveHash:hashOf(archive),timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realSealOccurred:simulation===false,deleted:false,secretsTouched:false};
  seal.sealHash=hashOf(seal);
  // log 成功後才賦值：log 拋錯不留半封印狀態，重試可完整重跑。
  this.#log(actor,"seal-fifteenth-archive",{result:"sealed",simulation,sealHash:seal.sealHash,archiveHash:seal.archiveHash});
  this.#fifteenthArchive=archive;this.#fifteenthSeal=seal;
  return clone(seal);}
 exportFifteenthEvidencePackage(actor,{expectedArchiveHash=null}={}){if(!isHuman(actor))throw new Error("十五度週期存證包匯出只准人類（fail-closed）");
  if(!this.#fifteenthSeal)throw new Error("十五度週期存證未封印，不可匯出存證包（fail-closed）");
  if(expectedArchiveHash!==null&&expectedArchiveHash!==this.#fifteenthSeal.archiveHash)throw new Error("存證包雜湊與封印不符，不可匯出（fail-closed）");
  // 匯出前重算封印當下凍結的 archive 物件雜湊，與封印 archiveHash 核對；
  // 非恆真守衛：凍結物件被竄改或遺失即拒匯出。
  if(!this.#fifteenthArchive||hashOf(this.#fifteenthArchive)!==this.#fifteenthSeal.archiveHash)throw new Error("存證包雜湊與封印不符，不可匯出（fail-closed）");
  if(this.#fifteenthPackage)return{...clone(this.#fifteenthPackage),idempotent:true};
  const simulation=this.#fifteenthSeal.simulation;
  const at=this.#now(); // 只擷取一次，exportedAt 與 exportedDateTaipei 同源
  const pkg={status:"fifteenth-evidence-package",exportedAt:at.toISOString(),exportedDateTaipei:taipeiDate(at),exportedBy:actor.id,fifteenthWeeklyRuns:this.#fifteenthSeal.fifteenthWeeklyRuns,fifteenthCertificateHash:this.#fifteenthSeal.fifteenthCertificateHash,archiveHash:this.#fifteenthSeal.archiveHash,sealHash:this.#fifteenthSeal.sealHash,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realExportOccurred:simulation===false,applied:false,sent:false,autoSent:false,deleted:false,secretsTouched:false};
  pkg.packageHash=hashOf(pkg);
  // log 成功後才賦值：log 拋錯不留半匯出狀態。
  this.#log(actor,"export-fifteenth-evidence",{result:"exported",simulation,packageHash:pkg.packageHash});
  this.#fifteenthPackage=pkg;
  return clone(pkg);}
 status(){const a=this.#ck.status();const simulation=this.#fifteenthSeal?.simulation??null;
  return{...a,stage:"CL",fifteenthSealed:this.fifteenthSealed,fifteenthPackageExported:this.fifteenthPackageExported,fifteenthArchiveSimulation:simulation,fifteenthSealedWeeklyRuns:this.#fifteenthSeal?.fifteenthWeeklyRuns??null,fifteenthSealedCertificateHash:this.#fifteenthSeal?.fifteenthCertificateHash??null,realFifteenthSealOccurred:this.fifteenthSealed&&simulation===false,realFifteenthExportOccurred:this.fifteenthPackageExported&&simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const status=this.status();const snap={stage:"CL",exportedAt:this.#now().toISOString(),status,ledger:this.ledger(),statusHash:hashOf(status),secretsTouched:false};validateStageCLSnapshot(snap);return snap;}
}
export function validateStageCLSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CL")throw new Error("快照 stage 須為 CL");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted","fifteenthReviewed","fifteenthCertificateIssued","fifteenthSealed","fifteenthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.fifteenthPackageExported&&!snap.status.fifteenthSealed)throw new Error("快照不一致：已匯出十五度週期存證包但未封印");
 if(snap.status.fifteenthSealed&&!snap.status.fifteenthCertificateIssued)throw new Error("快照不一致：已封印十五度週期存證但未產確認書");
 if(snap.status.fifteenthSealed&&!snap.status.fifteenthReviewed)throw new Error("快照不一致：已封印十五度週期存證但未檢視");
 if(snap.status.fifteenthSealed&&!snap.status.fifteenthCycleStarted)throw new Error("快照不一致：已封印十五度週期存證但週期未啟動");
 // simulation 一致性承接 CK：封存 simulation 須與運轉 simulation 相同，
 // 夾具封印／匯出不得宣稱真實已發生；未封印時 simulation 須為 null。
 if(snap.status.fifteenthSealed){
  if(typeof snap.status.fifteenthArchiveSimulation!=="boolean")throw new Error("快照不一致：已封印 fifteenthArchiveSimulation 須為布林");
  if(snap.status.fifteenthArchiveSimulation!==snap.status.fifteenthOpsSimulation)throw new Error("快照不一致：封存 simulation 與運轉 simulation 不符，夾具不得升級冒充真實封印");
  if(snap.status.realFifteenthSealOccurred!==(snap.status.fifteenthArchiveSimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthSealOccurred 矛盾，夾具不得冒充真實封印");
  if(snap.status.realFifteenthExportOccurred!==(snap.status.fifteenthPackageExported&&snap.status.fifteenthArchiveSimulation===false))throw new Error("快照不一致：simulation 與 realFifteenthExportOccurred 矛盾，夾具不得冒充真實匯出");
 }else{
  if(snap.status.fifteenthArchiveSimulation!==null)throw new Error("快照不一致：未封印 fifteenthArchiveSimulation 須為 null");
  if(snap.status.realFifteenthSealOccurred!==false)throw new Error("快照不一致：未封印 realFifteenthSealOccurred 須為 false");
  if(snap.status.realFifteenthExportOccurred!==false)throw new Error("快照不一致：未封印 realFifteenthExportOccurred 須為 false");
 }
 if(snap.status.fifteenthSealed){
  if(!Number.isInteger(snap.status.fifteenthSealedWeeklyRuns)||snap.status.fifteenthSealedWeeklyRuns!==snap.status.fifteenthWeeklyRuns)throw new Error("快照不一致：封印計數與運轉計數不符");
  if(typeof snap.status.fifteenthSealedCertificateHash!=="string"||!snap.status.fifteenthSealedCertificateHash)throw new Error("快照不一致：已封印須綁確認書雜湊");
 }else{
  if(snap.status.fifteenthSealedWeeklyRuns!==null)throw new Error("快照不一致：未封印 fifteenthSealedWeeklyRuns 須為 null");
  if(snap.status.fifteenthSealedCertificateHash!==null)throw new Error("快照不一致：未封印 fifteenthSealedCertificateHash 須為 null");
 }
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 const base=validateStageCKSnapshot({...snap,stage:"CK",status:{...snap.status,stage:"CK"}});
 return{...base,fifteenthSealed:snap.status.fifteenthSealed,fifteenthPackageExported:snap.status.fifteenthPackageExported,ledgerCount:snap.ledger?.length??0};}
