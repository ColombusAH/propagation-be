import os
import sys
from dotenv import load_dotenv

# Ensure we are in the 'be' directory context
script_dir = os.path.dirname(os.path.abspath(__file__))
os.chdir(script_dir)
sys.path.append(script_dir)

# Explicitly load .env
env_path = os.path.join(script_dir, '.env')
if os.path.exists(env_path):
    print(f"Loading .env from: {env_path}")
    load_dotenv(env_path)
else:
    print(f"WARNING: .env not found at {env_path}")

import uvicorn
from app.main import app

if __name__ == "__main__":
    print("Starting server with uvicorn directly...")
    uvicorn.run(app, host="0.0.0.0", port=8000, ws="wsproto")
