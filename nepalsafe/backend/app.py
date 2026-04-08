import os, json, math, random, requests
from datetime import datetime, timedelta
from flask import Flask, jsonify, request
from flask_cors import CORS

try:
    from twilio.rest import Client as TwilioClient
    TWILIO_AVAILABLE = True
except ImportError:
    TWILIO_AVAILABLE = False

app = Flask(__name__)
CORS(app)

TWILIO_ACCOUNT_SID  = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN   = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_FROM_NUMBER  = os.getenv("TWILIO_FROM_NUMBER", "+1234567890")
NASA_EARTHDATA_TOKEN = os.getenv("NASA_EARTHDATA_TOKEN", "")
SMS_ALERT_THRESHOLD = float(os.getenv("SMS_ALERT_THRESHOLD", "0.75"))

NEPAL_DISTRICTS = [
    {"id": 1,  "name": "Taplejung",     "province": "Koshi",          "lat": 27.35, "lng": 87.67, "elevation": 2200, "slope": 42, "historical_events": 18},
    {"id": 2,  "name": "Panchthar",     "province": "Koshi",          "lat": 27.15, "lng": 87.80, "elevation": 1800, "slope": 38, "historical_events": 14},
    {"id": 3,  "name": "Ilam",          "province": "Koshi",          "lat": 26.91, "lng": 87.93, "elevation": 1400, "slope": 34, "historical_events": 12},
    {"id": 4,  "name": "Jhapa",         "province": "Koshi",          "lat": 26.62, "lng": 87.85, "elevation": 120,  "slope": 8,  "historical_events": 3},
    {"id": 5,  "name": "Morang",        "province": "Koshi",          "lat": 26.65, "lng": 87.38, "elevation": 150,  "slope": 6,  "historical_events": 4},
    {"id": 6,  "name": "Sunsari",       "province": "Koshi",          "lat": 26.68, "lng": 87.18, "elevation": 130,  "slope": 5,  "historical_events": 3},
    {"id": 7,  "name": "Dhankuta",      "province": "Koshi",          "lat": 27.09, "lng": 87.35, "elevation": 1600, "slope": 36, "historical_events": 15},
    {"id": 8,  "name": "Terhathum",     "province": "Koshi",          "lat": 27.18, "lng": 87.53, "elevation": 1900, "slope": 40, "historical_events": 16},
    {"id": 9,  "name": "Sankhuwasabha", "province": "Koshi",          "lat": 27.58, "lng": 87.28, "elevation": 2800, "slope": 48, "historical_events": 22},
    {"id": 10, "name": "Bhojpur",       "province": "Koshi",          "lat": 27.17, "lng": 87.05, "elevation": 1700, "slope": 39, "historical_events": 15},
    {"id": 11, "name": "Solukhumbu",    "province": "Koshi",          "lat": 27.72, "lng": 86.65, "elevation": 3400, "slope": 52, "historical_events": 25},
    {"id": 12, "name": "Okhaldhunga",   "province": "Koshi",          "lat": 27.31, "lng": 86.50, "elevation": 1800, "slope": 41, "historical_events": 17},
    {"id": 13, "name": "Khotang",       "province": "Koshi",          "lat": 27.03, "lng": 86.80, "elevation": 1500, "slope": 37, "historical_events": 14},
    {"id": 14, "name": "Udayapur",      "province": "Koshi",          "lat": 26.90, "lng": 86.55, "elevation": 1100, "slope": 31, "historical_events": 11},
    {"id": 26, "name": "Sindhupalchok", "province": "Bagmati",        "lat": 27.95, "lng": 85.68, "elevation": 2600, "slope": 54, "historical_events": 32},
    {"id": 30, "name": "Kathmandu",     "province": "Bagmati",        "lat": 27.72, "lng": 85.32, "elevation": 1400, "slope": 25, "historical_events": 10},
    {"id": 32, "name": "Rasuwa",        "province": "Bagmati",        "lat": 28.18, "lng": 85.15, "elevation": 3100, "slope": 56, "historical_events": 28},
    {"id": 36, "name": "Gorkha",        "province": "Gandaki",        "lat": 28.00, "lng": 84.63, "elevation": 2400, "slope": 49, "historical_events": 24},
    {"id": 40, "name": "Kaski",         "province": "Gandaki",        "lat": 28.22, "lng": 83.98, "elevation": 2000, "slope": 44, "historical_events": 19},
]

