/**
 * 零依赖纯前端 .docx 官方原表填充与导出器
 * 基于浏览器原生 DecompressionStream / DOMParser 读取官方《附件1》Word 模板，
 * 精准写入封面、基本情况、学习经历、综合表彰、教学与管理、教学实绩、教科研、四项正文，
 * 保留最后一页单位意见原样不动，自动清理模板占位乱码并触发 .docx 下载。
 */

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

/* -------------------- 极简 ZIP 解压与打包（支持 Deflate-Raw 读取 + Store 写入） -------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

async function inflateRaw(compressed) {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressed);
  writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function readZipEntries(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  const bytes = new Uint8Array(arrayBuffer);
  const decoder = new TextDecoder('utf-8');

  // 从末尾定位 End of Central Directory (0x06054b50)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error('模板文件不是有效的 Word (.docx) 压缩包');

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const entries = [];

  for (let i = 0; i < cdEntries; i++) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);
    const name = decoder.decode(bytes.slice(cdOffset + 46, cdOffset + 46 + nameLen));

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawData = bytes.slice(dataStart, dataStart + compSize);

    let data;
    if (method === 0) {
      data = rawData;
    } else if (method === 8) {
      data = await inflateRaw(rawData);
    } else {
      throw new Error(`不支持的压缩方式: ${method}`);
    }

    entries.push({ name, data });
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function writeZipStore(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const cdHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cdHeader.set(nameBytes, 46);

    centralParts.push(cdHeader);
    offset += localHeader.length + data.length;
  }

  const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + cdSize + 22;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of [...localParts, ...centralParts, eocd]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

/* -------------------- Word XML 填充逻辑（精准映射《附件1》各表槽位） -------------------- */

function directChildren(el, localName) {
  return Array.from(el.childNodes).filter((n) => n.nodeType === 1 && n.localName === localName);
}

function setParagraphText(doc, paragraph, text) {
  if (!paragraph) return;
  let run = directChildren(paragraph, 'r')[0];
  if (!run) {
    run = doc.createElementNS(W_NS, 'w:r');
    paragraph.appendChild(run);
  }
  const tNodes = Array.from(paragraph.getElementsByTagNameNS(W_NS, 't'));
  if (tNodes.length === 0) {
    const t = doc.createElementNS(W_NS, 'w:t');
    t.setAttribute('xml:space', 'preserve');
    t.textContent = text;
    run.appendChild(t);
  } else {
    tNodes[0].setAttribute('xml:space', 'preserve');
    tNodes[0].textContent = text;
    for (let i = 1; i < tNodes.length; i++) {
      tNodes[i].textContent = '';
    }
  }
}

function fillCell(doc, cell, text) {
  if (!cell || !text) return;
  const p = directChildren(cell, 'p')[0] || cell.appendChild(doc.createElementNS(W_NS, 'w:p'));
  setParagraphText(doc, p, String(text));
}

function fillMultilineCell(doc, cell, text) {
  if (!cell || !text) return;
  const lines = String(text).split(/\r?\n/).filter((l) => l.trim() !== '');
  if (!lines.length) return;
  const firstP = directChildren(cell, 'p')[0] || cell.appendChild(doc.createElementNS(W_NS, 'w:p'));
  setParagraphText(doc, firstP, lines[0]);
  for (let i = 1; i < lines.length; i++) {
    const p = doc.createElementNS(W_NS, 'w:p');
    setParagraphText(doc, p, lines[i]);
    cell.appendChild(p);
  }
}

function formatMonth(val = '') {
  const m = String(val).match(/^(\d{4})[-./](\d{1,2})/);
  return m ? `${m[1]}.${m[2].padStart(2, '0')}` : val;
}

