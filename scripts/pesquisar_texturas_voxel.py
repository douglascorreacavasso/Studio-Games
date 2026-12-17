"""Batch bridge for the user's local Pesquisador. No remote execution; explicit run only."""
import argparse, json, pathlib, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', type=pathlib.Path, default=ROOT/'local-voxel-research')
    ap.add_argument('--limit', type=int, default=5, choices=range(1,21))
    ap.add_argument('--block', action='append', default=[])
    args=ap.parse_args()
    catalog=json.loads((ROOT/'assets/voxel/block-catalog.json').read_text(encoding='utf-8'))
    args.out.mkdir(parents=True,exist_ok=True)
    done=0
    for b in catalog['blocks']:
        if not b['query'] or (args.block and b['id'] not in args.block): continue
        dest=args.out/(b['id'].split(':')[1]+'.json')
        if dest.exists(): continue
        payload={'acao':'pesquisa_rapida','alvo':b['query'],'quero':['imagem','texto'],'limite':20,'quem':'Studio Games / '+b['id'],'aula':False}
        req=urllib.request.Request('http://127.0.0.1:47910/api/pq',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json'},method='POST')
        try:
            with urllib.request.urlopen(req,timeout=180) as response:
                data=json.loads(response.read(10_000_001))
            if not isinstance(data,dict): raise ValueError('Resposta inesperada')
            result=data
            for key in ('result','data','resultado'):
                if isinstance(data.get(key),dict): result=data[key]; break
            if not isinstance(result.get('achados'),list) or not result.get('pesquisa_id'): raise ValueError('Resposta sem pesquisa_id e achados')
            tmp=dest.with_suffix('.tmp')
            tmp.write_text(json.dumps({'block':b['id'],'status':'research_returned_review_required','response':result},ensure_ascii=False,indent=2),encoding='utf-8')
            tmp.replace(dest)
            print(b['id'],len(result['achados']))
        except (OSError,ValueError) as exc:
            print('Interrompido:',b['id'],exc)
            return 1
        done+=1
        if done>=args.limit: break
    return 0
if __name__=='__main__': raise SystemExit(main())
