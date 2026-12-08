from datetime import date
import re
from io import BytesIO
from zipfile import ZipFile
from lxml import etree as xml
from archives import join, month, value

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
# Template table index, first writable row, row capacity.
SLOTS = {'honor': (2, 1, 5), 'teaching': (3, 2, 5), 'management': (3, 9, 5),
         'lesson': (4, 2, 4), 'contest': (4, 8, 4), 'award': (4, 14, 3), 'student': (4, 19, 3),
         'paper': (5, 1, 4), 'writing': (5, 6, 4), 'research': (5, 11, 3), 'course': (5, 15, 4)}
LABELS = {'honor': '综合表彰', 'teaching': '教学工作', 'management': '管理工作', 'lesson': '公开课与讲座',
          'contest': '教学竞赛', 'award': '个人专业获奖', 'student': '指导学生获奖', 'paper': '论文与论著',
          'writing': '论文案例获奖', 'research': '课题研究', 'course': '课程资源建设'}
BASIC = [('姓名', '性别'), ('民族', '出生年月'), ('政治面貌', '籍贯'), ('参加工作时间', '转正定级时间'),
         ('最高学历', '最高学位'), ('最高学历毕业时间', '毕业院校及专业'), ('专业技术职务', '聘任时间'), ('手机号码', '电子信箱')]
COVER = ['区域', '学校', '姓名', '任教学段', '任教学科', '填表日期']


def field_map(row):
    lookup = {'区域': '区名称', '学校': '学校名称', '任教学段': '学段', '任教学科': '主教学科',
              '出生年月': '出生日期', '最高学历毕业时间': '最高学历取得时间', '专业技术职务': '现专业技术职称名称',
              '手机号码': '手机号'}
    result = {label: value(row, lookup.get(label, label)) for label in COVER + [x for pair in BASIC for x in pair]}
    for key in ['出生年月', '参加工作时间', '转正定级时间', '最高学历毕业时间', '聘任时间']:
        result[key] = month(result[key])
    result['填表日期'] = date.today().strftime('%Y.%m')
    result['毕业院校及专业'] = join(value(row, '最高学历毕业院校'), value(row, '最高学历专业'))
    return result


def record_cells(rec):
    t, name, level, prize, unit, role = (rec[k] for k in ['time', 'title', 'level', 'prize', 'unit', 'role'])
    t = month(t)
    cat = rec['cat']
    if cat == 'honor':
        return [name, t, unit, level]
    if cat == 'lesson':
        return [t, name, rec['audience'], unit]
    if cat == 'contest':
        return [t, name, join(level, prize), unit]
    if cat in ('award', 'student'):
        return [t, join(name, level, prize), unit]
    if cat == 'research':
        return [join(t, month(rec['end'])), name, unit, role, '']
    if cat == 'paper':
        return [t, name, unit, rec['isbn'], role]
    if cat == 'course':
        return [t, name, prize, unit, role]
    return [t, name, join(level, prize), unit, role]


def supported_period(rec, row, as_of):
    if rec['cat'] == 'honor':
        return True
    when = rec['time']
    entry = value(row, '参加工作时间')
    if re.match(r'^\d{4}-\d{2}', when):
        if entry and when[:7] < entry[:7]:
            return False
        if when > as_of:
            return False
    return True


def school_history(row):
    history = []
    for item in row.get('学习经历') or []:
        if isinstance(item, dict):
            history.append([join(month(value(item, '开始时间')), month(value(item, '结束时间'))),
                            value(item, '学校', '毕业院校'), value(item, '所学专业', '专业'), value(item, '学业成绩')])
    return history