def fetch_nasa_imerg_rainfall(lat, lng):
    if NASA_EARTHDATA_TOKEN:
        try:
            end_dt = datetime.utcnow()
            start_dt = end_dt - timedelta(days=7)
            url = (
                "https://giovanni.gsfc.nasa.gov/daac-bin/service_manager.pl"
                f"?session=dummy&service=ArAvTs"
                f"&starttime={start_dt.strftime('%Y-%m-%dT%H:%M:%SZ')}"
                f"&endtime={end_dt.strftime('%Y-%m-%dT%H:%M:%SZ')}"
                f"&bbox={lng-0.1},{lat-0.1},{lng+0.1},{lat+0.1}"
                f"&data=GPM_3IMERGHHE_06_precipitationCal&portal=GIOVANNI&format=json"
            )
            resp = requests.get(url, headers={"Authorization": f"Bearer {NASA_EARTHDATA_TOKEN}"}, timeout=10)
            if resp.status_code == 200:
                values = resp.json().get("data", {}).get("values", [])
                if values:
                    current = float(values[-1])
                    return {"current_mm_day": current * 24, "seven_day_mm": sum(float(v) for v in values[-168:]) * 0.5 / 24, "source": "nasa_imerg"}
        except Exception as e:
            app.logger.warning(f"NASA API error: {e}")
    month = datetime.now().month
    is_monsoon = 6 <= month <= 9
    elev_factor = 1.0 + (lat - 26.5) * 0.3
    base = 40.0 if is_monsoon else 8.0
    current = max(0, base * elev_factor + random.gauss(0, 8))
    return {"current_mm_day": round(current, 1), "seven_day_mm": round(current * 5.5 * (0.7 + random.random() * 0.6), 1), "source": "simulated_imerg", "timestamp": datetime.utcnow().isoformat() + "Z"}

def calculate_risk_score(district, rainfall_mm_day, seven_day_mm):
    rain_score = min((rainfall_mm_day / 100.0) * 0.6 + (seven_day_mm / 560.0) * 0.4, 1.0)
    slope_score = min(district["slope"] / 60.0, 1.0)
    elev = district["elevation"]
    if elev < 200:       elev_score = 0.1
    elif elev < 1000:    elev_score = 0.1 + (elev - 200) / 800 * 0.5
    elif elev < 3500:    elev_score = 0.6 + (elev - 1000) / 2500 * 0.3
    else:                elev_score = 0.9 - (elev - 3500) / 2000 * 0.3
    hist_score = min(district["historical_events"] / 35.0, 1.0)
    return round(min(0.35 * rain_score + 0.30 * slope_score + 0.20 * max(0, elev_score) + 0.15 * hist_score, 1.0), 3)

def get_risk_level(score):
    if score >= 0.80: return "CRITICAL"
    if score >= 0.60: return "HIGH"
    if score >= 0.40: return "MODERATE"
    if score >= 0.20: return "LOW"
    return "MINIMAL"

def send_sms_alert(to_number, district, risk_level, risk_score, rainfall):
    body = f"⚠️ NEPALSAFE ALERT\nDistrict: {district}\nRisk: {risk_level} ({risk_score*100:.0f}%)\nRainfall: {rainfall:.1f}mm/day\nImmediate precautions advised.\nnepalsafe.gov.np"
    if not TWILIO_AVAILABLE or not TWILIO_ACCOUNT_SID:
        app.logger.info(f"[DEMO SMS] To: {to_number} | {body[:80]}...")
        return {"success": True, "demo": True, "message": f"[Demo] SMS would be sent: {body[:100]}", "to": to_number}
    try:
        client = TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        msg = client.messages.create(body=body, from_=TWILIO_FROM_NUMBER, to=to_number)
        return {"success": True, "sid": msg.sid, "status": msg.status, "to": to_number}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "service": "NepalSafe Risk API", "version": "1.0.0", "timestamp": datetime.utcnow().isoformat() + "Z", "twilio_configured": bool(TWILIO_ACCOUNT_SID), "nasa_configured": bool(NASA_EARTHDATA_TOKEN)})

