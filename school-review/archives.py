import hashlib
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

DEFAULT_SOURCE = Path.home() / 'Library/Containers/com.tencent.qq/Data/Downloads/十三中转换后的教师数据.json'


def read_archive(path):
    raw = path.read_text(encoding='utf-8-sig')
    # Only fix invalid escapes reported by the JSON parser, leaving valid escape sequences intact.
    for _ in range(32):
        try:
            data = json.loads(raw)
            if not isinstance(data, list) or not all(isinstance(row, dict) for row in data):
                raise ValueError('档案根节点须为教师记录列表')
            return data
        except json.JSONDecodeError as err:
            if err.msg != 'Invalid \\escape':
                raise ValueError(f'教师档案格式错误，第 {err.lineno} 行') from err
            raw = raw[:err.pos] + '\\' + raw[err.pos:]
    raise ValueError('教师档案中的非法转义过多')


def value(row, *keys):
    for key in keys:
        item = row.get(key)
        if isinstance(item, (str, int, float)) and str(item).strip():
            return str(item).strip()
    return ''


def month(text):
    match = re.match(r'^(\d{4})[-./年](\d{1,2})(?:\D|$)', text)
    if match and 1 <= int(match[2]) <= 12:
        return f'{match[1]}.{int(match[2]):02}'
    return text


def key_for(*values):
    return hashlib.sha256('\x1f'.join(values).encode()).hexdigest()[:24]


def join(*items):
    return ' · '.join(filter(None, items))


# Source group, title, time, level, prize, body. Alias fields follow the priority shown.
CATEGORIES = {
    'honor': ('综合表彰', '表彰名称', '获奖时间 获得时间', '表彰级别', '', '表彰单位'),
    'lesson': ('公开课与讲座', '课题名称 课题（获奖）名称', '时间', '级别', '', '组织单位'),
    'contest': ('教学竞赛', '课题名称 名称', '时间', '级别', '等级', '组织单位'),
    'award': ('个人专业获奖', '获奖名称', '获奖时间', '获奖级别 获奖分类等级', '获奖等级', '颁发单位 组织单位'),
    'student': ('指导学生获奖', '获奖名称', '获奖时间', '级别', '等级', '组织单位'),
    'paper': ('论文与论著', '论文名称 论著名称', '论文发表时间 出版时间 论文获奖/发表/出版时间', '级别', '', '报刊（出版社）名称 出版社名称'),
    'writing': ('论文案例获奖', '论文/案例名称 论文名称', '论文获奖时间 论文获奖/发表/出版时间', '获奖级别', '获奖等级 奖项', '颁奖单位 主办或主管单位'),
    'research': ('课题研究', '课题名称', '立项时间', '级别 课题级别', '', '立项单位'),
    'course': ('课程资源建设', '课程名称 资源名称 名称', '建设时间', '级别', '获奖情况', '主办单位')
}


def category(source, item):
    if '历史版本' in source and ('公开课' in source or '竞赛' in source):
        kind = value(item, '类型', '类别')
        if re.search('赛课|基本功|优质课比赛|竞赛', kind):
            return 'contest'
        return 'lesson' if '公开课' in kind else None
    if '论文发表或获奖' in source:
        kind = value(item, '论文获奖/发表/出版')
        return 'writing' if '获奖' in kind else 'paper' if re.search('发表|出版', kind) else None
    patterns = [('综合表彰', 'honor'), ('公开课|讲座', 'lesson'), ('赛课|^基本功$|数字化教学类评比', 'contest'),
                ('指导学生获奖', 'student'), ('个人.*获奖|成果奖', 'award'), ('论文发表|论著出版', 'paper'),
                ('论文/案例获奖', 'writing'), ('规划课题', 'research'), ('课程建设|资源建设', 'course')]
    return next((cat for pattern, cat in patterns if re.search(pattern, source)), None)


