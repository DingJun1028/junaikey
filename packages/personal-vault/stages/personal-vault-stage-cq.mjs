// 個人聖櫃階段 CQ（2026-12-25）：十六度週期存證封印與匯出（建構子任務）
// 里程碑原定義：全鏈至十六度週期存證封印與匯出（比照 CL 模式）。
// 前提：CP 已合併（#146，2b36f6d）；真實十六度啟動／運轉／封印／匯出
// 皆未發生，夾具模擬明標不宣稱。包覆 CP：計畫唯讀（todayTaipei 同一次
// 觀測不重算）、確認書後人類封印綁確認書身分與 archiveHash 冪等、封印後
// 才匯出重算雜湊核對不自動外送、封印後運轉凍結；actor id 非空字串、
// 單次 now() 同源、log 成功後才賦值、跨 wrapper WeakMap 共用帳本（承
// CN／CO／CP 教訓）、simulation 承接運轉不可升級、metadata-only。
import { hashOf } from "./personal-vault-ai.mjs";
import { validateStageCPSnapshot, sharedIdentityOfStageCP, guardWeeklyOpsInPlace, freezeStageCPOps } from "./personal-vault-stage-cp.mjs";
import { taipeiDate } from "./personal-vault-stage-ci.mjs";
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isHuman=(a)=>a?.type==="human"&&typeof a.id==="string"&&a.id.trim().length>0;
const FORBIDDEN=/^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
const isCalendarDate=(v)=>{if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const[y,m,d]=v.split("-").map(Number);const t=new Date(0);t.setUTCFullYear(y,m-1,d);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
const isIsoAt=(v)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v)&&!Number.isNaN(Date.parse(v));
// 跨實例守衛（承 CN #132-1）：以 CP 不透明身分為 key，同一身分的替換
// CP wrapper 上的 CQ 共用封印／匯出／帳本／seq，不可各產衝突收據。
const sharedByIdentity=new WeakMap();
const identityByCQ=new WeakMap();
export function sharedIdentityOfStageCQ(cq){return identityByCQ.get(cq)??null;}
export class PersonalVaultStageCQ{
 #cp;#now;#shared;
 get #ledger(){return this.#shared.ledger;}
 get #seal(){return this.#shared.seal;}
 set #seal(v){this.#shared.seal=v;}
 get #pkg(){return this.#shared.pkg;}
 set #pkg(v){this.#shared.pkg=v;}
 get #archive(){return this.#shared.archive;}
 set #archive(v){this.#shared.archive=v;}
 constructor({stageCP,now=()=>new Date()}={}){
  if(!stageCP)throw new Error("須注入 PersonalVaultStageCP");
  this.#cp=stageCP;this.#now=now;
  const identity=sharedIdentityOfStageCP(stageCP)??stageCP;
  if(!sharedByIdentity.has(identity))sharedByIdentity.set(identity,{seal:null,pkg:null,archive:null,ledger:[],seq:0});
  this.#shared=sharedByIdentity.get(identity);identityByCQ.set(this,identity);
  // 保留／替換的 CP wrapper 同受封印凍結（#148 follow-up Major）：原地守衛
  // 注入 CP 的運轉方法，封印或確認書後保留參考呼叫亦拒（fail-closed）。
  guardWeeklyOpsInPlace(stageCP,()=>this.#seal!==null||stageCP.sixteenthCertificateIssued===true,"十六度週期確認書／封印後運轉凍結，保留的 CP 運轉不可再呼叫（fail-closed）",this.#shared);
  const own=new Set(Object.getOwnPropertyNames(PersonalVaultStageCQ.prototype));
  const names=new Set([...Object.getOwnPropertyNames(Object.getPrototypeOf(stageCP)),...Object.getOwnPropertyNames(stageCP)]);
  for(const name of names){
   if(name==="constructor"||own.has(name))continue;
   const desc=Object.getOwnPropertyDescriptor(stageCP,name)??Object.getOwnPropertyDescriptor(Object.getPrototypeOf(stageCP),name);
   if(!desc)continue;
   if(desc.get){Object.defineProperty(this,name,{get:()=>stageCP[name]});continue;}
   if(typeof desc.value!=="function")continue;
   if(name.endsWith("Plan")&&!name.toLowerCase().endsWith("retentionplan")){
    this[name]=(opts={})=>this.sixteenthArchivePlan(opts);continue;}
   const readonly=name==="anomalyDrafts"||name.toLowerCase().endsWith("retentionplan");
   const ops=name==="weeklyOpsExecute"||name.endsWith("WeeklyOps");
   this[name]=(...a)=>{if(ops&&(this.#seal||this.#cp.sixteenthCertificateIssued))throw new Error("十六度週期確認書／封印後運轉凍結，委派運轉不可再呼叫（fail-closed）");const at=readonly?null:this.#now();if(at)at.toISOString();const out=stageCP[name](...a);
    if(!readonly)this.#log(a[0],name,out?.idempotent===true?{result:"idempotent",idempotent:true}:{result:"ok"},at);return out;};
  }
 }
 #log(actor,action,detail={},at=null){const atIso=(at??this.#now()).toISOString();this.#ledger.push({seq:++this.#shared.seq,at:atIso,actorType:actor?.type??null,actorId:typeof actor?.id==="string"?actor.id:null,action,...detail});} // 時間戳先建、seq 後推進
 ledger(){return clone(this.#ledger);}
 mergedLedger(){const base=typeof this.#cp.mergedLedger==="function"?this.#cp.mergedLedger():this.#cp.ledger();return[...base,...this.#ledger].map((e,i)=>({...clone(e),seq:i+1}));}
 get sixteenthSealed(){return this.#seal!==null;}
 get sixteenthPackageExported(){return this.#pkg!==null;}
 #simulation(){const s=this.#cp.status?.();return s?.sixteenthOpsSimulation??null;}
 sixteenthArchivePlan(opts={}){const p=this.#cp.sixteenthOpsPlan(opts);
  const today=isCalendarDate(p.todayTaipei)?p.todayTaipei:taipeiDate(this.#now());
  const simulation=this.#seal?.simulation??null;
  return{...p,stage:"CQ",timezone:"Asia/Taipei",todayTaipei:today,sixteenthSealed:this.sixteenthSealed,sixteenthPackageExported:this.sixteenthPackageExported,canSeal:!!p.sixteenthCertificateIssued&&!this.sixteenthSealed,canSealSixteenthArchive:!!p.sixteenthCertificateIssued&&!this.sixteenthSealed,canExport:this.sixteenthSealed&&!this.sixteenthPackageExported,canExportSixteenthPackage:this.sixteenthSealed&&!this.sixteenthPackageExported,canRunWeeklyOps:!this.sixteenthSealed&&!p.sixteenthCertificateIssued&&p.canRunWeeklyOps===true,canRunSixteenthOps:!this.sixteenthSealed&&!p.sixteenthCertificateIssued&&p.canRunSixteenthOps===true,sixteenthArchiveSimulation:simulation,realSixteenthSealOccurred:this.sixteenthSealed&&simulation===false,realSixteenthExportOccurred:this.sixteenthPackageExported&&simulation===false,triggered:false,proposalCreated:false,autoSent:false,autoDelete:false,deleted:false,secretsTouched:false,
  next:this.#pkg?"十六度週期存證包已匯出（每週健康＋90 天輪換／保存檢視）":this.#seal?"匯出十六度週期存證包（核對封印雜湊）":p.sixteenthCertificateIssued?"人類封印十六度週期存證":p.next};}
 sixteenthOpsPlan(opts={}){return this.sixteenthArchivePlan(opts);}
 executeStep(actor,itemId,step,payload={}){if(Array.isArray(itemId))throw new Error("逐項執行，不准批次（fail-closed）");
  const at=this.#now();at.toISOString();
  try{const out=this.#cp.executeStep(actor,itemId,step,payload);this.#log(actor,"execute",{itemId,step,result:"ok",phase:out.phase},at);return out;}
  catch(e){this.#log(actor,"execute",{itemId,step,result:"denied",reason:e.message.slice(0,120)},at);throw e;}}
 executeMany(){throw new Error("不准批次執行：逐項核准各自進行（fail-closed）");}
 decideMany(){throw new Error("不准批次處置：異常草稿逐項核准（fail-closed）");}
 sixteenthWeeklyOps(actor,opts={}){if(this.#seal)throw new Error("十六度週期存證已封印，運轉凍結不可再運轉（fail-closed）");
  if(this.#cp.sixteenthCertificateIssued)throw new Error("十六度週期確認書已產出，運轉計數凍結，不可再運轉（fail-closed）");
  const at=this.#now();at.toISOString();
  const out=this.#cp.sixteenthWeeklyOps(actor,opts);
  this.#log(actor,"sixteenthWeeklyOps",{result:"ok"},at);return out;}
 sealSixteenthArchive(actor){if(!isHuman(actor))throw new Error("十六度週期存證封印只准人類（fail-closed）");
  if(this.#seal){if(this.#seal.simulation!==this.#simulation())throw new Error("十六度週期封印 simulation 不符，拒絕冪等（fail-closed）");return{...clone(this.#seal),idempotent:true};}
  const st=this.#cp.status();
  if(!st.sixteenthCycleStarted)throw new Error("十六度週期未啟動，不可封印十六度週期存證（fail-closed）");
  if(!st.sixteenthReviewed)throw new Error("十六度週期運轉檢視未完成，不可封印十六度週期存證（fail-closed）");
  if(!st.sixteenthCertificateIssued)throw new Error("十六度週期確認書未產出，不可封印十六度週期存證（fail-closed）");
  const simulation=this.#simulation();
  // 封印綁確認書身分與確認書當下計數（承 CL findings）：計數偏離即拒。
  const cert=this.#cp.sixteenthCertificate?.(actor);
  if(typeof cert?.certificateHash!=="string"||!cert.certificateHash||!Number.isInteger(cert.sixteenthWeeklyRuns))throw new Error("十六度週期確認書收據不可核對，不可封印（fail-closed）");
  if(cert.sixteenthWeeklyRuns!==st.sixteenthWeeklyRuns)throw new Error("十六度週期運轉計數與確認書不符，不可封印（fail-closed）");
  const archive={stage:"CQ",sixteenthWeeklyRuns:cert.sixteenthWeeklyRuns,sixteenthCertificateHash:cert.certificateHash,sixteenthReviewHash:cert.sixteenthReviewHash??null,sixteenthCertificateIssued:true,simulation,deleted:false,secretsTouched:false};
  const at=this.#now();at.toISOString();
  const seal={status:"sixteenth-sealed",sealedAt:at.toISOString(),sealedDateTaipei:taipeiDate(at),sealedBy:actor.id,sixteenthWeeklyRuns:cert.sixteenthWeeklyRuns,sixteenthCertificateHash:cert.certificateHash,archiveHash:hashOf(archive),timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realSealOccurred:simulation===false,deleted:false,secretsTouched:false};
  seal.sealHash=hashOf(seal);
  this.#log(actor,"seal-sixteenth-archive",{result:"sealed",simulation,sealHash:seal.sealHash,archiveHash:seal.archiveHash},at);
  freezeStageCPOps(this.#cp); // 封印凍結寫入 CP 共用狀態，保留底層參考同受約束
  this.#archive=archive;this.#seal=seal; // log 成功後才賦值
  return clone(seal);}
 exportSixteenthEvidencePackage(actor,{expectedArchiveHash=null}={}){if(!isHuman(actor))throw new Error("十六度週期存證包匯出只准人類（fail-closed）");
  if(!this.#seal)throw new Error("十六度週期存證未封印，不可匯出存證包（fail-closed）");
  if(expectedArchiveHash!==null&&expectedArchiveHash!==this.#seal.archiveHash)throw new Error("存證包雜湊與封印不符，不可匯出（fail-closed）");
  if(!this.#archive||hashOf(this.#archive)!==this.#seal.archiveHash)throw new Error("存證包雜湊與封印不符，不可匯出（fail-closed）"); // 重算核對非恆真
  if(this.#pkg)return{...clone(this.#pkg),idempotent:true};
  const simulation=this.#seal.simulation;
  const at=this.#now();at.toISOString();
  const pkg={status:"sixteenth-evidence-package",exportedAt:at.toISOString(),exportedDateTaipei:taipeiDate(at),exportedBy:actor.id,sixteenthWeeklyRuns:this.#seal.sixteenthWeeklyRuns,sixteenthCertificateHash:this.#seal.sixteenthCertificateHash,archiveHash:this.#seal.archiveHash,sealHash:this.#seal.sealHash,timezone:"Asia/Taipei",simulation,evidenceMode:simulation?"fixture-simulation":"real",realExportOccurred:simulation===false,applied:false,sent:false,autoSent:false,deleted:false,secretsTouched:false};
  pkg.packageHash=hashOf(pkg);
  this.#log(actor,"export-sixteenth-evidence",{result:"exported",simulation,packageHash:pkg.packageHash,sealHash:pkg.sealHash,archiveHash:pkg.archiveHash},at);
  this.#pkg=pkg;
  return clone(pkg);}
 status(){const a=this.#cp.status();const simulation=this.#seal?.simulation??null;
  return{...a,stage:"CQ",sixteenthSealed:this.sixteenthSealed,sixteenthPackageExported:this.sixteenthPackageExported,sixteenthArchiveSimulation:simulation,sixteenthSealedWeeklyRuns:this.#seal?.sixteenthWeeklyRuns??null,sixteenthSealedCertificateHash:this.#seal?.sixteenthCertificateHash??null,realSixteenthSealOccurred:this.sixteenthSealed&&simulation===false,realSixteenthExportOccurred:this.sixteenthPackageExported&&simulation===false,ledgerCount:this.#ledger.length,deleted:false,secretsTouched:false};}
 snapshot(){const merged=this.mergedLedger();const status={...this.status(),ledgerCount:merged.length};const snap={stage:"CQ",exportedAt:this.#now().toISOString(),status,ledger:merged,statusHash:hashOf(status),secretsTouched:false};validateStageCQSnapshot(snap);return snap;}
}
export function validateStageCQSnapshot(snap){const walk=(v,p)=>{if(Array.isArray(v))return v.forEach((x,i)=>walk(x,`${p}[${i}]`));if(v&&typeof v==="object")for(const[k,x]of Object.entries(v)){if(FORBIDDEN.test(k))throw new Error(`快照含禁止欄位 ${p}.${k}，拒絕（fail-closed）`);walk(x,`${p}.${k}`);}};
 walk(snap,"snapshot");if(snap?.stage!=="CQ")throw new Error("快照 stage 須為 CQ");
 for(const f of["twelfthCycleStarted","twelfthReviewed","twelfthCertificateIssued","twelfthSealed","twelfthPackageExported","twelfthDelivered","twelfthDeliveryVerified","twelfthRetentionReviewed","twelfthCloseoutRecorded","twelfthDispositionExecuted","twelfthDisposalApproved","thirteenthCycleStarted","thirteenthReviewed","thirteenthCertificateIssued","thirteenthSealed","thirteenthPackageExported","thirteenthDelivered","thirteenthDeliveryVerified","thirteenthRetentionReviewed","thirteenthCloseoutRecorded","thirteenthDispositionExecuted","thirteenthDisposalApproved","fourteenthCycleStarted","fourteenthReviewed","fourteenthCertificateIssued","fourteenthSealed","fourteenthPackageExported","fourteenthDelivered","fourteenthDeliveryVerified","fourteenthRetentionReviewed","fourteenthCloseoutRecorded","fourteenthDispositionExecuted","fourteenthDisposalApproved","fifteenthCycleStarted","fifteenthReviewed","fifteenthCertificateIssued","fifteenthSealed","fifteenthPackageExported","fifteenthDelivered","fifteenthDeliveryVerified","fifteenthRetentionReviewed","fifteenthCloseoutRecorded","fifteenthDisposalProposed","fifteenthDispositionExecuted","fifteenthDisposalApproved","sixteenthCycleStarted","sixteenthReviewed","sixteenthCertificateIssued","sixteenthSealed","sixteenthPackageExported"])if(typeof snap.status?.[f]!=="boolean")throw new Error(`快照 ${f} 須為布林`);
 if(snap.status.sixteenthPackageExported&&!snap.status.sixteenthSealed)throw new Error("快照不一致：已匯出十六度週期存證包但未封印");
 if(snap.status.sixteenthSealed&&!snap.status.sixteenthCertificateIssued)throw new Error("快照不一致：已封印十六度週期存證但未產確認書");
 if(snap.status.sixteenthSealed&&!snap.status.sixteenthReviewed)throw new Error("快照不一致：已封印十六度週期存證但未檢視");
 if(snap.status.sixteenthSealed&&!snap.status.sixteenthCycleStarted)throw new Error("快照不一致：已封印十六度週期存證但週期未啟動");
 if(snap.status.sixteenthSealed){
  if(typeof snap.status.sixteenthArchiveSimulation!=="boolean")throw new Error("快照不一致：已封印 sixteenthArchiveSimulation 須為布林");
  if(snap.status.sixteenthArchiveSimulation!==snap.status.sixteenthOpsSimulation)throw new Error("快照不一致：封存 simulation 與運轉 simulation 不符，夾具不得升級冒充真實封印");
  if(snap.status.realSixteenthSealOccurred!==(snap.status.sixteenthArchiveSimulation===false))throw new Error("快照不一致：simulation 與 realSixteenthSealOccurred 矛盾，夾具不得冒充真實封印");
  if(snap.status.realSixteenthExportOccurred!==(snap.status.sixteenthPackageExported&&snap.status.sixteenthArchiveSimulation===false))throw new Error("快照不一致：simulation 與 realSixteenthExportOccurred 矛盾，夾具不得冒充真實匯出");
  if(!Number.isInteger(snap.status.sixteenthSealedWeeklyRuns)||snap.status.sixteenthSealedWeeklyRuns!==snap.status.sixteenthWeeklyRuns)throw new Error("快照不一致：封印計數與運轉計數不符，封印後運轉凍結");
  if(typeof snap.status.sixteenthSealedCertificateHash!=="string"||!snap.status.sixteenthSealedCertificateHash)throw new Error("快照不一致：已封印須綁確認書雜湊");
 }else{
  if(snap.status.sixteenthArchiveSimulation!==null)throw new Error("快照不一致：未封印 sixteenthArchiveSimulation 須為 null");
  if(snap.status.realSixteenthSealOccurred!==false)throw new Error("快照不一致：未封印 realSixteenthSealOccurred 須為 false");
  if(snap.status.realSixteenthExportOccurred!==false)throw new Error("快照不一致：未封印 realSixteenthExportOccurred 須為 false");
  if(snap.status.sixteenthSealedWeeklyRuns!==null)throw new Error("快照不一致：未封印 sixteenthSealedWeeklyRuns 須為 null");
  if(snap.status.sixteenthSealedCertificateHash!==null)throw new Error("快照不一致：未封印 sixteenthSealedCertificateHash 須為 null");
 }
 if(snap.status.deleted!==false)throw new Error("快照不一致：deleted 須為 false（不自動刪除）");
 if(typeof snap.statusHash!=="string"||snap.statusHash!==hashOf(snap.status))throw new Error("快照不一致：statusHash 與 status 不符（fail-closed）");
 if(!Array.isArray(snap.ledger))throw new Error("快照不一致：ledger 須為陣列（fail-closed）");
 if(snap.status.ledgerCount!==snap.ledger.length)throw new Error("快照不一致：ledgerCount 與 ledger 長度不符（fail-closed）");
 snap.ledger.forEach((e,i)=>{if(e?.seq!==i+1)throw new Error("快照不一致：ledger seq 須連續遞增（fail-closed）");});
 const checkEntries=(action,flag,label)=>{const entries=snap.ledger.filter(e=>e?.action===action);
  if(flag){if(entries.length!==1)throw new Error(`快照不一致：已${label}帳本條目須恰一筆 who/when（fail-closed）`);
   for(const e of entries){if(e.simulation!==snap.status.sixteenthArchiveSimulation)throw new Error(`快照不一致：帳本${label} simulation 與 status 不符（fail-closed）`);if(e.actorType!=="human"||typeof e.actorId!=="string"||!e.actorId.trim()||!isIsoAt(e.at))throw new Error(`快照不一致：帳本${label}條目須人類 who 與有效 ISO when（fail-closed）`);}}
  else if(entries.length)throw new Error(`快照不一致：未${label}但帳本有條目（fail-closed）`);};
 checkEntries("seal-sixteenth-archive",snap.status.sixteenthSealed,"封印");
 checkEntries("export-sixteenth-evidence",snap.status.sixteenthPackageExported,"匯出");
 // 封印憑證 hash 須與帳本確認書條目一致（#148 follow-up Minor）。
 if(snap.status.sixteenthSealed){
  const certEntries=snap.ledger.filter(e=>e?.action==="sixteenth-certificate");
  if(certEntries.length!==1||certEntries[0].certificateHash!==snap.status.sixteenthSealedCertificateHash)throw new Error("快照不一致：封印確認書雜湊與帳本 sixteenth-certificate 條目 certificateHash 不符（fail-closed）");
  const sealEntry=snap.ledger.find(e=>e?.action==="seal-sixteenth-archive");
  if(typeof sealEntry?.sealHash!=="string"||!sealEntry.sealHash||typeof sealEntry?.archiveHash!=="string"||!sealEntry.archiveHash)throw new Error("快照不一致：帳本封印條目須綁 sealHash／archiveHash（fail-closed）");
  if(snap.status.sixteenthPackageExported){
   const exportEntry=snap.ledger.find(e=>e?.action==="export-sixteenth-evidence");
   if(exportEntry?.sealHash!==sealEntry.sealHash||exportEntry?.archiveHash!==sealEntry.archiveHash)throw new Error("快照不一致：帳本匯出條目 sealHash／archiveHash 與封印條目不符（fail-closed）");
  }
 }
 const cpStatus={...snap.status,stage:"CP"};
 const base=validateStageCPSnapshot({...snap,stage:"CP",status:cpStatus,statusHash:hashOf(cpStatus)});
 return{...base,sixteenthSealed:snap.status.sixteenthSealed,sixteenthPackageExported:snap.status.sixteenthPackageExported,ledgerCount:snap.ledger.length};}
