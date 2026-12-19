
from http.server import HTTPServer, SimpleHTTPRequestHandler
import json
import os

# BATCHTRACE - FOR04 Cybercrime Log Anomaly Detector

login_logs = [
    {"id": 1, "user": "Arun", "location": "Chennai", "hour": 9, "status": "Success", "device": "Laptop", "expected": "Normal"},
    {"id": 2, "user": "Priya", "location": "Erode", "hour": 10, "status": "Success", "device": "Mobile", "expected": "Normal"},
    {"id": 3, "user": "Kumar", "location": "Chennai", "hour": 11, "status": "Failed", "device": "Laptop", "expected": "Normal"},
    {"id": 4, "user": "Arun", "location": "Chennai", "hour": 14, "status": "Success", "device": "Laptop", "expected": "Normal"},
    {"id": 5, "user": "Priya", "location": "Unknown City", "hour": 2, "status": "Failed", "device": "Unknown", "expected": "Anomaly"},
    {"id": 6, "user": "Kumar", "location": "Chennai", "hour": 3, "status": "Failed", "device": "Unknown", "expected": "Anomaly"},
    {"id": 7, "user": "Meena", "location": "Coimbatore", "hour": 12, "status": "Success", "device": "Mobile", "expected": "Normal"},
    {"id": 8, "user": "Arun", "location": "Unknown City", "hour": 1, "status": "Failed", "device": "Unknown", "expected": "Anomaly"},
    {"id": 9, "user": "Priya", "location": "Erode", "hour": 16, "status": "Success", "device": "Mobile", "expected": "Normal"},
    {"id": 10, "user": "Meena", "location": "Coimbatore", "hour": 13, "status": "Success", "device": "Mobile", "expected": "Normal"},
    {"id": 11, "user": "Kumar", "location": "Unknown City", "hour": 4, "status": "Failed", "device": "Unknown", "expected": "Anomaly"},
    {"id": 12, "user": "Arun", "location": "Chennai", "hour": 15, "status": "Success", "device": "Laptop", "expected": "Normal"}
]

def analyze_log(log):
    score = 0
    reasons = []

    if log["status"] == "Failed":
        score += 25
        reasons.append("Failed login")

    if log["location"] == "Unknown City":
        score += 35
        reasons.append("Unfamiliar location")

    if log["hour"] < 6:
        score += 20
        reasons.append("Unusual login time")

    if log["device"] == "Unknown":
        score += 20
        reasons.append("Unrecognized device")

    score = min(score, 100)

    return {
        **log,
        "risk_score": score,
        "risk_level": "High" if score >= 60 else
                      "Medium" if score >= 30 else "Low",
        "reasons": reasons,
        "detected": score >= 60
    }


class BatchTraceServer(SimpleHTTPRequestHandler):

    def send_json(self, data):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_GET(self):
        if self.path == "/api/logs":
            results = [analyze_log(log) for log in login_logs]
            self.send_json(results)
        else:
            super().do_GET()

    def do_POST(self):
        if self.path == "/api/analyze":
            size = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(size))
            results = [analyze_log(log) for log in data]
            self.send_json(results)
        else:
            self.send_error(404)


print("BATCHTRACE Server Started!")

PORT = int(os.environ.get("PORT", 8000))
server = HTTPServer(("0.0.0.0", PORT), BatchTraceServer)
server.serve_forever()
