# Diagrams

## 1. System architecture
```mermaid
flowchart TD
  U[User] --> R[React frontend]
  R -->|"REST + JWT"| F[Flask backend]
  F --> DB[(SQLite)]
  F --> ML[ML service]
  F --> C[Chatbot service]
  ML --> J[(Joblib models)]
  F --> Y[Yahoo Finance]
  ML --> Y
  C --> G[Groq API]
  C --> L[Local fallback]
```

## 2. Data flow
```mermaid
flowchart LR
  U[User] -->|symbol| A((Prediction API))
  Y[Yahoo Finance] -->|OHLCV| P((Clean and build features))
  A --> P
  P --> M((Train or load model))
  M <--> J[(Model files)]
  M --> S((Predict))
  S --> H[(prediction_history)]
  S -->|"price, trend, metrics"| U
```

## 3. Use cases
```mermaid
flowchart LR
  U([User])
  A([Admin])
  U --> a[Register / log in]
  U --> b[Search and analyse stocks]
  U --> c[Predict price]
  U --> d[Manage watchlist]
  U --> e[View history and profile]
  U --> f[Chat with StockBot]
  A --> a
  A --> g[View statistics]
```

## 4. ER diagram
```mermaid
erDiagram
  USERS ||--o{ WATCHLISTS : saves
  USERS ||--o{ PREDICTION_HISTORY : makes
  USERS ||--o{ CHATBOT_HISTORY : sends
  USERS {
    int id PK
    string username UK
    string email UK
    string password_hash
    boolean is_admin
    datetime created_at
  }
  WATCHLISTS {
    int id PK
    int user_id FK
    string stock_symbol
    datetime created_at
  }
  PREDICTION_HISTORY {
    int id PK
    int user_id FK
    string stock_symbol
    float actual_last_close
    float predicted_price
    date prediction_date
    string model_name
    datetime created_at
  }
  CHATBOT_HISTORY {
    int id PK
    int user_id FK
    text message
    text response
    datetime created_at
  }
```

## 5. Activity: prediction
```mermaid
flowchart TD
  S([Start]) --> L{Logged in?}
  L -- No --> G[Log in] --> L
  L -- Yes --> P[Choose stock] --> D{Enough data?}
  D -- No --> E[Show error] --> Z([End])
  D -- Yes --> M{Fresh model saved?}
  M -- No --> T[Train, compare, save] --> R[Predict]
  M -- Yes --> R
  R --> H[Save history and show result] --> Z
```

## 6. Application workflow
```mermaid
flowchart LR
  Home --> Register --> Login
  Home --> Login --> Dashboard
  Dashboard --> Search --> Analysis --> Prediction --> History
  Analysis --> Watchlist
  Dashboard --> Profile
  Dashboard --> Chatbot
  Dashboard -->|admin only| Admin
```
