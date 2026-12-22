// CI-only: exact known predecessor, official release tag and pinned digest.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('../desktop/updater.cjs');
const version='0.4.2',sha='fef713221506bc926d7b7c384f43a43107286d8b542b8ba3832aba924e8f0e4f';
(async()=>{
 const root=path.resolve(process.argv[2]);
 const response=await fetch('https://api.github.com/repos/'+U.repo+'/releases/tags/v'+version,{headers:{Accept:'application/vnd.github+json','User-Agent':'Studio-Games-Installer-QA'},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('GitHub release por tag indisponivel: '+response.status);
 const o=U.offerFrom(await response.json(),'0.4.1');
 assert.equal(o?.version,version);assert.equal(o.sha256,sha);assert.equal(o.size,103284741);
 const result=await U.verifiedDownload(o,root);
 fs.writeFileSync(path.join(root,'previous-release.json'),JSON.stringify(result,null,2));
 console.log(JSON.stringify({version:result.version,bytes:result.bytes,sha256:result.sha256}));
})().catch(e=>{console.error(e);process.exitCode=1;});
