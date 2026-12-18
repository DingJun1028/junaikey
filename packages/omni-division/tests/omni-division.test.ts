import { test } from "node:test"; import assert from "node:assert";
import { waterLevel, pickAssignee, validateHandoff, authTier, parseQuotaNote } from "../src/omni-division.ts";
test("water 50/80/90", () => { assert.equal(waterLevel(50),"green"); assert.equal(waterLevel(51),"yellow"); assert.equal(waterLevel(81),"orange"); assert.equal(waterLevel(90),"red"); assert.equal(waterLevel(null),"unknown"); });
test("pick lowest probed non-red", () => { const m=[{id:"a",strengths:[],limits:[],quotaPct:20,probed:false},{id:"b",strengths:[],limits:[],quotaPct:40,probed:true},{id:"c",strengths:[],limits:[],quotaPct:95,probed:true}]; assert.equal(pickAssignee(m)?.id,"b"); });
test("handoff + auth + quota", () => { assert.deepEqual(validateHandoff({from:"x"}).length,7); assert.equal(authTier("merge_pr"),"ask"); assert.equal(authTier("read"),"auto"); assert.equal(parseQuotaNote("本週已用：42%\n狀態：可接工作").pct,42); assert.equal(parseQuotaNote("無法查核").pct,null); });
