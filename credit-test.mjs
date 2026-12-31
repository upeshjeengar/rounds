import {mock} from "node:test"
import assert from "node:assert/strict"
const rows = new Map()
mock.module("@vercel/blob",{namedExports:{
 get:async key=>rows.has(key)?{stream:rows.get(key),blob:{etag:'abc'}}:null,
 put:async(key,value)=>rows.set(key,value)
}})
const {balance,debit,grant}=await import("./app/credits.mjs")
const id='a'.repeat(24)
assert.equal((await balance(id)).free,10)
for(let i=9;i>=0;i--)assert.equal((await debit(id)).free,i)
assert.equal(await debit(id),null)
assert.equal((await grant(id,50,'TEST-01')).credits,50)
assert.equal(await grant(id,50,'TEST-01'),null)
assert.equal((await debit(id)).credits,49)
console.log('Trial, limit, grant and repeat payment checks passed')
