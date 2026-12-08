import json
import tempfile
import unittest
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from lxml import etree as xml
from archives import read_archive, records, evaluate, rank_rows
from forms import make_form, W
from programs import PROGRAMS, BATCH
from service import Workbench

PROGRAM = PROGRAMS[BATCH]


class ReviewTests(unittest.TestCase):
    def test_birth_entry_and_unknown(self):
        row = {'出生日期':'1993-01-01', '参加工作时间':'2024-01'}
        result = evaluate(PROGRAM, row, [], {})
        self.assertEqual((result['status'],result['failed']),('fail',1))
        row['出生日期'] = '1993-01-02'
        result = evaluate(PROGRAM, row, [], {})
        self.assertEqual((result['dateHit'], result['status'], result['pending']), (True,'wait',4))
        row['进入现单位时间'] = '2025-08'
        self.assertEqual(evaluate(PROGRAM,row,[],{})['checks'][1]['state'],'wait')
        row['参加工作时间'] = '2023-12'
        self.assertEqual(evaluate(PROGRAM,row,[],{})['status'],'fail')

    def test_rank_ties_and_degree(self):
        base = dict(status='pass',failed=0,pending=0,proximity=0,dateHit=True,direct=True,highlight='材料')
        def candidate(label, path, degree):
            return dict(base,id=label,name=label,path=path,degree=degree,quality=(4,3))
        rows = [candidate('A','高中','硕士研究生'),candidate('B','高校','大学本科'),candidate('C','高中','大学本科')]
        ordered = rank_rows(rows,1)
        self.assertEqual([(x['rank'],x['recommend']) for x in ordered],[(1,'并列待议'),(1,'并列待议'),(3,'备选')])

    def test_dedupe_and_fields(self):
        item = {'时间':'2026-05-10','课题名称':'课程','级别':'市级','等级':'一等奖'}
        evidence = records({'赛课':[item], '赛课（学科类）':[item]})
        self.assertEqual(len(evidence),1)
        self.assertEqual(len(evidence[0]['sources']),2)

    def test_form_preserves_approval_and_annex(self):
        item = {'获奖时间':'2025-06','表彰单位':'学校'}
        row = {'姓名':'测试甲','综合表彰':[dict(item,表彰名称=f'表彰{i}') for i in range(7)]}
        review = {'studentWork':'就读期间论文记录','education':[['2020.09—2024.06','某大学','数学','优秀']]}
        output = make_form(PROGRAM,row,records(row),review)
        with ZipFile(PROGRAM['template']) as source, ZipFile(BytesIO(output)) as dest:
            for name in source.namelist():
                if name!='word/document.xml':
                    self.assertEqual(source.read(name),dest.read(name))
            old = xml.fromstring(source.read('word/document.xml'))
            new = xml.fromstring(dest.read('word/document.xml'))
            self.assertEqual(xml.tostring(old.find(W+'body').findall(W+'tbl')[-1]),xml.tostring(new.find(W+'body').findall(W+'tbl')[-1]))
            text=''.join(new.itertext())
            self.assertLess(text.index('附页　综合表彰'),text.index('十、单位意见'))
            self.assertIn('就读期间论文记录',text)
            self.assertIn('某大学',text)
            self.assertNotIn('000000的的',text)

    def test_storage_conflicts_and_proofs(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            source=root/'archive.json'
            row={'姓名':'同名','学校名称':PROGRAM['school'],'学校编码':'test'}
            source.write_text(json.dumps([dict(row,身份证号='a'),dict(row,身份证号='b')],ensure_ascii=False))
            desk=Workbench(source,root/'private')
            first,second=desk.summary(BATCH)['rows']
            self.assertNotEqual(first['id'],second['id'])
            invalid={'state':'yes','path':PROGRAM['paths'][2],'level':'校级','note':'班级记录'}
            with self.assertRaises(ValueError):
                desk.persist(BATCH,{'checks':{'merit':invalid}},first['id'])
            desk.persist(BATCH,{'fields':{'电子信箱':'a@example.test'}},first['id'])
            with self.assertRaises(ValueError):
                desk.persist(BATCH,{},first['id'])
            self.assertEqual(desk.detail(BATCH,second['id'])['fields']['电子信箱'],'')
            self.assertEqual(Workbench(source,root/'private').detail(BATCH,first['id'])['fields']['电子信箱'],'a@example.test')

    def test_repair_escapes_without_rewriting_source(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'archive.json'
            raw='[{"姓名":"a\\q","备注":"a\\nb"}]'
            path.write_text(raw)
            self.assertEqual(read_archive(path),[{'姓名':r'a\q','备注':'a\nb'}])
            self.assertEqual(path.read_text(),raw)


if __name__ == '__main__':
    unittest.main()