def attachments(item):
    files = []
    for key, raw in item.items():
        if not any(word in key for word in ('证明', '证书', '课题结题材料')):
            continue
        try:
            values = json.loads(raw) if isinstance(raw, str) else raw
        except ValueError:
            values = [{'attachmentKey': raw}]
        for file in values if isinstance(values, list) else []:
            if not isinstance(file, dict):
                continue
            url = value(file, 'attachmentKey')
            files.append({'name': value(file, 'fileName') or key,
                          'url': url if url.startswith('https://') else ''})
    return files


def records(row):
    result = {}
    for source, items in row.items():
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            cat = category(source, item)
            if not cat:
                continue
            _, *fields = CATEGORIES[cat]
            title, time, level, prize, unit = [value(item, *field.split()) for field in fields]
            if not title:
                continue
            ident = key_for(cat, re.sub(r'\s+', '', title), time)
            rec = result.setdefault(ident, dict(id=ident, cat=cat, title=title, time=time, sources=[], attachments=[]))
            for field, val in [('level', level), ('prize', prize), ('unit', unit),
                               ('role', value(item, '本人承担情况', '编著情况', '本人身份')),
                               ('end', value(item, '课题结题时间')), ('audience', value(item, '授课对象及人数')),
                               ('isbn', value(item, '刊物号'))]:
                if not rec.get(field):
                    rec[field] = val
            for file in attachments(item):
                if file not in rec['attachments']:
                    rec['attachments'].append(file)
            if source not in rec['sources']:
                rec['sources'].append(source)
    return sorted(result.values(), key=lambda r: r['time'], reverse=True)


def dimensions(rec):
    level = rec.get('level', '')
    rank = next((score for label, score in [('国家', 5), ('全国', 5), ('省', 4), ('市', 3), ('区', 2), ('校', 1)] if label in level), 0)
    prize = next((score for label, score in [('特等', 4), ('一等', 3), ('二等', 2), ('三等', 1)] if label in rec.get('prize', '')), 0)
    return rank, prize


def archive_merit(rec, entry, cutoff):
    if not entry or not (entry <= rec['time'].replace('.', '-') <= cutoff):
        return False
    return (rec['cat'] == 'contest' or
            (rec['cat'] == 'award' and re.search('基本功|优质课|技能大赛|教学竞赛', rec['title']))) and dimensions(rec)[0] >= 3 and bool(rec['prize'] or re.search('奖', rec['title']))


def merit_path(program, rec, entry):
    if archive_merit(rec, entry, program['asOf']):
        return program['paths'][2]
    if not entry or not rec['time'] or month(rec['time']).replace('.', '-') >= entry:
        return ''
    name = rec['title']
    if rec['cat'] not in ('award', 'contest', 'honor'):
        return ''
    if (re.search('高中|中学生', name) and re.search('奥林匹克|学科竞赛', name)
            and dimensions(rec)[0] >= 4 and (dimensions(rec)[1] >= 3 or '一等奖' in name)):
        return program['paths'][0]
    if re.search('优秀学生干部|优秀大学生|优秀研究生|师范生.*基本功.*一等奖', name):
        return program['paths'][1]
    return ''


def valid_day(text):
    try:
        return date.fromisoformat(text).isoformat()
    except ValueError:
        return ''


