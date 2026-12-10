---
name: stock-project
description: Analyze stocks with live quotes, company details, historical data, experimental ML estimates, and cited MarketMind project answers.
---

The local MarketMind MCP server exposes `get_stock_quote`, `get_company_info`, `get_stock_history`, `predict_next_close`, and `ask_project_docs`. Prefer these tools for stock analysis; they return data from the local backend and Yahoo Finance.

For a request such as “Analyze AAPL stock”:

1. Call `get_stock_quote` and `get_company_info` for the ticker.
2. Call `get_stock_history` with `period="1y"` for recent historical context.
3. Call `predict_next_close` for the experimental next-session estimate and test metrics.
4. Summarize the source and retrieval timestamp when available. Clearly separate observed history from estimates.

Never invent prices, company facts, or missing provider values. If a tool fails, report the error. Predictions and chart signals are experimental and are not personalized investment advice or guaranteed outcomes.