const COVER_KEYS = ['区域', '学校', '姓名', '任教学段', '任教学科', '填表日期'];
const BASIC_PAIRS = [
  ['姓名', '性别'],
  ['民族', '出生年月'],
  ['政治面貌', '籍贯'],
  ['参加工作时间', '转正定级时间'],
  ['最高学历', '最高学位'],
  ['最高学历毕业时间', '毕业院校及专业'],
  ['专业技术职务', '聘任时间'],
  ['手机号码', '电子信箱']
];

export async function generateDeclarationDocx(teacher, draft, templateUrl = '/templates/young-teacher-form.docx') {
  const res = await fetch(templateUrl);
  if (!res.ok) throw new Error('未能读取官方申报表模板文件');
  const buf = await res.arrayBuffer();
  const entries = await readZipEntries(buf);

  const docEntry = entries.find((e) => e.name === 'word/document.xml');
  if (!docEntry) throw new Error('模板缺少 word/document.xml');

  const xmlText = new TextDecoder('utf-8').decode(docEntry.data);
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const body = doc.getElementsByTagNameNS(W_NS, 'body')[0];
  const tables = directChildren(body, 'tbl');

  const getCells = (tblIdx, rowIdx) => {
    const tbl = tables[tblIdx];
    if (!tbl) return [];
    const rows = directChildren(tbl, 'tr');
    const row = rows[rowIdx];
    return row ? directChildren(row, 'tc') : [];
  };

  // 1. 封面（表 0）
  COVER_KEYS.forEach((key, idx) => {
    const cells = getCells(0, idx);
    if (cells[1]) fillCell(doc, cells[1], draft.cover[key] || '');
  });

  // 2. 基本情况（表 1，行 0-7）
  BASIC_PAIRS.forEach((pair, idx) => {
    const cells = getCells(1, idx);
    if (cells[1]) fillCell(doc, cells[1], draft.basic[pair[0]] || '');
    if (cells[3]) fillCell(doc, cells[3], draft.basic[pair[1]] || '');
  });

  // 清理官方原件中的占位乱码段落 "000000的的 分分位费的"
  Array.from(body.getElementsByTagNameNS(W_NS, 'p')).forEach((p) => {
    if ((p.textContent || '').includes('000000')) {
      setParagraphText(doc, p, '');
    }
  });

  // 3. 主要学习经历（表 1，行 9-12）
  (draft.education || []).slice(0, 4).forEach((edu, idx) => {
    const cells = getCells(1, 9 + idx);
    const vals = [edu.起止时间, edu.学校, edu.所学专业, edu.学业成绩];
    vals.forEach((v, cIdx) => {
      if (cells[cIdx + 1]) fillCell(doc, cells[cIdx + 1], v || '');
    });
  });

  // 4. 就读期间主要奖项与论文（表 1，行 13）
  if (draft.studentWork) {
    const cells = getCells(1, 13);
    if (cells[0]) {
      const p = doc.createElementNS(W_NS, 'w:p');
      setParagraphText(doc, p, draft.studentWork);
      cells[0].appendChild(p);
    }
  }

  // 5. 二、综合表彰（表 2，起始行 1，最多 5 行）
  (teacher.综合表彰 || []).slice(0, 5).forEach((h, idx) => {
    const cells = getCells(2, 1 + idx);
    [h.表彰名称, formatMonth(h.获奖时间), h.表彰单位, h.表彰级别].forEach((v, c) => fillCell(doc, cells[c], v));
  });

  // 6. 三、教育教学主要工作（表 3：教学起始行 2，管理起始行 9）
  (teacher.任职任教 || []).slice(0, 5).forEach((t, idx) => {
    const cells = getCells(3, 2 + idx);
    [t.所教学期, t.任职学校, `${t.所教学科} ${t.所教年级}`.trim(), t.周课时, t.兼任工作].forEach((v, c) => fillCell(doc, cells[c], v));
  });
  (teacher.班主任工作 || []).slice(0, 5).forEach((m, idx) => {
    const cells = getCells(3, 9 + idx);
    [m.年度, m.本人身份, m.工作说明].forEach((v, c) => fillCell(doc, cells[c], v));
  });

  // 7. 四、教学实绩（表 4：公开课行 2，赛课行 8，个人专业获奖行 14，指导学生行 19）
  (teacher.公开课与讲座 || []).slice(0, 4).forEach((l, idx) => {
    const cells = getCells(4, 2 + idx);
    [formatMonth(l.时间), l.课题名称, l.授课对象及人数, l.组织单位].forEach((v, c) => fillCell(doc, cells[c], v));
  });
  (teacher.教学竞赛 || []).slice(0, 4).forEach((ct, idx) => {
    const cells = getCells(4, 8 + idx);
    [formatMonth(ct.时间), ct.课题名称, `${ct.级别 || ''}${ct.等级 || ''}`, ct.组织单位].forEach((v, c) => fillCell(doc, cells[c], v));
  });
  (teacher.个人专业获奖 || []).slice(0, 3).forEach((aw, idx) => {
    const cells = getCells(4, 14 + idx);
    [formatMonth(aw.获奖时间), `${aw.获奖名称}（${aw.获奖级别 || ''}${aw.获奖等级 || ''}）`, aw.颁发单位].forEach((v, c) => fillCell(doc, cells[c], v));
  });
  (teacher.指导学生获奖 || []).slice(0, 3).forEach((st, idx) => {
    const cells = getCells(4, 19 + idx);
    [formatMonth(st.获奖时间), `${st.获奖名称}（${st.级别 || ''}${st.等级 || ''}）`, st.组织单位].forEach((v, c) => fillCell(doc, cells[c], v));
  });

  // 8. 五、教育教学研究（表 5：论文发表行 1，论文获奖行 6，课题研究行 11，课程资源行 15）
  (teacher.论文与论著 || []).slice(0, 4).forEach((p, idx) => {
    const cells = getCells(5, 1 + idx);
    [formatMonth(p.论文发表时间), p.论文名称, p.报刊名称, p.刊物号, p.本人承担情况].forEach((v, c) => fillCell(doc, cells[c], v));
  });
  (teacher.论文案例获奖 || []).slice(0, 4).forEach((w, idx) => {
    const cells = getCells(5, 6 + idx);
    [formatMonth(w.论文获奖时间), w.论文名称, `${w.获奖级别 || ''}${w.获奖等级 || ''}`, w.颁奖单位, w.本人承担情况].forEach((v, c) => fillCell(doc, cells[c], v));
  });
  (teacher.课题研究 || []).slice(0, 3).forEach((r, idx) => {
    const cells = getCells(5, 11 + idx);
    [`${formatMonth(r.立项时间)}${r.课题结题时间 ? '—' + r.课题结题时间 : ''}`, r.课题名称, r.立项单位, r.本人承担情况].forEach((v, c) => fillCell(doc, cells[c], v));
  });
  (teacher.课程资源建设 || []).slice(0, 4).forEach((cItem, idx) => {
    const cells = getCells(5, 15 + idx);
    [formatMonth(cItem.建设时间), cItem.课程名称, cItem.获奖情况, cItem.主办单位, cItem.本人承担情况].forEach((v, c) => fillCell(doc, cells[c], v));
  });

  // 9. 六~九、正文与推荐意见（表 6, 7, 8, 9，保留表 10 最后一页不动）
  const narrativeKeys = ['case', 'plan', 'mentor', 'principal'];
  narrativeKeys.forEach((key, idx) => {
    const text = (draft.narratives && draft.narratives[key]) || '';
    const cells = getCells(6 + idx, 0);
    if (cells[0] && text) {
      fillMultilineCell(doc, cells[0], text);
    }
  });

  const serialized = new XMLSerializer().serializeToString(doc);
  docEntry.data = new TextEncoder().encode(serialized);

  const outBytes = writeZipStore(entries);
  const blob = new Blob([outBytes], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });

  const fileName = `${teacher.姓名}-南京市优秀青年教师培育对象推荐申报表.docx`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return fileName;
}
