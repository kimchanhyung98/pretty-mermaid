# Pretty Mermaid guide

**English** | [한국어](samples.ko.md)

[Open the full guide](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en)

The [00 Design guide](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#guide) shows examples of optional fields, roles, states, shapes, links, text, and layout.
The guide opens in English by default.
Select **한국어** in the sidebar to view the same example in Korean.
Pick an example in the sidebar and select **Compare** to see the same source drawn both ways.
The comparison stays on when you choose another example or theme.
You can copy the source below the diagram.

The links below open the published guide.
To use it locally, run `node guide/build.mjs` from the repository root and open `_site/index.html`.
The schedules and metrics are made up for illustration.
The legacy state diagram is redrawn as `stateDiagram-v2`.

## Flows and interactions

### [Flowchart LR · Staged rollout decision](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#rollout)

```mermaid
flowchart LR
    A["Task | Deploy the new version | Start with 10% of requests"]:::hit ==> B["Decision | Is the error rate below 1%? | Compare requests from the last 5 minutes"]
    B ==>|"Yes"| C["Result | Full rollout | Expand to 100% of requests"]:::hit
    B -->|"No"| D["Issue | Restore the previous version | Stop sending requests to the new one"]
```

### [Flowchart TD · Release approval flow](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#approval)

```mermaid
flowchart TD
    %% id: approval
    accTitle: Release approval flow
    accDescr: Only changes that pass the automated checks roll out in stages. Failures and rising errors lead to a fix or a rollback.
    A["Start | Change request | Code or configuration change"]:::hit --> B["Task | Automated checks | Run the tests and security scans together."]
    B --> C["Decision | Did everything pass? | No check may fail."]
    C -->|"Pass"| D["Task | Staged rollout | Start with some users, then expand."]
    C -->|"Fail"| E["Issue | Request a fix | Attach the failed checks and logs."]
    D --> F["Result | Deployed | Record the version and time"]
    D -.->|"More errors"| G["Issue | Roll back | Restore the previous version"]
```

### [Tabs and color bars · Cards with and without tabs](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#optional)

```mermaid
flowchart LR
    %% id: optional
    accTitle: Cards with and without tabs
    A["Attack input"] ==> B["Decision | Did it hit? | Check the hit rate"]
    B ==>|"Yes"| C["Result | 5 damage | Reduce health"]:::hit
    B -->|"No"| D[" | Missed | No damage"]:::off
```

### [Grouped flowchart · Service overview](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#services)

```mermaid
flowchart TD
    %% id: services
    accTitle: Service overview
    web([Web client]) -->|HTTPS| gw
    subgraph app [Application]
        gw[API gateway] --> auth["Security | Auth service | Verify the sign-in token"]
        gw --> order[" | Order service | Accept orders"]
    end
    subgraph data [Data stores]
        cache[(Session cache)]
        db[(Order DB)]
        queue[[Event queue]]
    end
    auth --> cache
    order --> db
    order -.->|Async| queue
```

### [ELK flowchart · Build pipeline](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#elk)

```mermaid
flowchart-elk LR
    subgraph build["Build"]
        A[Source code] --> B[Static analysis]
        A --> C[Build package]
        A --> D[Unit tests]
    end
    subgraph release["Verify"]
        B --> E{All passed?}
        C --> F[Integration tests]
        F --> E
        D --> E
    end
    E -->|Pass| G[Deploy]
    E -->|Fail| H[Request changes]
```

### [Sequence · Deployment request and response](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#deploy)

```mermaid
sequenceDiagram
    %% id: deploy
    accTitle: Deployment request and response
    actor Dev as Actor | Developer | Requests a deployment and checks the result
    participant CI as Participant | Deploy tool | Builds and delivers the new version
    participant App as Participant | Production server | Switches over after a health check
    Dev->>CI: Request deployment
    CI->>App: Deliver the new version
    App->>App: Health check
    alt Check passes
        App-->>CI: Ready
        CI-->>Dev: Report the deployed version
    else Check fails
        App-->>CI: Failure reason
        CI-->>Dev: Report that the old version stays
    end
```

### [Sequence branches · Status checks and retries](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#sequence)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant CI as Deploy tool
    participant App as Server
    Dev->>CI: Request deployment
    loop Up to 3 times
        CI->>App: Check status
        App-->>CI: Status code
    end
    alt Ready
        CI-->>Dev: Report success
    else Slow response
        CI->>App: Restore the old version
        CI-->>Dev: Send the failure reason
    end
```

### [Swimlane · Handoff from development to operations](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#swimlane)

```mermaid
swimlane-beta LR
    subgraph Development
        A[Change request] --> B[Code review]
    end
    subgraph Operations
        C[Release approval] --> D[Service check]
    end
    B --> C
```

### [State · Release lifecycle](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#state)

```mermaid
stateDiagram-v2
    [*] --> Draft
    state "Draft" as Draft
    state "In review" as Review
    state "Live" as Live
    state "Archived" as Archive
    Draft --> Review : Request review
    Review --> Draft : Needs changes
    Review --> Live : Approve
    Live --> Archive : Superseded
    Archive --> [*]
```

### [ZenUML · Deployment history lookup](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#zenuml)

```mermaid
zenuml
    title Deployment history lookup
    Client->Api.history() {
        // Read the latest records first
        entries = Store.find()
        Api->Client: 200 OK
    }
```

## Data and systems

### [Architecture · Game server setup](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#architecture)

```mermaid
architecture-beta
    %% id: architecture
    group box(cloud)[Cloud]
    service client(internet)[Client]
    service gateway(server)[Gateway] in box
    service game(server)[Game server] in box
    service db(database)[Database] in box
    service cache(disk)[Cache] in box

    client:R --> L:gateway
    gateway:R --> L:game
    game:R --> L:db
    game:B --> T:cache
```

### [ER diagram · Data model for deployment records](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#records)

```mermaid
erDiagram
    %% id: records
    accTitle: Data model for deployment records
    SERVICE ||--o{ RELEASE : "ships"
    RELEASE ||--o{ CHECK_RUN : "runs"
    RELEASE ||--o| ROLLBACK : "reverts with"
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

### [Class · Projects and releases](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#classes)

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

### [Block · Layers of an analysis service](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#block)

```mermaid
block-beta
    columns 3
    web["Web client"]:3
    space:3
    api["Search API"] notes["Notes API"] chat["Chat API"]
    space:3
    store[("Search index")] db[("Note store")] model["Language model"]
    web --> api
    web --> notes
    web --> chat
    api --> store
    notes --> db
    chat --> model
```

### [Packet · Bit layout of a request header](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#packet)

```mermaid
packet-beta
    0-3: "Version"
    4-7: "Type"
    8-15: "Flags"
    16-31: "Body length"
    32-63: "Request ID"
    64-95: "Sent at"
```

### [File tree · Folder structure of the skill](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#tree)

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

### [Event modeling · Deployment history update](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#event)

```mermaid
eventmodeling
    tf 1 ui Client.Deploy
    tf 2 command Server.Release
    tf 3 event Server.Released
    tf 4 readmodel Client.History
```

## C4 model

### [System context · Deployment platform and its users](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#context)

```mermaid
C4Context
    Person(dev, "Developer", "Ships changes")
    System(platform, "Deployment platform", "Runs checks and deployments")
    System_Ext(alert, "Notification service", "Delivers deployment results")
    Rel(dev, platform, "Deploys with")
    Rel(platform, alert, "Sends results")
    UpdateRelStyle(dev, platform, $offsetX="-32", $offsetY="-14")
    UpdateRelStyle(platform, alert, $offsetX="-33", $offsetY="-14")
```

### [Container · Inside the deployment platform](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#containers)

```mermaid
C4Container
    Container(web, "Web console", "React", "Shows deployment status")
    Container(api, "Deploy API", "Node.js", "Handles deployment requests")
    ContainerDb(db, "History store", "PostgreSQL", "Stores versions and results")
    Rel(web, api, "Requests", "HTTPS")
    Rel(api, db, "Writes", "SQL")
    UpdateRelStyle(web, api, $offsetX="-23", $offsetY="-8")
    UpdateRelStyle(api, db, $offsetX="-16", $offsetY="-8")
```

### [Component · Parts of the deploy API](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#components)

```mermaid
C4Component
    Component(controller, "Request handler", "Controller", "Validates input")
    Component(policy, "Approval policy", "Policy", "Checks permissions and rules")
    Component(runner, "Runner", "Worker", "Runs approved jobs")
    Rel(controller, policy, "Asks for approval")
    Rel(policy, runner, "Hands off jobs")
    UpdateRelStyle(controller, policy, $offsetX="-43", $offsetY="-14")
    UpdateRelStyle(policy, runner, $offsetX="-36", $offsetY="-14")
```

### [Dynamic · Request handling order](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#dynamic)

```mermaid
C4Dynamic
    Person(dev, "Developer")
    Container(web, "Web console", "React")
    Container(api, "Deploy API", "Node.js")
    Rel(dev, web, "Picks a version")
    Rel(web, api, "Deploys")
    UpdateRelStyle(dev, web, $offsetX="-43", $offsetY="-14")
    UpdateRelStyle(web, api, $offsetX="-26", $offsetY="-14")
```

### [Deployment · Servers and storage](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#deployment)

```mermaid
C4Deployment
    Deployment_Node(host, "Application server", "Linux") {
        Container(web, "Deploy API", "Node.js", "Handles requests")
    }
    Deployment_Node(data, "Data server", "Linux") {
        ContainerDb(db, "History store", "PostgreSQL", "Keeps versions")
    }
    Rel(web, db, "SQL")
    UpdateRelStyle(web, db, $offsetX="-10", $offsetY="-14")
```

## Planning and collaboration

### [Gantt chart · Phased launch schedule](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#gantt)

```mermaid
gantt
    title Launch schedule
    dateFormat YYYY-MM-DD
    axisFormat %m/%d
    todayMarker off
    excludes weekends
    section Prepare
    Code review :done, a, 2026-05-04, 3d
    Build :done, b, after a, 2d
    section Verify
    Integration tests :active, c, after b, 3d
    Bug fixes :crit, d, after c, 2d
    section Release
    Staged rollout :e, after d, 3d
    Full rollout :milestone, after e, 0d
```

### [Timeline · Game development stages](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#timeline)

```mermaid
timeline
    %% id: timeline
    Prototype : Movement : Basic attack
    Alpha : Inventory : Quests
    Beta : Multiplayer : Balancing
    Launch : Season 1
```

### [Kanban · Game development board](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#kanban)

```mermaid
kanban
    %% id: kanban
    todo[To do]
        add[Add boss attack patterns]
        sounds[Replace sound effects]
    active[In progress]
        critical[Implement critical hits]@{ priority: 'Very High' }
    done[Done]
        movement[Implement movement]
        attack[Basic attack]
```

### [User journey · First deployment](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#journey)

```mermaid
journey
    title First deployment
    section Prepare
        Read the guide: 5: Developer
        Request access: 2: Developer, Operator
    section Release
        Choose a version: 4: Developer
        Wait for checks: 3: Developer, Operator
        Check the result: 5: Developer, Operator
```

### [Git graph · Feature merge and hotfix](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#git)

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

### [Requirement · Release approval rule and test](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#requirement)

```mermaid
requirementDiagram
    requirement approval {
        id: 1
        text: "Deploy approved versions only"
        risk: high
        verifymethod: test
    }
    element check {
        type: "Approval test"
    }
    check - verifies -> approval
```

## Statistics and analysis

### [XY chart · Weekly deployments](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#weekly)

```mermaid
xychart-beta
    %% id: weekly
    accTitle: Weekly deployments (sample data)
    title "Weekly deployments (sample data)"
    x-axis ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"]
    y-axis "Count" 0 --> 35
    bar "Deployments" [14, 18, 16, 22, 26, 21, 29, 32]
    line "Rollbacks" [3, 2, 4, 3, 5, 2, 2, 1]
```

### [Pie chart · Deployment results](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#pie)

```mermaid
pie showData
    title Results of 100 deployments
    "Success" : 82
    "Success after retry" : 12
    "Rolled back" : 6
```

### [Radar chart · Before and after process changes](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#radar)

```mermaid
radar-beta
    title Deployment quality
    axis quality["Accuracy"], speed["Speed"], cost["Cost efficiency"], stability["Stability"], coverage["Test coverage"]
    curve a["Before"]{3, 2, 4, 3, 2}
    curve b["After"]{5, 4, 3, 5, 4}
    graticule polygon
    max 5
    min 0
```

### [Sankey chart · Collecting and reviewing sources](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#sankey)

```mermaid
sankey-beta
Docs,Review,60
Code,Review,30
Video,Review,10
Review,Publish,70
Review,Revise,20
Review,Hold,10
```

### [Venn diagram · Overlapping areas of impact](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#venn)

```mermaid
venn-beta
    set A[Client]: 20
    set B[Server]: 18
    set C[Storage]: 12
    union A,B: 8
    union A,C: 3
    union B,C: 5
    union A,B,C: 2
```

### [Treemap · Workload by area](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#treemap)

```mermaid
treemap-beta
    "All work"
        "Web"
            "Search": 22
            "Notes": 14
            "Setup": 8
        "Server"
            "Processing": 25
            "Storage": 12
        "Operations": 19
```

### [Quadrant chart · Feature priorities](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#quadrant)

```mermaid
quadrantChart
    title Feature priorities
    x-axis Low cost --> High cost
    y-axis Low impact --> High impact
    quadrant-1 Plan
    quadrant-2 Do first
    quadrant-3 On hold
    quadrant-4 Reconsider
    Better search: [0.25,0.65]
    Recommendations: [0.72,0.73]
    Help text: [0.16,0.25]
    Full redesign: [0.76,0.20]
```

### [Mind map · Ways to analyze a project](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#mindmap)

```mermaid
mindmap
    root((Project))
        Users
            First use
            Return visits
        Technology
            Structure
            Performance
        Operations
            Deployment
            Monitoring
        Evidence
            Code
            Documents
```

### [Fishbone · Causes of slow responses](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#ishikawa)

```mermaid
ishikawa-beta
    Slow responses
        Server
            Long queue
            Low throughput
        Storage
            Large queries
            Lock waits
        Network
            Slow connection
            Repeated transfers
```

### [Cynefin · Decisions by situation](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#cynefin)

```mermaid
cynefin-beta
    complex
        "Test a hypothesis"
    complicated
        "Compare options with experts"
    clear
        "Follow the checklist"
    chaotic
        "Restore service first"
    complex --> complicated : "Evidence found"
```

### [Wardley map · Value chain of an analysis service](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#wardley)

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

## Syntax diagrams

### [Railroad · Deploy command](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#railroad)

```mermaid
railroad-beta
    command = sequence(terminal("deploy"), choice(terminal("test"), terminal("prod")), optional(nonterminal("version")));
```

### [Railroad EBNF · Deploy command](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#ebnf)

```mermaid
railroad-ebnf-beta
    command = "deploy", ("test" | "prod"), [version] ;
```

### [Railroad ABNF · Deploy command](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#abnf)

```mermaid
railroad-abnf-beta
    command = "deploy" ("test" / "prod") [version] ;
```

### [Railroad PEG · Deploy command](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#peg)

```mermaid
railroad-peg-beta
    command <- "deploy" ("test" / "prod") version? ;
```

## Compatibility and version

### [Legacy flowchart · Old graph syntax](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#graph)

```mermaid
---
config:
    flowchart:
        defaultRenderer: dagre-d3
---
graph LR
    A[Change request] --> B{Approved?}
    B -->|Yes| C[Deploy]
    B -->|No| D[Revise]
```

### [Legacy class · Old class syntax](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#classlegacy)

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

### [Legacy state · Shown as stateDiagram-v2](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#statelegacy)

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

### [Version info · Mermaid renderer](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#info)

```mermaid
info
```
