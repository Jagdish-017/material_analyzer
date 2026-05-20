from flask import Flask, render_template, request, jsonify
import pandas as pd
from rapidfuzz import fuzz
import os
import re

app = Flask(__name__)

UPLOAD_FOLDER = "uploads"
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

excel_data = None


def clean_text(text):
    text = str(text).lower()
    text = re.sub(r"[^a-z0-9]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/upload", methods=["POST"])
def upload_file():

    global excel_data

    file = request.files.get("file")

    if not file:
        return jsonify({
            "status": "error",
            "message": "No file uploaded"
        })

    if not file.filename.endswith(".xlsx"):
        return jsonify({
            "status": "error",
            "message": "Only .xlsx file allowed"
        })

    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

    filepath = os.path.join(
        app.config["UPLOAD_FOLDER"],
        file.filename
    )

    file.save(filepath)

    excel_data = pd.read_excel(filepath)

    columns = list(excel_data.columns)

    table_data = excel_data.fillna("").to_dict(
        orient="records"
    )

    return jsonify({
        "status": "success",
        "message": "Excel uploaded successfully",
        "rows": len(excel_data),
        "columns_count": len(columns),
        "columns": columns,
        "table_data": table_data
    })


@app.route("/search", methods=["POST"])
def search_material():

    global excel_data

    if excel_data is None:
        return jsonify({
            "status": "error",
            "message": "Please upload Excel first"
        })

    data = request.json

    column = data.get("column")
    user_input = data.get("material")
    threshold = int(data.get("threshold", 60))

    if not user_input:
        return jsonify({
            "status": "error",
            "message": "Please enter material name"
        })

    results = []

    user_clean = clean_text(user_input)
    user_words = set(user_clean.split())

    for index, row in excel_data.iterrows():

        material_name = str(row[column])
        material_clean = clean_text(material_name)
        material_words = set(material_clean.split())

        score1 = fuzz.token_sort_ratio(
            user_clean,
            material_clean
        )

        score2 = fuzz.token_set_ratio(
            user_clean,
            material_clean
        )

        score3 = fuzz.WRatio(
            user_clean,
            material_clean
        )

        final_score = max(score1, score2, score3)

        common_words = user_words.intersection(material_words)

        if len(common_words) >= 2:
            final_score = final_score + 10

        if final_score > 100:
            final_score = 100

        if final_score >= threshold:

            results.append({
                "row": index + 2,
                "material": material_name,
                "score": round(final_score, 2),
                "status":
                    "High Match"
                    if final_score >= 85
                    else "Similar Match"
            })

    results = sorted(
        results,
        key=lambda x: x["score"],
        reverse=True
    )

    if results:

        best_score = results[0]["score"]

        if best_score >= 85:
            message = "Material already exists / Duplicate found"
            duplicate = True
        else:
            message = "Similar materials found"
            duplicate = False

        return jsonify({
            "status": "success",
            "duplicate": duplicate,
            "message": message,
            "results": results
        })

    return jsonify({
        "status": "not_found",
        "message": "No proper duplicate found",
        "results": []
    })


if __name__ == "__main__":
    app.run(debug=True)