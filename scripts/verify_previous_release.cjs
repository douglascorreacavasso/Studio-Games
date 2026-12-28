// CI only: exercise actual production update discovery/download against the published v0.4.2 release.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('../desktop/updater.cjs');
(async()=>{const root=path.resolve(process.argv[2]),o=await U.checkLatest('0.4.0');assert.equal(o?.version,'0.4.2');assert.equal(o.sha256,'fef713221506bc926d7b7c384f43a43107286d8b542b8ba3832aba924e8f0e4f');const result=await U.verifiedDownload(o,root);fs.writeFileSync(path.join(root,'previous-release.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({version:result.version,bytes:result.bytes,sha256:result.sha256}));})().catch(e=>{console.error(e);process.exitCode=1;});
