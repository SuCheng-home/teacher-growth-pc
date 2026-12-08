export const DEFAULT_BATCH = 'young-teacher-2026-06';

export async function reviewRequest(batch, path = '', data) {
  const response = await fetch('/school-review-api/' + encodeURIComponent(batch) + path, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...(data ? {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    } : {})
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('本机档案服务尚未连接。可用「打开校级评选.command」进入，正式环境待接学校评审接口。');
  }
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || '读取评审资料失败');
  }
  return result;
}

export const GROUPS = [
  { key: 'pass', label: '已符合', mark: '✓', empty: '尚无已核实人选' },
  { key: 'wait', label: '待核实', mark: '◐', empty: '暂无待核实人员' },
  { key: 'fail', label: '不符合', mark: '×', empty: '暂无不符合人员' }
];

export const VIEWS = [
  { key: 'list', label: '评审名册' },
  { key: 'stage', label: '点将台' },
  { key: 'file', label: '评审案卷' }
];

export const STATE_NAMES = { yes: '符合', wait: '待核实', no: '不符合' };