def evaluate(program, row, evidence, review):
    birth = valid_day(value(row, '出生日期'))
    entry = value(row, '参加工作时间')
    unit_entry = value(row, '进入现单位时间')
    valid_entry = re.fullmatch(r'\d{4}-(0[1-9]|1[0-2])', entry)
    first_month = f"{program['entryYear']}-01"
    entry_state = 'wait'
    if valid_entry and entry <= program['asOf'][:7]:
        entry_state = 'yes' if entry >= first_month else 'no'
        if unit_entry and month(unit_entry) != month(entry) and entry_state == 'yes':
            entry_state = 'wait'
    matches = [r for r in evidence if merit_path(program, r, entry)]
    auto = {
        'birth': (('yes' if birth > program['cutoff'] else 'no') if birth else 'wait', birth or '档案缺少出生日期'),
        'entry': (entry_state, join('参加工作：' + (entry or '未记录'), '进入现单位：' + unit_entry if unit_entry else '')),
        'regular': ('wait', '档案未记录转正结论'), 'ethics': ('wait', '需核实师德及履职表现'),
        'merit': ('wait', join(matches[0]['title'], '班级教学质量待核' if merit_path(program,matches[0],entry)==program['paths'][2] else '获奖时学习阶段待核') if matches else '需核实任一途径的证明材料'),
        'future': ('wait', '需核实未来三年发展潜力')
    }
    checks = []
    for code, (label, rule) in program['rules'].items():
        decision = review.get('checks', {}).get(code, {})
        state, source = auto[code]
        checks.append(dict(code=code, label=label, rule=rule, state=decision.get('state', state),
                           source=source, note=decision.get('note', ''), manual=bool(decision), auto=state))
    failed = [c for c in checks if c['state'] == 'no']
    pending = [c for c in checks if c['state'] == 'wait']
    status = 'fail' if failed else 'wait' if pending else 'pass'
    school_merit = review.get('checks', {}).get('merit', {})
    route = school_merit.get('path', '') if school_merit.get('state') == 'yes' else ''
    merits = sorted(matches, key=dimensions, reverse=True)
    # A verified manual achievement and its path carry the school-confirmed level and prize.
    quality = dimensions(school_merit) if route else (0, 0)
    verified_path = [r for r in merits if merit_path(program,r,entry)==route]
    if verified_path:
        quality = max(quality, dimensions(verified_path[0]))
    reference = sorted(evidence, key=lambda r: (dimensions(r), r['time']), reverse=True)
    proximity = 0
    if auto['birth'][0] == 'no':
        proximity += (date.fromisoformat(program['cutoff']) - date.fromisoformat(birth)).days + 1
    if auto['entry'][0] == 'no':
        proximity += (date.fromisoformat(first_month + '-01') - date.fromisoformat(entry + '-01')).days
    primary = (merits or reference or [{}])[0]
    photo = value(row, '教师头像')
    return dict(name=value(row, '姓名'), subject=value(row, '主教学科') or '学科未录入',
                degree=value(row, '最高学历'), birth=birth, entry=entry, stage=value(row, '学段'),
                status=status, checks=checks, failed=len(failed), pending=len(pending), dateHit=auto['birth'][0]=='yes' and bool(valid_entry) and first_month<=entry<=program['asOf'][:7],
                reason='；'.join(c['label'] for c in failed or pending), path=route,
                photo=photo if urlsplit(photo).scheme=='https' else '',
                highlight=school_merit.get('note', '') if route else join(primary.get('title'), primary.get('level'), primary.get('prize')),
                direct=bool(merits or route), quality=quality, proximity=proximity, evidenceCount=len(evidence))


def rank_rows(rows, quota):
    # Pareto tiers: different verified pathways remain tied unless comparable within a path.
    eligible = [r for r in rows if r['status'] == 'pass']
    remaining = eligible[:]
    position = 1
    while remaining:
        def dominates(a, b):
            if a['path'] != b['path']:
                return False
            a_degree = '研究生' in a['degree']
            b_degree = '研究生' in b['degree']
            return (tuple(a['quality']), a_degree) > (tuple(b['quality']), b_degree)
        tier = [r for r in remaining if not any(dominates(other, r) for other in remaining)]
        for r in tier:
            r['rank'] = position
            r['recommend'] = ('名额待确认' if not quota else '并列待议' if position <= quota < position+len(tier)-1
                              else '优先推荐' if position <= quota else '备选')
        remaining = [r for r in remaining if r not in tier]
        position += len(tier)
    group = {'pass': 0, 'wait': 1, 'fail': 2}
    return sorted(rows, key=lambda r: (group[r['status']], r.get('rank', 0), r['failed'], r['proximity'] if r['status']=='fail' else 0, not r['dateHit'],
                                      not r['direct'], r['pending'], not bool(r['highlight']), r['name'], r['id']))
