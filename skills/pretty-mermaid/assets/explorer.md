# Explorer theme examples

## Server architecture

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

## Optional tabs

- A name alone produces a card with a color strip on the left.
- A role in the first field adds a tab at the upper left.
- Leave the first field empty to add a description without a tab.

```mermaid
flowchart LR
    %% id: optional
    accTitle: Cards with and without tabs
    A["Attack"] ==> B["Decision | Did it hit? | Check accuracy"]
    B ==>|"Yes"| C["Result | 5 damage | Reduce health"]:::hit
    B -->|"No"| D[" | Miss | No damage"]:::off
```

## Hit check

```mermaid
flowchart LR
    %% id: attack
    accTitle: Hit check
    A["Task | Attack | Bronze sword"] ==> B["Decision | Did it hit? | Check accuracy"]
    B ==>|"Yes"| C["Result | 5 damage | Reduce the bear's health"]:::hit
    B -->|"No"| D["Screen | Miss | No damage"]:::off
```

## Critical hit check

```mermaid
flowchart TB
    %% id: critical
    accTitle: Critical hit check
    A["Task | Attack | Bronze sword"] ==> B["Decision | Did it hit? | Check accuracy"]
    B ==>|"Yes"| C["Decision | Critical hit? | 20% chance"]
    B -->|"No"| D["Screen | Miss | No damage"]:::off
    C ==>|"Yes"| E["Result | 10 damage | Twice the base damage"]:::hit
    C -->|"No"| F["Result | 5 damage | Base damage"]:::off
```

## Item purchase

```mermaid
sequenceDiagram
    %% id: purchase
    accTitle: Item purchase
    participant C as Client
    participant S as Game server
    participant D as Database
    C->>S: Request purchase
    S->>D: Check gold balance
    D-->>S: 500 gold
    alt Enough gold
        S->>D: Deduct gold and grant the item
        S-->>C: Purchase complete
    else Insufficient gold
        S-->>C: Purchase failed
    end
```

## Development stages

```mermaid
timeline
    %% id: timeline
    Prototype : Movement : Basic attacks
    Alpha : Inventory : Quests
    Beta : Multiplayer : Balance changes
    Release : Season 1
```

## Task board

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
        attack[Basic attacks]
```

## Shared features and workload

Venn diagrams and treemaps retain Mermaid's native shapes.

```mermaid
venn-beta
    %% id: venn
    set A[Client]: 12
    set B[Server]: 10
    union A,B: 4
```

```mermaid
treemap-beta
    %% id: treemap
    "Project"
        "Client": 27
        "Server": 18
```
