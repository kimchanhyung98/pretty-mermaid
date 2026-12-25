# Evidence review examples

## Check the evidence for an answer

```mermaid
sequenceDiagram
    %% id: evidence
    accTitle: Check the evidence for an answer
    actor Reader as Question | Reader | Check when a feature runs
    participant Bot as Answer | Chatbot | Compare the answer with the evidence
    participant Index as Search | Search engine | Search reviewed notes
    Reader->>Bot: When does autosave run?
    Bot->>Index: Look up this project's save settings
    Index-->>Bot: Relevant passages and source locations
    Bot->>Bot: Check the version
    alt Enough evidence
        Bot-->>Reader: Explain the conditions and cite the source
    else Missing evidence
        Bot-->>Reader: Ask for the material needed to verify the answer
    end
```

## Find evidence across documents

```mermaid
sequenceDiagram
    %% id: lookup
    accTitle: Find evidence across documents
    participant C as Chatbot
    participant I as Search engine
    loop For each reviewed document
        C->>I: Find relevant passages
        I-->>C: Return text and location
    end
    Note over C,I: Cite only reviewed documents
```

## Notes and sources

```mermaid
erDiagram
    %% id: notes
    accTitle: Notes and sources
    PROJECT ||--o{ NOTE : "contains"
    NOTE ||--o{ CITATION : "cites"
    SOURCE ||--o{ CITATION : "supports"
    NOTE {
        int id PK
        int project_id FK
        string title
    }
    CITATION {
        int note_id FK
        int source_id FK
        string location
    }
```

## Review status

```mermaid
stateDiagram-v2
    %% id: status
    accTitle: Note review status
    [*] --> Draft
    Draft --> InReview : Attach evidence
    InReview --> Draft : Request changes
    InReview --> Complete : Verify sources
    Complete --> [*]
```

## Source distribution

The chart uses illustrative counts.

```mermaid
pie
    %% id: sources
    accTitle: Sources by type
    title Sources by type
    "Documents" : 12
    "Code" : 8
    "Videos" : 5
    "Images" : 3
```
