import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { publicFile, mime } from './tools/web-assets.mjs';
import { extname } from 'node:path';

const port = Number((process.env.PORT || '8080').trim());
const host = (process.env.HOST || '127.0.0.1').trim();
const server = createServer((req, res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{Allow:'GET, HEAD'}).end();
    try {
        const route = decodeURIComponent(req.url.split('?')[0]);
        if (!route.startsWith('/')) return res.writeHead(404).end();
        const key = route === '/' ? 'index.html' : route.slice(1);
        const file = publicFile(key);
        if (!file) return res.writeHead(404).end();
        const {size} = statSync(file);
        let start=0, end=size-1;
        const range=req.headers.range;
        if (range) {
            const parts=/^bytes=(\d*)-(\d*)$/.exec(range);
            if (parts) {
                start=parts[1] ? Number(parts[1]) : Math.max(0,size-Number(parts[2]));
                if(parts[1] && parts[2])end=Math.min(end,Number(parts[2]));
            }
            if (!parts || start>end) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
            res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
        }
        res.writeHead(range?206:200,{
            'Content-Type':mime[extname(file)] || 'text/plain; charset=utf-8',
            'Cache-Control':'no-cache','Accept-Ranges':'bytes','Content-Length':end-start+1
        });
        if(req.method==='HEAD'||!size)return res.end();
        const stream=createReadStream(file,{start,end});
        res.on('close',()=>stream.destroy());
        stream.on('error',()=>res.destroy()).pipe(res);
    } catch {
        res.writeHead(404).end();
    }
});
server.on('error', err => {
    console.error(err.code === 'EADDRINUSE' ? 'Porta ocupada. Feche o servidor anterior e tente de novo.' : err.message);
    process.exitCode = 1;
});
server.listen(port, host, () => {
    const url = 'http://localhost:' + server.address().port + '/';
    console.log('HINÁRIA V12 • ' + url + (host === '0.0.0.0' ? ' (LAN liberada)' : ''));
    if (process.platform === 'win32' && process.argv.includes('--open')) {
        execFile('explorer.exe', [url], () => {});
    }
});
