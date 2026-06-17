import os
import re
import datetime
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for parsed release notes
cache = {
    "last_updated": None,
    "data": None
}

def parse_release_notes():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        xml_content = response.text
        
        root = ET.fromstring(xml_content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = root.findall('atom:entry', ns)
        
        release_notes = []
        
        for entry in entries:
            date_str = entry.find('atom:title', ns).text
            updated_str = entry.find('atom:updated', ns).text
            
            link_elem = entry.find('atom:link', ns)
            link = link_elem.attrib.get('href') if link_elem is not None else ""
            
            content_elem = entry.find('atom:content', ns)
            content = content_elem.text if content_elem is not None else ""
            
            # Extract sub-items based on <h3> tags
            matches = list(re.finditer(r'<h3>(.*?)</h3>', content, re.IGNORECASE))
            
            entry_id = entry.find('atom:id', ns).text if entry.find('atom:id', ns) is not None else "id"
            
            if not matches:
                # Fallback if there are no <h3> tags in content
                release_notes.append({
                    'id': entry_id,
                    'date': date_str,
                    'updated': updated_str,
                    'link': link,
                    'type': 'General',
                    'description': content.strip()
                })
            else:
                for i, match in enumerate(matches):
                    note_type = match.group(1).strip()
                    start_idx = match.end()
                    end_idx = matches[i+1].start() if i+1 < len(matches) else len(content)
                    note_content = content[start_idx:end_idx].strip()
                    
                    # Generate a unique ID for each sub-note
                    sub_id = f"{entry_id}#{note_type}_{i}"
                    
                    release_notes.append({
                        'id': sub_id,
                        'date': date_str,
                        'updated': updated_str,
                        'link': link,
                        'type': note_type,
                        'description': note_content
                    })
                    
        return release_notes, None
    except Exception as e:
        return None, str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    # Check cache
    if cache["data"] is not None and cache["last_updated"] is not None:
        # Cache for 1 hour
        age = datetime.datetime.now() - cache["last_updated"]
        if age < datetime.timedelta(hours=1):
            return jsonify({
                "source": "cache",
                "last_updated": cache["last_updated"].isoformat(),
                "data": cache["data"]
            })
            
    # If cache expired or empty, fetch
    data, error = parse_release_notes()
    if error:
        if cache["data"] is not None:
            return jsonify({
                "source": "stale_cache_fallback",
                "last_updated": cache["last_updated"].isoformat(),
                "error": error,
                "data": cache["data"]
            })
        return jsonify({"error": f"Failed to fetch release notes: {error}"}), 500
        
    cache["data"] = data
    cache["last_updated"] = datetime.datetime.now()
    
    return jsonify({
        "source": "fresh",
        "last_updated": cache["last_updated"].isoformat(),
        "data": data
    })

@app.route('/api/refresh', methods=['POST'])
def refresh():
    data, error = parse_release_notes()
    if error:
        return jsonify({"error": f"Failed to refresh release notes: {error}"}), 500
        
    cache["data"] = data
    cache["last_updated"] = datetime.datetime.now()
    
    return jsonify({
        "source": "fresh_refresh",
        "last_updated": cache["last_updated"].isoformat(),
        "data": data
    })

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)
