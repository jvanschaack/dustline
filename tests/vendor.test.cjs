const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');

test('offline Three.js build and MIT notice match the pinned npm package',()=>{
  // Normalize Windows checkouts before comparing the two npm package members.
  const html=readFileSync(join(__dirname,'..','Dustline.html'),'utf8').replace(/\r\n/g,'\n');
  const sha256=s=>createHash('sha256').update(s).digest('hex');
  const source=html.match(/<script data-vendor="three@0\.160\.0">\n([\s\S]+?)\n<\/script>/);
  const notice=html.match(/<!-- Three\.js 0\.160\.0 [^\n]+\n([\s\S]+?)-->/);
  assert.ok(source&&notice);
  assert.equal(sha256(source[1]),'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa');
  assert.equal(sha256(notice[1]),'852e0e8699169bf9f6fdc6bda3e682d078dcbc738b5d33e74df594721bff271d');
});
