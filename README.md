# BigQuery Release Notes Explorer

A modern, responsive web application to aggregate, segment, categorize, and explore official Google Cloud BigQuery release notes. Built with a lightweight Python Flask backend and a premium, responsive client-side interface using Vanilla CSS and JavaScript.

---

## 📖 Table of Contents
* [Overview](#-overview)
* [Key Features](#-key-features)
* [System Architecture](#-system-architecture)
* [API Reference](#-api-reference)
* [Getting Started](#-getting-started)
  * [Prerequisites](#prerequisites)
  * [Installation](#installation)
  * [Running the App](#running-the-app)
* [Screenshots](#-screenshots)
* [Future Improvements](#-future-improvements)

---

## 🔍 Overview

Google Cloud BigQuery publishes its updates to a unified release notes feed. However, multiple updates of different categories (e.g., a feature release and a deprecation announcement) are often bundled into a single feed entry. 

This explorer addresses that limitation by parsing the official XML Atom feed, breaking down combined entries into granular records, categorizing them using Regex patterns, caching the results to optimize performance, and displaying them in a high-fidelity dashboard.

---

## ✨ Key Features

- **Granular Segmented Parsing**: Slices compound release notes using `<h3>` headers to isolate individual features, fixes, or changes.
- **Dynamic Categorization**: Grouping of release notes into *Features*, *Changes*, *Issues*, *Deprecations*, and *General* updates.
- **Smart Caching Layer**: In-memory caching for 1 hour with a stale-cache fallback mechanism in case upstream servers are down or rate-limiting.
- **Fast Client-Side Interactions**: Full text-based search, category filter pills, and sorting (newest/oldest) executed instantaneously in the browser.
- **Interactive Metrics Bar**: Visual statistics showing the count of entries per category, serving as quick-filtering buttons.
- **Manual Forced Sync**: On-demand forced refresh (`POST /api/refresh`) to fetch and parse the latest feed directly from Google Cloud.
- **Premium UX/UI**: Implements a glassmorphic layout, theme toggle (dark/light themes persisted via LocalStorage), loading skeletons, and interactive hover animations.

---

## 🏗️ System Architecture

The project adheres to a clean separation of concerns between the backend Flask API and frontend JavaScript UI.

```mermaid
graph TD
    A[User Browser] -- Requests Page --> B(Flask Web Server)
    A -- GET /api/release-notes --> B
    A -- POST /api/refresh --> B
    
    B -- Read/Write Cache --> C{In-Memory Cache}
    B -- Cache Miss / Expired --> D[XML Feed Parser]
    D -- Fetch Feed --> E[Google Cloud RSS/Atom Feed]
    E -- Return XML --> D
    D -- Parse & Segment --> B
    B -- JSON Response --> A
```

### Server Side ([app.py](file:///C:/Users/palla/agy-cli-projects/bq-release-notes/app.py))
- **Parse Engine**: Fetches the Atom Feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`, segments the HTML contents using `re.finditer()`, maps timestamps, and assigns unique compound IDs.
- **Cache Controller**: Restricts external fetches to once per hour, saving computational overhead and network requests.

### Client Side ([app.js](file:///C:/Users/palla/agy-cli-projects/bq-release-notes/static/app.js))
- **State Management**: Controls the lifecycle of release notes, filters, and rendering.
- **UI Components**: Renders loading skeletons, status banners, toast notifications, and dynamically generated note cards.

---

## 🔌 API Reference

### 1. Serve Frontend
```http
GET /
```
Returns the main [index.html](file:///C:/Users/palla/agy-cli-projects/bq-release-notes/templates/index.html) page.

### 2. Fetch Release Notes
```http
GET /api/release-notes
```
Returns cached or parsed release notes.
- **Response Format**: `application/json`
- **Response Example**:
```json
{
  "source": "cache",
  "last_updated": "2026-06-17T22:34:00.123456",
  "data": [
    {
      "id": "tag:google.com,2010:universal-feed-entry#Feature_0",
      "date": "June 15, 2026",
      "updated": "2026-06-15T18:00:00Z",
      "link": "https://cloud.google.com/bigquery/docs/release-notes#June_15_2026",
      "type": "Feature",
      "description": "<p>BigQuery now supports automatic data masking...</p>"
    }
  ]
}
```

### 3. Force Cache Refresh
```http
POST /api/refresh
```
Bypasses the 1-hour expiration to perform a direct call to the Google Cloud feed and updates the cache.
- **Response Format**: `application/json`
- **Response Example**: Similar to the GET endpoint, with `"source": "fresh_refresh"`.

---

## 🚀 Getting Started

### Prerequisites
- Python 3.8 or higher installed on your system.

### Installation

1. Clone or navigate into the project workspace:
   ```bash
   cd bq-release-notes
   ```

2. Install the required Python dependencies:
   ```bash
   pip install flask requests
   ```

### Running the App

1. Run the Flask server:
   ```bash
   python app.py
   ```

2. Open your web browser and navigate to:
   ```text
   http://127.0.0.1:5000/
   ```

---

## 📸 Screenshots

> [!NOTE]
> Below are structural representations of the user interface.

| Dark Theme | Light Theme |
|---|---|
| ![Dark Theme Explorer](https://placehold.co/600x400/1e1e2e/cdd6f4?text=Dark+Theme+Explorer) | ![Light Theme Explorer](https://placehold.co/600x400/eff1f5/4c4f69?text=Light+Theme+Explorer) |

---

## 🔮 Future Improvements

1. **Persistent Database Storage**: Migrate the in-memory cache to a persistent database (e.g., SQLite or PostgreSQL) to compile historical releases.
2. **Subscription & Alerts**: Implement email, Slack, or webhook subscription alerts for when new release notes matching specific keywords (e.g., `Gemini` or `SQL`) are published.
3. **Advanced Search**: Integrate Full-Text Search (FTS) in the backend to query years of historical release notes efficiently.
4. **Enhanced Categorization**: Deploy NLP or basic heuristic-based classification models to tag release notes with specific features (e.g., `Security`, `Performance`, `SQL Syntax`, `Storage`).
