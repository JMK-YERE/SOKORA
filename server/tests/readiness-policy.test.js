import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeReadiness} from '../src/readiness-policy.js';
const rows=(...statuses)=>statuses.map(result_status=>({result_status}));
test('complete active results permit publication',()=>assert.equal(summarizeReadiness(rows('DRAFT','PUBLISHED','EXEMPT','NOT_SELECTED'),2,2).ready,true));
for(const status of ['UNREGISTERED','MISSING','UNEXPECTED'])test(status+' blocks publication',()=>assert.equal(summarizeReadiness(rows('DRAFT',status),2,2).ready,false));
test('empty class or no active subjects blocks publication',()=>{assert.equal(summarizeReadiness(rows('DRAFT'),0,1).ready,false);assert.equal(summarizeReadiness(rows('EXEMPT'),1,1).ready,false);});
