import test from 'node:test';
import assert from 'node:assert/strict';
import {readSession,sameOrigin} from '../src/browser-session.js';
test('rejects duplicate and malformed cookies',()=>{assert.equal(readSession({headers:{cookie:'dh_session=a; dh_session=b'}}),null);assert.equal(readSession({headers:{cookie:'dh_session=bad'}}),null);assert.equal(readSession({headers:{cookie:'dh_session='+ 'a'.repeat(30)}}),'a'.repeat(30));});
test('safe requests do not require origin',()=>{let next=false;sameOrigin({method:'GET'},{},()=>next=true);assert.equal(next,true);});
test('unsafe requests require exact origin',()=>{process.env.PUBLIC_ORIGIN='https://school.example';let next=false;sameOrigin({method:'POST',get:()=> 'https://school.example'},{},()=>next=true);assert.equal(next,true);let code;const res={sendStatus:c=>code=c};sameOrigin({method:'POST',get:()=> 'https://evil.example'},res,()=>assert.fail());assert.equal(code,403);delete process.env.PUBLIC_ORIGIN;});