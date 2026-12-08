"""Loopback-only review workstation. Source data never enters the Vite bundle."""
import argparse
import hashlib
import hmac
import json
import mimetypes
import os
import secrets
import tempfile
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit, quote
from http.cookies import SimpleCookie
from archives import DEFAULT_SOURCE, read_archive, key_for, records, value
from forms import field_map, LABELS, school_history
from programs import PROGRAMS, BATCH

PRIVATE = Path.home() / 'Library/Application Support/TeacherGrowthReview'
UI = Path(__file__).resolve().parent.parent / '.review-build'
PREFIX = '/school-review-api/'


class Workbench:
    def __init__(self, path, directory):
        self.path, self.directory = path, directory
        self.directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.state_file = directory / 'reviews.json'
        self.state = json.loads(self.state_file.read_text()) if self.state_file.exists() else {}
        self.stamp = None
        self.profiles = {}

    def load(self):
        stamp = self.path.stat().st_mtime_ns
        if self.stamp != stamp:
            profiles = {}
            for row in read_archive(self.path):
                if not value(row, '身份证号'):
                    raise ValueError('档案中缺少教师唯一标识')
                ident = key_for(value(row, '学校编码'), value(row, '身份证号'))
                if ident in profiles:
                    raise ValueError('档案中存在重复教师标识')
                profiles[ident] = (row, records(row))
            self.profiles, self.stamp = profiles, stamp

    def batch(self, batch):
        return self.state.get(batch, {})

    def review(self, batch, ident):
        return self.batch(batch).get('reviews', {}).get(ident, {})

    def summary(self, batch):
        self.load()
        prog = PROGRAMS[batch]
        rows = []
        for ident, (row, evidence) in self.profiles.items():
            if value(row, '学校名称') == prog['school']:
                item = prog['adapter']['evaluate'](prog, row, evidence, self.review(batch, ident))
                rows.append(dict(item, id=ident))
        quota = self.batch(batch).get('quota', 0)
        return dict(rows=prog['adapter']['rank'](rows, quota), quota=quota, programs=[{'id': k, 'title': v['title'], 'batch': v['batch']} for k,v in PROGRAMS.items()],
                    program={k:v for k,v in prog.items() if k not in ('template','adapter')})

    def detail(self, batch, ident):
        self.load()
        row, evidence = self.profiles[ident]
        if value(row, '学校名称') != PROGRAMS[batch]['school']:
            raise KeyError(ident)
        review = dict(self.review(batch, ident))
        if 'excluded' not in review:
            review['excluded'] = [r['id'] for r in evidence if not PROGRAMS[batch]['adapter']['period'](r, row, PROGRAMS[batch]['asOf'])]
        fields, groups = PROGRAMS[batch]['adapter']['preview'](row, evidence, review)
        return dict(fields=fields, baseFields=field_map(row), education=review.get('education', school_history(row)), evidence=evidence, groups=groups, labels=LABELS, review=review,
                    missing=[k for k,v in fields.items() if not v])

    def persist(self, batch, change, ident=None):
        # Serialize requests and replace atomically. No in-memory mutation on disk failure.
        state = json.loads(json.dumps(self.state))
        dest = state.setdefault(batch, {})
        if ident:
            self.detail(batch, ident)
            current = dest.setdefault('reviews', {}).get(ident, {})
            if current.get('revision', 0) != change.get('revision', 0):
                raise ValueError('此人档案已被更新，请重新打开后再保存')
            review = {}
            prog = PROGRAMS[batch]
            for key, decision in change.get('checks', {}).items():
                if key not in prog['rules'] or decision.get('state') not in ('yes', 'no', 'wait') or not decision.get('note','').strip():
                    raise ValueError('请为人工核实结果填写依据')
                if key=='merit' and decision['state']=='yes' and decision.get('path') not in prog['paths']:
                    raise ValueError('请指定教学素质的核实途径')
                if key=='merit' and decision['state']=='yes' and decision['path']==prog['paths'][2]:
                    if decision.get('level') not in ('市级','省级','国家级') or not decision.get('classEvidence','').strip():
                        raise ValueError('任教实绩需核实省市及以上教学竞赛获奖，并填写班级教学质量依据')
                review.setdefault('checks', {})[key] = {k:str(v)[:2500] for k,v in decision.items() if k in ('note','state','path','level','prize','classEvidence')}
            review['texts'] = {k:str(change.get('texts', {}).get(k, '')).strip() for k,_,_ in prog['narratives']}
            for k,_,maximum in prog['narratives']:
                if maximum and len(review['texts'][k])>maximum:
                    raise ValueError('正文超过申报表字数上限')
            allowed = field_map(self.profiles[ident][0])
            review['fields'] = {k:str(v)[:200] for k,v in change.get('fields',{}).items() if k in allowed}
            education = change.get('education', [])
            if not isinstance(education, list) or len(education)>60 or any(not isinstance(line,list) or len(line)!=4 for line in education):
                raise ValueError('学习经历格式错误')
            review['education'] = [[str(v).strip()[:200] for v in line] for line in education if any(line)]
            review['studentWork'] = str(change.get('studentWork','')).strip()[:8000]
            review['excluded'] = list(set(change.get('excluded',[])) & {r['id'] for r in self.profiles[ident][1]})
            review['revision'] = current.get('revision', 0)+1
            dest['reviews'][ident] = review
        else:
            if change.get('quota') not in (0,1,2):
                raise ValueError('无效的学校名额')
            dest['quota'] = change['quota']
        with tempfile.NamedTemporaryFile(mode='w', dir=self.directory, delete=False, encoding='utf8') as temp:
            json.dump(state, temp, ensure_ascii=False)
        os.replace(temp.name,self.state_file)
        self.state = state


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def respond(self, status, data, mime='application/json; charset=utf-8', extra=None):
        if isinstance(data, dict):
            data = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        for key,val in (extra or {}).items():
            self.send_header(key,val)
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self.handle_request(False)

    def do_POST(self):
        self.handle_request(True)

    def handle_request(self, writing):
        host = self.headers.get('Host','')
        if host != self.server.host_port:
            return self.respond(403, {'error':'只允许本机评审入口'})
        path = urlsplit(self.path).path
        if not writing and path.startswith('/instance/') and len(path)==len('/instance/')+32:
            challenge = path.rsplit('/',1)[1]
            return self.respond(200, {'proof': hmac.new(self.server.secret.encode(), challenge.encode(), hashlib.sha256).hexdigest()})
        if not writing and path == '/open/' + self.server.secret:
            return self.respond(303,b'',extra={'Location':'/', 'Set-Cookie':'review_session='+self.server.secret+'; HttpOnly; SameSite=Strict; Path=/school-review-api/'})
        if not path.startswith(PREFIX):
            target = (UI / (path.lstrip('/') or 'index.html')).resolve()
            if writing or UI not in target.parents or not target.is_file():
                return self.respond(404, {'error':'未找到页面'})
            return self.respond(200,target.read_bytes(),mimetypes.guess_type(target.name)[0] or 'application/octet-stream')
        cookies = SimpleCookie(self.headers.get('Cookie',''))
        ticket = cookies.get('review_session')
        if not ticket or not secrets.compare_digest(ticket.value,self.server.secret):
            return self.respond(403,{'error':'请通过本机“打开校级评选.command”进入评审工作台。'})
        if writing and (self.headers.get('Content-Type','').split(';')[0]!='application/json' or
                        self.headers.get('Sec-Fetch-Site')=='cross-site'):
            return self.respond(403,{'error':'请求来源无效'})
        try:
            parts = path[len(PREFIX):].strip('/').split('/')
            batch, *tail = parts
            prog = PROGRAMS[batch]
            desk = self.server.desk
            if writing:
                size = int(self.headers.get('Content-Length','0'))
                if not 0 < size <= 200000:
                    raise ValueError('提交内容长度无效')
                data = json.loads(self.rfile.read(size))
                if tail == ['quota']:
                    desk.persist(batch,data)
                elif len(tail)==2 and tail[0]=='teachers':
                    desk.persist(batch,data,tail[1])
                else:
                    raise KeyError(path)
                return self.respond(200,{'saved':True})
            if not tail:
                return self.respond(200,desk.summary(batch))
            if tail[0]=='teachers' and len(tail) in (2,3):
                ident = tail[1]
                detail = desk.detail(batch,ident)
                if len(tail)==2:
                    return self.respond(200,detail)
                if tail[2]=='form':
                    row, evidence = desk.profiles[ident]
                    name = quote(value(row,'姓名')+'－培育对象推荐申报表.docx')
                    return self.respond(200, prog['adapter']['export'](prog,row,evidence,detail['review']),
                                        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                                        {'Content-Disposition':"attachment; filename*=UTF-8''"+name})
            raise KeyError(path)
        except FileNotFoundError:
            self.respond(503,{'error':'未找到教师档案或申报模板，请检查本机文件位置。'})
        except (ValueError, TypeError, AttributeError) as err:
            self.respond(400,{'error':str(err)})
        except KeyError:
            self.respond(404,{'error':'未找到该批次或教师'})
        except OSError:
            self.respond(503,{'error':'无法读写本机评审资料，请检查文件权限。'})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--source',type=Path,default=Path(os.environ.get('TEACHER_ARCHIVE_FILE',DEFAULT_SOURCE)))
    parser.add_argument('--private',type=Path,default=PRIVATE)
    parser.add_argument('--no-open',action='store_true')
    args = parser.parse_args()
    desk = Workbench(args.source,args.private)
    ticket = args.private / f'open-{args.port}.local'
    try:
        srv = HTTPServer(('127.0.0.1',args.port),Handler)
    except OSError:
        if ticket.is_file() and not args.no_open:
            from urllib.request import build_opener, HTTPCookieProcessor
            from http.cookiejar import CookieJar
            local_url = ticket.read_text().strip()
            if not local_url.startswith(f'http://127.0.0.1:{args.port}/open/'):
                raise
            opener = build_opener(HTTPCookieProcessor(CookieJar()))
            challenge = secrets.token_hex(16)
            with opener.open(f'http://127.0.0.1:{args.port}/instance/{challenge}',timeout=2) as response:
                proof = json.load(response)['proof']
            expected = hmac.new(local_url.rsplit('/',1)[-1].encode(),challenge.encode(),hashlib.sha256).hexdigest()
            if not secrets.compare_digest(proof,expected):
                raise RuntimeError('评审端口被其他服务占用')
            webbrowser.open(local_url)
            return
        raise
    srv.desk = desk
    srv.secret = secrets.token_urlsafe(32)
    srv.host_port = f'127.0.0.1:{args.port}'
    url = f'http://{srv.host_port}/open/{srv.secret}'
    ticket.touch(mode=0o600,exist_ok=True)
    ticket.write_text(url)
    if not args.no_open:
        webbrowser.open(url)
    print(f'校级评选已启动 http://{srv.host_port}',flush=True)
    try:
        srv.serve_forever()
    finally:
        ticket.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