@app.route("/api/risk")
def get_all_risk():
    results = []
    for d in NEPAL_DISTRICTS:
        rf = fetch_nasa_imerg_rainfall(d["lat"], d["lng"])
        score = calculate_risk_score(d, rf["current_mm_day"], rf["seven_day_mm"])
        results.append({**d, "risk_score": score, "risk_level": get_risk_level(score), "rainfall_current": rf["current_mm_day"], "rainfall_7day": rf["seven_day_mm"], "last_updated": datetime.utcnow().isoformat() + "Z"})
    results.sort(key=lambda x: x["risk_score"], reverse=True)
    return jsonify({"districts": results, "summary": {"critical": sum(1 for d in results if d["risk_score"] >= 0.80), "high": sum(1 for d in results if 0.60 <= d["risk_score"] < 0.80), "moderate": sum(1 for d in results if 0.40 <= d["risk_score"] < 0.60), "low": sum(1 for d in results if d["risk_score"] < 0.40)}, "generated_at": datetime.utcnow().isoformat() + "Z"})

@app.route("/api/risk/<int:district_id>")
def get_district_risk(district_id):
    district = next((d for d in NEPAL_DISTRICTS if d["id"] == district_id), None)
    if not district: return jsonify({"error": "District not found"}), 404
    rf = fetch_nasa_imerg_rainfall(district["lat"], district["lng"])
    score = calculate_risk_score(district, rf["current_mm_day"], rf["seven_day_mm"])
    hourly = [{"time": (datetime.utcnow() - timedelta(hours=23-i)).isoformat() + "Z", "label": (datetime.utcnow() - timedelta(hours=23-i)).strftime("%H:00"), "rainfall_mm": round(max(0, rf["current_mm_day"] / 24 * (0.3 + random.random() * 1.5)), 2)} for i in range(24)]
    return jsonify({**district, "risk_score": score, "risk_level": get_risk_level(score), "rainfall_current": rf["current_mm_day"], "rainfall_7day": rf["seven_day_mm"], "hourly_rainfall": hourly, "last_updated": datetime.utcnow().isoformat() + "Z"})

@app.route("/api/send-sms", methods=["POST"])
def send_sms():
    data = request.get_json()
    if not data: return jsonify({"error": "No JSON body"}), 400
    phone = data.get("phone", "").strip()
    if not phone or len(phone) < 10: return jsonify({"error": "Invalid phone number"}), 400
    result = send_sms_alert(phone, data.get("district", "Unknown"), data.get("riskLevel", "UNKNOWN"), float(data.get("riskScore", 0)), float(data.get("rainfall", 0)))
    return jsonify(result), (200 if result["success"] else 500)

@app.route("/api/alerts")
def get_alerts():
    alerts = []
    for d in NEPAL_DISTRICTS:
        rf = fetch_nasa_imerg_rainfall(d["lat"], d["lng"])
        score = calculate_risk_score(d, rf["current_mm_day"], rf["seven_day_mm"])
        if score >= 0.60:
            alerts.append({"district_id": d["id"], "district_name": d["name"], "province": d["province"], "risk_score": score, "risk_level": get_risk_level(score), "rainfall": rf["current_mm_day"], "timestamp": datetime.utcnow().isoformat() + "Z"})
    alerts.sort(key=lambda x: x["risk_score"], reverse=True)
    return jsonify({"alerts": alerts, "count": len(alerts)})

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    print(f"\n🏔  NepalSafe API → http://localhost:{port}")
    print(f"   Twilio: {'✓' if TWILIO_ACCOUNT_SID else '✗ demo mode'}")
    print(f"   NASA:   {'✓' if NASA_EARTHDATA_TOKEN else '✗ simulation mode'}\n")
    app.run(host="0.0.0.0", port=port, debug=True)