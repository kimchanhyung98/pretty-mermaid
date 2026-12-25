import { translate } from '../lang.mjs'

// Build Korean and English examples in the same order with matching links.
function build(t) {
  // Use Mermaid's canonical shape names and omit aliases.
  function shapes(title, entries) {
    const nodes = entries.map(([shape, ...label], i) =>
      '    N' + (i + 1) + '@{ shape: ' + shape + (label.length ? ', label: "' + t(...label) + '<br/>' + shape + '"' : '') + ' }')
    // Place two shapes per row so even unlabeled symbols can be located in source order.
    const columns = [0, 1].map(col => '    ' + nodes.flatMap((_, i) => i % 2 === col ? ['N' + (i + 1)] : []).join(' ~~~ '))
    const symbols = entries.flatMap(([shape, label], i) => {
      const row = Math.ceil((i + 1) / 2)
      return label ? [] : [t(row + '행 ' + (i % 2 ? '오른쪽 ' : '왼쪽 '), 'Row ' + row + (i % 2 ? ' right: ' : ' left: ')) + shape]
    })
    const note = t('보이지 않는 선 ~~~로 도형을 두 열에 배치합니다.', 'Invisible ~~~ links arrange the shapes in two columns.') +
      (symbols.length ? ' ' + symbols.join(' · ') : '')
    return { section: t('도형', 'Shapes'), title, source: ['flowchart TD', ...nodes, ...columns].join('\n'), note }
  }

  function links(title, lines, note) {
    return { section: t('연결선', 'Links'), detail: 'lines', title, source: 'flowchart LR\n    ' + lines.join('\n    '), note }
  }

  function layout(title, header, grouped, note) {
    const review = t('A[변경 요청] --> B["작업 | 코드 검토 | 테스트 확인"]', 'A[Change request] --> B["Task | Code review | Check the tests"]')
    const deploy = t('C[배포 승인] --> D["결과 | 배포 완료"]', 'C[Release approval] --> D["Result | Deployed"]')
    const body = grouped
      ? ['subgraph ' + t('개발', 'Development'), '    ' + review, 'end', 'subgraph ' + t('운영', 'Operations'), '    ' + deploy, 'end']
      : [review, deploy]
    return { section: t('배치', 'Layout'), title, note, source: [header, ...body, t('B -->|인계| C', 'B -->|Handoff| C')].join('\n    ') }
  }

  function cards(title, labels, note, section = t('선택 입력', 'Optional fields')) {
    const nodes = labels.map((label, i) => '    ' + String.fromCharCode(65 + i) + '["' + label + '"]')
    return { section, title, note, source: ['flowchart LR', ...nodes].join('\n') }
  }

  const examples = [
    shapes(t('기본 처리', 'Basic steps'), [['rect', '처리', 'Process'], ['rounded', '이벤트', 'Event'], ['stadium', '종료', 'Terminal'],
      ['fr-rect', '하위 절차', 'Subprocess'], ['diam', '조건', 'Decision']]),
    shapes(t('처리 구분', 'Process types'), [['notch-rect', '카드', 'Card'], ['lin-rect', '내부 처리', 'Internal process'],
      ['div-rect', '분할', 'Divided'], ['st-rect', '여러 처리', 'Multiple processes'], ['tag-rect', '태그', 'Tagged']]),
    shapes(t('시작과 종료', 'Start and stop'), [['circle', '시작', 'Start'], ['dbl-circ', '종료', 'Stop'], ['sm-circ'], ['fr-circ'], ['f-circ'], ['cross-circ']]),
    shapes(t('분기와 반복', 'Branches and loops'), [['hex', '준비', 'Prepare'], ['fork'], ['hourglass'], ['notch-pent', '반복', 'Loop'], ['tri', '추출', 'Extract']]),
    shapes(t('입력과 출력', 'Input and output'), [['lean-r', '입력', 'Input'], ['lean-l', '출력', 'Output'], ['sl-rect', '직접 입력', 'Manual input'],
      ['curv-trap', '표시', 'Display'], ['delay', '대기', 'Delay']]),
    shapes(t('수동 작업과 통신', 'Manual work and signals'), [['trap-b', '우선 처리', 'Priority'], ['trap-t', '수동 처리', 'Manual'],
      ['flip-tri', '보관', 'Archive'], ['bolt'], ['odd', '기타', 'Other']]),
    shapes(t('저장 장치', 'Storage'), [['cyl', '데이터베이스', 'Database'], ['datastore', '저장소', 'Data store'], ['h-cyl', '직접 접근', 'Direct access'],
      ['lin-cyl', '디스크', 'Disk'], ['win-pane', '메모리', 'Memory'], ['bow-rect', '저장 데이터', 'Stored data']]),
    shapes(t('문서', 'Documents'), [['doc', '문서', 'Document'], ['docs', '여러 문서', 'Documents'], ['tag-doc', '분류', 'Tagged'],
      ['lin-doc', '기록', 'Record'], ['flag', '테이프', 'Tape']]),
    shapes(t('사용 환경', 'People and platforms'), [['person', '사용자', 'User'], ['console', '콘솔', 'Console'], ['browser', '브라우저', 'Browser'],
      ['cloud', '클라우드', 'Cloud'], ['bucket', '버킷', 'Bucket'], ['folder', '폴더', 'Folder']]),
    shapes(t('본문과 주석', 'Text and notes'), [['text', '본문', 'Text'], ['brace', '왼쪽', 'Left'], ['brace-r', '오른쪽', 'Right'],
      ['braces', '양쪽', 'Both sides'], ['bang', '주의', 'Caution']]),
    {
      section: t('도형', 'Shapes'), title: t('아이콘 노드와 본문 아이콘', 'Icon nodes and inline icons'),
      source: `flowchart LR
    A@{ icon: "fas:house", form: "circle", label: "${t('홈', 'Home')}", pos: "b", h: 48 }
    A --> B["fas:fa-house ${t('홈으로 이동', 'Go to home')}"]`,
      note: t('두 표기 모두 로컬에 등록한 Font Awesome의 house 아이콘을 사용합니다.', 'Both forms use the Font Awesome house icon registered locally.'),
    },
    {
      section: t('도형', 'Shapes'), title: t('내장 이미지', 'Embedded image'),
      source: `flowchart LR
    A[${t('검사', 'Check')}] --> B
    B@{ img: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0OCA0OCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ij48Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSIyMiIgZmlsbD0iIzA0Nzg1NyIvPjxwYXRoIGQ9Im0xMiAyNCA4IDggMTYtMTYiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iNSIvPjwvc3ZnPg==", label: "${t('통과', 'Passed')}", pos: "b", w: 48, h: 48, constraint: "on" }`,
      note: t('이미지를 원문에 넣고 constraint: "on"으로 원래 가로세로 비율을 유지합니다.', 'The image is part of the source, and constraint: "on" keeps its aspect ratio.'),
    },
    links(t('화살표', 'Arrows'), t(['A -->|실선| B', 'C -.->|점선| D', 'E ==>|굵은 선| F'], ['A -->|Solid| B', 'C -.->|Dotted| D', 'E ==>|Thick| F']),
      t('화살촉은 도착점을 가리킵니다. 점선은 보조 경로, 굵은 선은 주요 경로를 나타낼 때 씁니다.', 'Arrowheads point to the target. Use dotted lines for secondary paths and thick lines for main paths.')),
    links(t('방향 없는 선', 'Undirected lines'), t(['A ---|실선| B', 'C -.-|점선| D', 'E ===|굵은 선| F'], ['A ---|Solid| B', 'C -.-|Dotted| D', 'E ===|Thick| F']),
      t('방향을 정하지 않은 관계에는 화살촉 없이 두 노드를 연결합니다.', 'Connect two nodes without an arrowhead when the relationship has no direction.')),
    links(t('끝점과 양방향', 'End markers and two-way links'), ['A --o B', 'C --x D', 'E <--> F', 'G o--o H', 'I x--x J'],
      t('o와 x는 원과 가위표를 그립니다. 양쪽에 같은 기호를 붙이면 두 끝에 표시합니다.', 'o draws a circle and x draws a cross. Put the same marker on both sides to show it at both ends.')),
    links(t('거리와 정렬', 'Distance and alignment'), t(['A[시작] ---> B[종료]', 'A --> C[검토]', 'C ~~~ B'], ['A[Start] ---> B[Finish]', 'A --> C[Review]', 'C ~~~ B']),
      t('하이픈을 늘려 단계를 벌리고 ~~~로 보이지 않는 연결을 만듭니다.', 'Add hyphens to widen the gap between steps, and use ~~~ for an invisible link.')),
    links(t('자기 연결과 여러 경로', 'Self-links and multiple paths'),
      t(['A[전송] -->|재시도| A', 'A -->|성공| B[기록]', 'A -.->|실패| B'], ['A[Send] -->|Retry| A', 'A -->|Success| B[Log]', 'A -.->|Failure| B']),
      t('같은 노드로 돌아가는 재시도와 두 노드 사이의 성공·실패 경로를 함께 표시합니다.', 'Shows a retry that returns to the same node, with success and failure paths between two nodes.')),
    links(t('분기와 합류', 'Split and merge'), t(['A[요청] --> B[검증] & C[기록]', 'B & C --> D[완료]'], ['A[Request] --> B[Validate] & C[Log]', 'B & C --> D[Done]']),
      t('&로 여러 출발점이나 도착점을 한 번에 지정합니다.', 'Use & to set several sources or targets at once.')),
    links(t('연결선별 스타일', 'Style a single link'),
      [...t(['A[대기] --> B[승인]', 'A --> C[반려]'], ['A[Pending] --> B[Approved]', 'A --> C[Rejected]']), 'linkStyle 1 stroke:#dc5965,stroke-width:3px'],
      t('연결선 번호는 0부터 시작합니다.', 'Link numbers start at 0.')),
    {
      section: t('텍스트', 'Text'), title: t('긴 문장과 줄바꿈', 'Long text and line breaks'),
      note: t('긴 내용은 카드 너비에 맞춰 줄을 바꿉니다. 직접 줄을 나누려면 <br/>를 사용합니다.', 'Long text wraps to the card width. Use <br/> to break a line yourself.'),
      source: t(`flowchart LR
    A["작업 | 변경 내용 검토 | 최근 5분간 수집한 요청을 이전 버전과 비교하고 실패한 요청의 원인을 확인합니다."] --> B["결과 | 검토 완료 | 통과 98건<br/>재시도 2건"]`,
      `flowchart LR
    A["Task | Review the change | Compare requests from the last 5 minutes with the previous version and find out why any failed."] --> B["Result | Review complete | 98 passed<br/>2 retried"]`),
    },
    {
      section: t('텍스트', 'Text'), title: t('마크다운 서식', 'Markdown formatting'),
      note: t('백틱으로 감싼 문구에서 **굵게**와 *기울임*을 사용합니다.', 'Use **bold** and *italic* inside text wrapped in backticks.'),
      source: t('flowchart LR\n    A["`**검토** 완료\n*승인* 요청`"] -->|"`**확인**`"| B["`버전 **v2.1**`"]',
        'flowchart LR\n    A["`**Review** complete\n*Approval* requested`"] -->|"`**Confirm**`"| B["`Version **v2.1**`"]'),
    },
    {
      section: t('텍스트', 'Text'), title: t('구분자와 특수 문자', 'Separators and special characters'),
      source: `flowchart LR
    A["A #124; B"] --> B["#quot;${t('승인', 'Approved')}#quot; (v2.1)"]`,
      note: t('본문 속 세로줄은 #124;로 입력합니다.', 'Write a vertical bar inside text as #124;.'),
    },
    layout(t('일반 흐름도', 'Plain flowchart'), 'flowchart LR', false,
      t('LR은 왼쪽에서 오른쪽으로 진행합니다. 인계는 두 단계 사이의 연결선에 표시합니다.', 'LR runs from left to right. The handoff appears on the link between the two steps.')),
    layout(t('그룹 흐름도', 'Grouped flowchart'), 'flowchart LR', true,
      t('subgraph와 end 사이에 같은 그룹에 속한 노드를 적습니다.', 'Write the nodes of a group between subgraph and end.')),
    layout(t('ELK 흐름도', 'ELK flowchart'), 'flowchart-elk LR', true,
      t('같은 그룹과 연결을 ELK 배치 엔진으로 그립니다.', 'Draws the same groups and links with the ELK layout engine.')),
    layout(t('스윔레인', 'Swimlane'), 'swimlane-beta LR', true,
      t('담당자나 조직마다 레인을 나누고 레인 사이의 인계를 선으로 잇습니다.', 'Gives each owner or team a lane and connects the handoff between lanes.')),
  ]

  const roles = [['시작점 | 원본 | 목표 | 기획', 'Start | Source | Goal | Plan'], ['작업 | 조건 | 사실 | 문제', 'Task | Decision | Fact | Issue'],
    ['결과 | 화면 | 액터 | 참여자', 'Result | Screen | Actor | Participant'], ['질문 | 답변 | 자료 조회', 'Question | Answer | Search'],
    ['응답 처리 | 후보 조회 | 노트 검색', 'Response | Lookup | Notes']].map(names => t(...names).split(' | '))

  return [
    {
      ...cards(t('제목이 있는 카드', 'Cards with a title'),
        t(['작업 | 변경 검토 | 테스트 확인', '작업 | 변경 검토', ' | 변경 검토 | 테스트 확인', '변경 검토'],
          ['Task | Review change | Check the tests', 'Task | Review change', ' | Review change | Check the tests', 'Review change']),
        t('타이틀(역할) | 제목 | 내용 순서입니다. Mermaid는 |를 글자로 표시하고 테마는 칸을 나누는 기호로 읽습니다.',
          'The order is role | title | note. Mermaid shows | as text, and the themes read it as a field separator.')),
      detail: 'rules',
    },
    cards(t('제목을 생략한 카드', 'Cards without a title'),
      t(['작업 | | 테스트 확인', '작업 |', ' | | 테스트 확인', ' | | '], ['Task | | Check the tests', 'Task |', ' | | Check the tests', ' | | ']),
      t('입력한 항목만 표시합니다. 세 칸을 모두 비우면 노드 ID를 표시합니다.', 'Only the fields you fill in appear. If all three are empty, the card shows the node ID.')),
    ...roles.map(names => cards(names.join(' · '), names.map(name => name + t(' | 예시 문구', ' | Example text')),
      t('타이틀에 역할을 적으면 그에 맞는 색과 아이콘이 결정됩니다.', 'The role in the first field sets the color and icon.'), t('역할', 'Roles'))),
    cards(t('사용자 지정 역할', 'Custom roles'),
      t(['보안 | 인증 서비스 | 토큰 확인', '결제 | 주문 서비스'], ['Security | Auth service | Verify the token', 'Payment | Order service']),
      t('목록에 없는 역할에는 중립색을 사용합니다.', 'Roles that are not in the list use a neutral color.'), t('역할', 'Roles')),
    {
      section: t('상태', 'States'), title: t('일반 · 강조 · 비활성', 'Default · Highlighted · Inactive'),
      source: `flowchart LR
    A["${t('작업 | 기본', 'Task | Default')}"]
    B["${t('작업 | 강조', 'Task | Highlighted')}"]:::hit
    C["${t('작업 | 비활성', 'Task | Inactive')}"]:::off`,
      note: t('강조할 노드에는 :::hit, 비활성 노드에는 :::off를 붙입니다.', 'Add :::hit to highlight a node and :::off to mark it inactive.'),
    },
    {
      section: t('상태', 'States'), title: t('그룹 안의 강조와 비활성', 'Highlighted and inactive nodes in a group'),
      note: t('그룹 안에서도 노드마다 강조와 비활성을 따로 지정할 수 있습니다.', 'Inside a group, you can still highlight or deactivate each node.'),
      source: `flowchart TD
    subgraph ${t('검토', 'Review')}
        A[${t('검사', 'Check')}] --> B["${t('결과 | 승인', 'Result | Approved')}"]:::hit
        A -.-> C[${t('보류', 'On hold')}]:::off
    end`,
    },
    {
      section: t('상태', 'States'), title: t('직접 지정한 색', 'Custom colors'),
      note: t('style로 지정한 바탕색, 테두리색, 글자색은 테마를 바꿔도 유지됩니다.', 'Fill, border, and text colors set with style stay the same in every theme.'),
      source: `flowchart LR
    A[${t('접수', 'Received')}] --> B[${t('완료', 'Done')}]
    style B fill:#0f5947,stroke:#36b891,color:#ffffff`,
    },
    ...examples,
    ...Object.entries({
      TD: t('위에서 아래로', 'top to bottom'), RL: t('오른쪽에서 왼쪽으로', 'right to left'), BT: t('아래에서 위로', 'bottom to top'),
    }).map(([direction, path]) => ({
      section: t('배치', 'Layout'), title: t('흐름 방향 ', 'Direction ') + direction,
      note: t('화살표가 ' + path + ' 진행합니다.', 'Arrows run from ' + path + '.'),
      source: 'flowchart ' + direction + '\n    ' + t('A[요청] --> B[검토] --> C[승인]', 'A[Request] --> B[Review] --> C[Approve]'),
    })),
    {
      section: t('배치', 'Layout'), title: t('시퀀스 참여자', 'Sequence participants'),
      note: t('actor와 participant로 참여자를 선언합니다. as 뒤에 표시할 이름이나 카드의 세 칸을 적습니다.',
        'Declare participants with actor and participant. After as, write a display name or the three card fields.'),
      source: t(`sequenceDiagram
    autonumber
    actor U as 사용자
    participant S as 보안 | 인증 서비스 | 토큰 확인
    U->>S: 로그인
    S-->>U: 인증 결과`, `sequenceDiagram
    autonumber
    actor U as User
    participant S as Security | Auth service | Verify the token
    U->>S: Sign in
    S-->>U: Auth result`),
    },
  ]
}

export const guide = { en: build(translate('en')), ko: build(translate('ko')) }
