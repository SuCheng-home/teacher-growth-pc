export function decoded(value) {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
}

export function asObject(value) {
  const parsed = decoded(value);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
}

export function list(value) {
  const parsed = decoded(value);
  return Array.isArray(parsed) ? parsed : [];
}

export function textValue(value) {
  if (value == null || value === '—') return '';
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean).join('、');
  if (typeof value === 'object') {
    const primary = value.text ?? value.content ?? value.label ?? value.name ?? value.value ?? value.title;
    if (primary != null) return textValue(primary);
    return Object.entries(value).map(([k, v]) => k + ' ' + textValue(v)).join(' · ');
  }
  return String(value).trim();
}

export function stepsOf(value) {
  const parsed = decoded(value);
  const steps = Array.isArray(parsed) ? parsed : [parsed];
  return steps.map(textValue).filter(Boolean);
}

export function conclusionLabel(code) {
  return { 1: '该目标已达成', 2: '具备申报资格', 3: '待确认', 4: '暂不具备申报资格' }[code] || '';
}

function scoreOf(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const score = Number(value);
  return Number.isFinite(score) ? score : null;
}

export function records(value) {
  return list(value).filter(row => row && typeof row === 'object').map(row =>
    Object.entries(row).filter(([key, val]) =>
      !['数据ID', '创建时间', 'dataId', 'createTime'].includes(key) && textValue(val)
    ).map(([key, val]) => ({ key, value: textValue(val) }))
  ).filter(row => row.length);
}

export function criteria(structure) {
  const rows = [];
  for (const type of ['gates', 'scoreItems']) {
    list(structure && structure[type]).forEach((group, gi) => {
      list(group?.entries).forEach((item, i) => {
        if (!item || Number(item.isSum) === 1) return;
        const gate = type === 'gates';
        const title = gate ? item.checkItem || item.itemName : item.itemName;
        if (!title) return;
        const judge = ({ 1: 'pass', 2: 'pending', 3: 'fail' })[item.judge] || item.judge;
        const score = scoreOf(item.score);
        const fullScore = scoreOf(item.fullScore);
        rows.push({
          item, gate, title, score, fullScore,
          category: group.group || group.category || group.groupName || group.categoryName,
          groupKey: type + '-' + gi,
          key: [type, gi, item.standardItemId || item.itemId || item.id || i].join('-'),
          state: gate ? ({ pass: '已匹配', fail: '有差距', pending: '待核对' }[judge] || '待核对')
            : score == null ? '待核分' : '参考分 ' + score + (fullScore != null ? ' / ' + fullScore : ''),
          attention: gate ? judge !== 'pass' : score == null || (fullScore != null && score < fullScore),
          records: records(item.records)
        });
      });
    });
  }
  return rows;
}