def assemble(row, evidence, review):
    fields = field_map(row)
    fields.update(review.get('fields', {}))
    groups = {k: [] for k in SLOTS}
    excluded = set(review.get('excluded', []))
    entry = value(row, '参加工作时间')
    for rec in evidence:
        if rec['id'] not in excluded:
            groups[rec['cat']].append(record_cells(rec))
    teaching = row.get('任职任教') or []
    for item in teaching:
        group = [value(item, '所教学期'), value(item, '任职学校'), join(value(item, '所教学科'), value(item, '所教年级')), value(item, '周课时'), value(item, '兼任工作')]
        semester = group[0]
        when = re.match(r'(\d{4})-\d{4}学年(第一|第二)学期', semester)
        if when:
            start_year = int(when[1])
            semester_month = f'{start_year}-09' if when[2]=='第一' else f'{start_year+1}-02'
            # Exclude future assignments and terms that ended before employment.
            end_month = f'{start_year+1}-01' if when[2]=='第一' else f'{start_year+1}-08'
            if semester_month > date.today().isoformat()[:7] or (entry and end_month < entry):
                continue
        if group not in groups['teaching']:
            groups['teaching'].append(group)
    for source, role, time, task in [('班主任工作', '班主任', '年度', '工作说明'), ('教研管理', '', '年份', '工作内容')]:
        for item in row.get(source) or []:
            groups['management'].append([value(item, time), value(item, '本人身份') or role, value(item, task)])
    return fields, groups


def set_text(paragraph, text):
    run = paragraph.find(W+'r')
    if run is None:
        run = xml.SubElement(paragraph, W+'r')
    nodes = list(paragraph.iter(W+'t'))
    if not nodes:
        nodes = [xml.SubElement(run, W+'t')]
    nodes[0].text = text
    for node in nodes[1:]:
        node.text = ''


def make_form(program, row, evidence, review):
    fields, groups = assemble(row, evidence, review)
    out = BytesIO()
    with ZipFile(program['template']) as origin, ZipFile(out, 'w') as target:
        doc = xml.fromstring(origin.read('word/document.xml'))
        body = doc.find(W+'body')
        tables = body.findall(W+'tbl')
        def cells(table, idx):
            return tables[table].findall(W+'tr')[idx].findall(W+'tc')
        def fill(cell, text):
            if text:
                set_text(cell.find(W+'p'), text)
        for i, field in enumerate(COVER):
            fill(cells(0, i)[1], fields[field])
        for i, pair in enumerate(BASIC):
            for col, field in zip([1, 3], pair):
                fill(cells(1, i)[col], fields[field])
        for p in body.findall(W+'p'):
            if '000000的的' in ''.join(p.itertext()):
                set_text(p, '')
        annex = []
        history = review.get('education', school_history(row))
        for i, values in enumerate(history[:4]):
            for cell, text in zip(cells(1, 9+i)[1:], values):
                fill(cell, text)
        if len(history)>4:
            annex.append(('主要学习经历', history[4:]))
        student_work = review.get('studentWork', '')
        if student_work:
            cell = cells(1, 13)[0]
            set_text(xml.SubElement(cell, W+'p'), student_work if len(student_work)<=220 else '详见附页')
            if len(student_work)>220:
                annex.append(('就读期间获奖、论文及毕业论文评价', [[line] for line in student_work.splitlines()]))
        for cat, (table, start, capacity) in SLOTS.items():
            for idx, values in enumerate(groups[cat][:capacity]):
                for cell, text in zip(cells(table, start+idx), values):
                    fill(cell, text)
            if len(groups[cat]) > capacity:
                annex.append((LABELS[cat], groups[cat][capacity:]))
        for i, (key, title, _) in enumerate(program['narratives']):
            text = review.get('texts', {}).get(key, '').strip()
            if not text:
                continue
            cell = cells(i+6, 0)[0]
            if len(text) > 300 or '\n' in text:
                fill(cell, '详见附页')
                annex.append((title, [[line] for line in text.splitlines()]))
            else:
                fill(cell, text)
        if annex:
            anchor = tables[10].getprevious()
            for label, rows in annex:
                p = xml.Element(W+'p')
                prop = xml.SubElement(p, W+'pPr')
                xml.SubElement(prop, W+'pageBreakBefore')
                set_text(p, '附页　' + label)
                anchor.addprevious(p)
                for values in rows:
                    p = xml.Element(W+'p')
                    set_text(p, '　'.join(v for v in values if v))
                    anchor.addprevious(p)
        for part in origin.infolist():
            target.writestr(part, xml.tostring(doc, encoding='UTF-8', xml_declaration=True, standalone=True)
                            if part.filename=='word/document.xml' else origin.read(part))
    return out.getvalue()
