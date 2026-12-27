import test from 'node:test';
import assert from 'node:assert/strict';
import {validDate} from '../src/attendance.js';
test('rejects invalid calendar dates and non-string values',()=>{
 for(const value of ['2024-02-30','2023-02-29','2024-13-01','2024-00-10','2024-01-00','not-a-date',null,42])assert.equal(validDate(value),false);
});
test('accepts valid past leap day and rejects far future',()=>{
 assert.equal(validDate('2024-02-29'),true);
 assert.equal(validDate('2200-01-01'),false);
});
