# Pretty Mermaid 가이드

[English](samples.md) | **한국어**

[전체 가이드 열기](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko)

[00 디자인 가이드](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#guide)에서 선택 입력, 역할, 상태, 도형, 연결선, 텍스트, 배치 예제를 볼 수 있다.
가이드의 기본 언어는 영어이며 이 문서의 링크는 한국어로 열린다.
사이드바에서 **English**를 선택하면 같은 예제를 영어로 볼 수 있다.
사이드바에서 예제를 고르고 **Mermaid 비교**를 누르면 같은 원문으로 그린 두 그림이 표시된다.
다른 예제나 테마를 선택해도 비교 상태가 유지된다.
그림 아래에서 원문을 복사할 수 있다.

아래 링크는 배포된 가이드에 연결된다.
로컬에서는 저장소 루트에서 `node guide/build.mjs`를 실행하고 `_site/index.html`을 연다.
배포 일정과 지표는 이해를 돕기 위한 예시다.
구형 상태도는 `stateDiagram-v2`로 다시 그린다.

## 흐름과 상호작용

### [흐름도 LR · 단계 배포 결정](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#rollout)

```mermaid
flowchart LR
    A["작업 | 새 버전 배포 | 요청의 10%에 먼저 적용"]:::hit ==> B["조건 | 오류율이 1% 미만인가? | 지난 5분간의 요청 비교"]
    B ==>|"예"| C["결과 | 전체 배포 | 적용 범위를 100%로 확대"]:::hit
    B -->|"아니요"| D["문제 | 이전 버전 복구 | 새 버전으로 가는 요청 차단"]
```

### [흐름도 TD · 배포 승인 흐름](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#approval)

```mermaid
flowchart TD
    %% id: approval
    accTitle: 배포 승인 흐름
    accDescr: 자동 검사를 통과한 변경만 단계 배포하고, 실패하거나 오류가 늘면 수정하거나 되돌린다.
    A["시작점 | 변경 요청 | 코드 또는 설정 변경"]:::hit --> B["작업 | 자동 검사 | 테스트와 보안 검사를 함께 실행한다."]
    B --> C["조건 | 모두 통과했는가? | 실패한 검사가 없어야 한다."]
    C -->|"통과"| D["작업 | 단계 배포 | 일부 사용자부터 적용하고 범위를 넓힌다."]
    C -->|"실패"| E["문제 | 수정 요청 | 실패한 검사와 로그를 첨부한다."]
    D --> F["결과 | 배포 완료 | 버전과 시각 기록"]
    D -.->|"오류 증가"| G["문제 | 되돌리기 | 직전 버전으로 복구"]
```

### [탭과 색 띠 · 탭이 있는 카드와 없는 카드](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#optional)

```mermaid
flowchart LR
    %% id: optional
    accTitle: 탭이 있는 카드와 없는 카드
    A["공격 입력"] ==> B["조건 | 명중했는가? | 명중률 확인"]
    B ==>|"예"| C["결과 | 피해 5 | 체력 감소"]:::hit
    B -->|"아니요"| D[" | 빗나감 | 피해 없음"]:::off
```

### [그룹 흐름도 · 서비스 구성](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#services)

```mermaid
flowchart TD
    %% id: services
    accTitle: 서비스 구성
    web([웹 클라이언트]) -->|HTTPS| gw
    subgraph app [애플리케이션]
        gw[API 게이트웨이] --> auth["보안 | 인증 서비스 | 로그인 토큰 확인"]
        gw --> order[" | 주문 서비스 | 주문 접수"]
    end
    subgraph data [저장소]
        cache[(세션 캐시)]
        db[(주문 DB)]
        queue[[이벤트 큐]]
    end
    auth --> cache
    order --> db
    order -.->|비동기| queue
```

### [ELK 흐름도 · 빌드 파이프라인](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#elk)

```mermaid
flowchart-elk LR
    subgraph build["빌드"]
        A[소스 코드] --> B[정적 분석]
        A --> C[패키지 생성]
        A --> D[단위 테스트]
    end
    subgraph release["검증"]
        B --> E{통과 여부}
        C --> F[통합 테스트]
        F --> E
        D --> E
    end
    E -->|통과| G[배포]
    E -->|실패| H[변경 요청]
```

### [시퀀스 · 배포 요청과 응답](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#deploy)

```mermaid
sequenceDiagram
    %% id: deploy
    accTitle: 배포 요청과 응답
    actor Dev as 액터 | 개발자 | 배포를 요청하고 결과를 확인
    participant CI as 참여자 | 배포 도구 | 새 버전을 만들고 전달
    participant App as 참여자 | 운영 서버 | 상태를 검사한 뒤 교체
    Dev->>CI: 배포 요청
    CI->>App: 새 버전 전달
    App->>App: 상태 검사
    alt 검사 통과
        App-->>CI: 준비 완료
        CI-->>Dev: 배포된 버전 안내
    else 검사 실패
        App-->>CI: 실패 원인
        CI-->>Dev: 이전 버전 유지 안내
    end
```

### [시퀀스 분기 · 상태 확인과 재시도](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#sequence)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as 개발자
    participant CI as 배포 도구
    participant App as 서버
    Dev->>CI: 배포 요청
    loop 최대 3회
        CI->>App: 상태 조회
        App-->>CI: 응답 코드
    end
    alt 준비 완료
        CI-->>Dev: 성공 알림
    else 응답 지연
        CI->>App: 이전 버전 복원
        CI-->>Dev: 실패 원인 전송
    end
```

### [스윔레인 · 개발과 운영의 인계](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#swimlane)

```mermaid
swimlane-beta LR
    subgraph 개발
        A[변경 요청] --> B[코드 검토]
    end
    subgraph 운영
        C[배포 승인] --> D[서비스 점검]
    end
    B --> C
```

### [상태도 · 버전의 생명주기](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#state)

```mermaid
stateDiagram-v2
    [*] --> Draft
    state "초안" as Draft
    state "검토 중" as Review
    state "배포 중" as Live
    state "보관" as Archive
    Draft --> Review : 검토 요청
    Review --> Draft : 수정 필요
    Review --> Live : 승인
    Live --> Archive : 버전 교체
    Archive --> [*]
```

### [ZenUML · 배포 기록 조회](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#zenuml)

```mermaid
zenuml
    title 배포 기록 조회
    Client->Api.history() {
        // 최근 기록부터 조회
        entries = Store.find()
        Api->Client: 200 OK
    }
```

## 데이터와 시스템

### [아키텍처 · 게임 서버 구성](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#architecture)

```mermaid
architecture-beta
    %% id: architecture
    group box(cloud)[클라우드]
    service client(internet)[클라이언트]
    service gateway(server)[게이트웨이] in box
    service game(server)[게임 서버] in box
    service db(database)[데이터베이스] in box
    service cache(disk)[캐시] in box

    client:R --> L:gateway
    gateway:R --> L:game
    game:R --> L:db
    game:B --> T:cache
```

### [ER 다이어그램 · 배포 기록의 데이터 구조](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#records)

```mermaid
erDiagram
    %% id: records
    accTitle: 배포 기록의 데이터 구조
    SERVICE ||--o{ RELEASE : "배포한다"
    RELEASE ||--o{ CHECK_RUN : "검사한다"
    RELEASE ||--o| ROLLBACK : "되돌린다"
    SERVICE {
        int id PK
        string name
    }
    RELEASE {
        int id PK
        int service_id FK
        string version
        datetime released_at
    }
    CHECK_RUN {
        int id PK
        int release_id FK
        string result
    }
    ROLLBACK {
        int release_id FK
        string reason
    }
```

### [클래스 · 프로젝트와 버전](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#classes)

```mermaid
classDiagram
    class Project {
        +String name
        +release()
    }
    class Release {
        +String version
        +Date createdAt
        +rollback()
    }
    class Check {
        +String result
        +run()
    }
    Project "1" *-- "*" Release : contains
    Release "1" *-- "*" Check : requires
```

### [블록 · 분석 서비스의 계층](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#block)

```mermaid
block-beta
    columns 3
    web["웹 클라이언트"]:3
    space:3
    api["검색 API"] notes["노트 API"] chat["대화 API"]
    space:3
    store[("검색 색인")] db[("노트 저장소")] model["언어 모델"]
    web --> api
    web --> notes
    web --> chat
    api --> store
    notes --> db
    chat --> model
```

### [패킷 · 요청 헤더의 비트 배치](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#packet)

```mermaid
packet-beta
    0-3: "버전"
    4-7: "종류"
    8-15: "플래그"
    16-31: "본문 길이"
    32-63: "요청 ID"
    64-95: "전송 시각"
```

### [파일 트리 · 스킬의 폴더 구조](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#tree)

```mermaid
treeView-beta
    pretty-mermaid
        SKILL.md
        assets
            themes
                default
                explorer
                linework
            viewer
        references
            authoring.md
            rendering.md
            settings.md
        scripts
            render.mjs
            diagram
```

### [이벤트 모델링 · 배포 이력 갱신](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#event)

```mermaid
eventmodeling
    tf 1 ui Client.Deploy
    tf 2 command Server.Release
    tf 3 event Server.Released
    tf 4 readmodel Client.History
```

## C4 모델

### [시스템 컨텍스트 · 배포 플랫폼과 사용자](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#context)

```mermaid
C4Context
    Person(dev, "개발자", "변경 사항을 배포한다")
    System(platform, "배포 플랫폼", "검사와 배포를 실행한다")
    System_Ext(alert, "알림 서비스", "배포 결과를 전달한다")
    Rel(dev, platform, "배포 요청")
    Rel(platform, alert, "결과 전송")
    UpdateRelStyle(dev, platform, $offsetX="-22", $offsetY="-14")
    UpdateRelStyle(platform, alert, $offsetX="-22", $offsetY="-14")
```

### [컨테이너 · 배포 플랫폼 내부](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#containers)

```mermaid
C4Container
    Container(web, "웹 콘솔", "React", "배포 현황 표시")
    Container(api, "배포 API", "Node.js", "배포 요청 처리")
    ContainerDb(db, "이력 저장소", "PostgreSQL", "버전과 결과 저장")
    Rel(web, api, "요청", "HTTPS")
    Rel(api, db, "기록", "SQL")
    UpdateRelStyle(web, api, $offsetX="-10", $offsetY="-8")
    UpdateRelStyle(api, db, $offsetX="-10", $offsetY="-8")
```

### [컴포넌트 · 배포 API의 구성](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#components)

```mermaid
C4Component
    Component(controller, "요청 처리기", "Controller", "입력 확인")
    Component(policy, "승인 정책", "Policy", "권한과 조건 판정")
    Component(runner, "실행기", "Worker", "승인된 작업 처리")
    Rel(controller, policy, "승인 요청")
    Rel(policy, runner, "작업 위임")
    UpdateRelStyle(controller, policy, $offsetX="-22", $offsetY="-14")
    UpdateRelStyle(policy, runner, $offsetX="-22", $offsetY="-14")
```

### [동적 관계 · 요청 처리 순서](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#dynamic)

```mermaid
C4Dynamic
    Person(dev, "개발자")
    Container(web, "웹 콘솔", "React")
    Container(api, "배포 API", "Node.js")
    Rel(dev, web, "버전 선택")
    Rel(web, api, "배포 요청")
    UpdateRelStyle(dev, web, $offsetX="-29", $offsetY="-14")
    UpdateRelStyle(web, api, $offsetX="-29", $offsetY="-14")
```

### [배포 구조 · 서버와 저장소](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#deployment)

```mermaid
C4Deployment
    Deployment_Node(host, "애플리케이션 서버", "Linux") {
        Container(web, "배포 API", "Node.js", "요청을 처리한다")
    }
    Deployment_Node(data, "데이터 서버", "Linux") {
        ContainerDb(db, "이력 저장소", "PostgreSQL", "버전을 보관한다")
    }
    Rel(web, db, "SQL")
    UpdateRelStyle(web, db, $offsetX="-10", $offsetY="-14")
```

## 일정과 협업

### [간트 차트 · 단계별 출시 일정](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#gantt)

```mermaid
gantt
    title 출시 준비 일정
    dateFormat YYYY-MM-DD
    axisFormat %m/%d
    todayMarker off
    excludes weekends
    section 준비
    코드 검토 :done, a, 2026-05-04, 3d
    빌드 :done, b, after a, 2d
    section 검증
    통합 테스트 :active, c, after b, 3d
    오류 수정 :crit, d, after c, 2d
    section 배포
    단계 배포 :e, after d, 3d
    전체 배포 :milestone, after e, 0d
```

### [타임라인 · 게임 개발 단계](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#timeline)

```mermaid
timeline
    %% id: timeline
    프로토타입 : 이동 : 기본 공격
    알파 : 소지품 : 퀘스트
    베타 : 멀티플레이 : 밸런스 조정
    출시 : 시즌 1
```

### [칸반 · 게임 개발 보드](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#kanban)

```mermaid
kanban
    %% id: kanban
    todo[할 일]
        add[보스 공격 패턴 추가]
        sounds[효과음 교체]
    active[진행 중]
        critical[치명타 구현]@{ priority: 'Very High' }
    done[완료]
        movement[이동 구현]
        attack[기본 공격]
```

### [사용자 여정 · 첫 배포 경험](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#journey)

```mermaid
journey
    title 첫 배포 경험
    section 준비
        안내서 읽기: 5: 개발자
        권한 요청: 2: 개발자, 운영자
    section 배포
        버전 선택: 4: 개발자
        검사 대기: 3: 개발자, 운영자
        결과 확인: 5: 개발자, 운영자
```

### [Git 그래프 · 기능 병합과 긴급 수정](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#git)

```mermaid
gitGraph
    commit id: "v1.0"
    branch feature
    checkout feature
    commit id: "search"
    commit id: "tests"
    checkout main
    merge feature tag: "v1.1"
    branch hotfix
    checkout hotfix
    commit id: "fix" type: HIGHLIGHT
    checkout main
    merge hotfix tag: "v1.1.1"
```

### [요구사항 · 배포 승인 조건과 테스트](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#requirement)

```mermaid
requirementDiagram
    requirement approval {
        id: 1
        text: "승인된 버전만 배포한다"
        risk: high
        verifymethod: test
    }
    element check {
        type: "승인 테스트"
    }
    check - verifies -> approval
```

## 통계와 분석

### [XY 차트 · 주별 배포 횟수](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#weekly)

```mermaid
xychart-beta
    %% id: weekly
    accTitle: 주별 배포 횟수 (예시 수치)
    title "주별 배포 횟수 (예시 수치)"
    x-axis ["1주", "2주", "3주", "4주", "5주", "6주", "7주", "8주"]
    y-axis "횟수" 0 --> 35
    bar "배포" [14, 18, 16, 22, 26, 21, 29, 32]
    line "되돌림" [3, 2, 4, 3, 5, 2, 2, 1]
```

### [파이 차트 · 배포 결과 비율](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#pie)

```mermaid
pie showData
    title 배포 결과 100건
    "성공" : 82
    "재시도 후 성공" : 12
    "이전 버전 복구" : 6
```

### [레이더 차트 · 배포 절차 개선 전후](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#radar)

```mermaid
radar-beta
    title 배포 품질 지표
    axis quality["정확성"], speed["속도"], cost["비용 효율"], stability["안정성"], coverage["검사 범위"]
    curve a["개선 전"]{3, 2, 4, 3, 2}
    curve b["개선 후"]{5, 4, 3, 5, 4}
    graticule polygon
    max 5
    min 0
```

### [생키 차트 · 자료 수집과 검토](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#sankey)

```mermaid
sankey-beta
Docs,Review,60
Code,Review,30
Video,Review,10
Review,Publish,70
Review,Revise,20
Review,Hold,10
```

### [벤 다이어그램 · 영향 범위의 교집합](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#venn)

```mermaid
venn-beta
    set A[클라이언트]: 20
    set B[서버]: 18
    set C[저장소]: 12
    union A,B: 8
    union A,C: 3
    union B,C: 5
    union A,B,C: 2
```

### [트리맵 · 영역별 작업량](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#treemap)

```mermaid
treemap-beta
    "전체 작업"
        "웹"
            "검색": 22
            "노트": 14
            "설정": 8
        "서버"
            "처리": 25
            "저장": 12
        "운영": 19
```

### [사분면 차트 · 기능 개선 우선순위](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#quadrant)

```mermaid
quadrantChart
    title 기능 개선 우선순위
    x-axis 낮은 비용 --> 높은 비용
    y-axis 작은 효과 --> 큰 효과
    quadrant-1 계획
    quadrant-2 먼저 실행
    quadrant-3 보류
    quadrant-4 재검토
    검색 개선: [0.25,0.65]
    추천: [0.72,0.73]
    안내문: [0.16,0.25]
    전면 개편: [0.76,0.20]
```

### [마인드맵 · 프로젝트 분석 관점](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#mindmap)

```mermaid
mindmap
    root((프로젝트))
        사용자
            첫 경험
            재방문
        기술
            구조
            성능
        운영
            배포
            모니터링
        근거
            코드
            문서
```

### [특성요인도 · 응답 지연의 원인](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#ishikawa)

```mermaid
ishikawa-beta
    응답 지연
        서버
            긴 대기열
            처리량 부족
        저장소
            대량 조회
            잠금 대기
        네트워크
            느린 연결
            반복 전송
```

### [키네빈 · 상황별 의사결정](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#cynefin)

```mermaid
cynefin-beta
    complex
        "실험으로 가설 확인"
    complicated
        "전문가와 대안 비교"
    clear
        "점검표에 따라 처리"
    chaotic
        "먼저 서비스 복구"
    complex --> complicated : "근거 확보"
```

### [워들리 맵 · 분석 서비스의 가치 사슬](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#wardley)

```mermaid
wardley-beta
    anchor Reader [0.96, 0.78]
    component Search [0.71, 0.30]
    component Index [0.39, 0.60]
    component Storage [0.15, 0.86]
    Reader -> Search
    Search -> Index
    Index -> Storage
```

## 문법 다이어그램

### [철도 다이어그램 · 배포 명령](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#railroad)

```mermaid
railroad-beta
    command = sequence(terminal("deploy"), choice(terminal("test"), terminal("prod")), optional(nonterminal("version")));
```

### [철도 EBNF · 배포 명령](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#ebnf)

```mermaid
railroad-ebnf-beta
    command = "deploy", ("test" | "prod"), [version] ;
```

### [철도 ABNF · 배포 명령](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#abnf)

```mermaid
railroad-abnf-beta
    command = "deploy" ("test" / "prod") [version] ;
```

### [철도 PEG · 배포 명령](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#peg)

```mermaid
railroad-peg-beta
    command <- "deploy" ("test" / "prod") version? ;
```

## 호환성과 버전

### [기존 흐름도 · 이전 그래프 문법](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#graph)

```mermaid
---
config:
    flowchart:
        defaultRenderer: dagre-d3
---
graph LR
    A[변경 요청] --> B{승인}
    B -->|승인| C[배포]
    B -->|반려| D[수정]
```

### [기존 클래스 · 이전 클래스 문법](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#classlegacy)

```mermaid
---
config:
    class:
        defaultRenderer: dagre-d3
---
classDiagram
    Project "1" --> "*" Release
    Release "1" --> "*" Check
```

### [기존 상태도 · stateDiagram-v2로 호환 표시](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#statelegacy)

```mermaid
---
config:
    state:
        defaultRenderer: dagre-d3
---
stateDiagram
    [*] --> Draft
    Draft --> Review
    Review --> Live
    Review --> Draft
    Live --> [*]
```

### [버전 정보 · 머메이드 렌더러](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#info)

```mermaid
info
```
