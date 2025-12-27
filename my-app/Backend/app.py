from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import re
import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# NLTK setup
nltk.download('punkt')
nltk.download('stopwords')
stop_words = set(stopwords.words('english'))

# Load dataset
df = pd.read_csv('medicinesuggestiondataset.csv')

# Preprocess text
def preprocess_text(text):
    text = text.lower()
    text = re.sub(r'[^\w\s]', '', text)
    tokens = word_tokenize(text)
    tokens = [word for word in tokens if word not in stop_words and len(word) > 2]
    return ' '.join(tokens)

df['Processed_Symptoms'] = df['Symptoms'].apply(preprocess_text)

# Train TF-IDF model
vectorizer = TfidfVectorizer()
tfidf_matrix = vectorizer.fit_transform(df['Processed_Symptoms'])

# Initialize Flask
app = Flask(__name__)
CORS(app)  # Enable CORS

@app.route('/recommend', methods=['POST'])
def recommend_medicine():
    """Return medicine recommendations based on symptoms."""
    try:
        data = request.json
        user_input = data.get('symptoms', '')

        processed_input = preprocess_text(user_input)
        input_vector = vectorizer.transform([processed_input])
        similarity_scores = cosine_similarity(input_vector, tfidf_matrix)[0]

        top_indices = np.where(similarity_scores >= 0.7)[0]
        recommendations = df.iloc[top_indices][['Medicine Name', 'Symptoms']].to_dict(orient='records')

        return jsonify({'recommendations': recommendations})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)  # Allow external connections
