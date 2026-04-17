import os
from google import genai
from dotenv import load_dotenv

load_dotenv()
try:
    print("Initializing Client...")
    client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    
    print("Fetching models...")
    with open("available_models.txt", "w") as f:
        for model in client.models.list():
            line = f"Model: {model.name}, Actions: {model.supported_actions}\n"
            f.write(line)
            print(line.strip())
    print("Finished writing available_models.txt")
except Exception as e:
    with open("available_models.txt", "w") as f:
        f.write(f"Error: {str(e)}")
    print(f"Error: {e}")
