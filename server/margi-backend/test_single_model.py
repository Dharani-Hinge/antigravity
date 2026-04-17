import os
from google import genai
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

try:
    print("Attempting gemini-1.5-flash-latest...")
    response = client.models.generate_content(
        model='gemini-1.5-flash-latest',
        contents="Hello"
    )
    print(f"Success: {response.text}")
except Exception as e:
    print(f"Error: {e}")
