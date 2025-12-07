# 1. Use a lightweight version of Python
FROM python:3.9-slim

# 2. Set the working directory inside the container
WORKDIR /app

# 3. Copy the requirements file first (for better caching)
COPY requirements.txt .

# 4. Install the Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# 5. Copy the rest of your backend code (app.py, gee-key.json)
COPY . .

# 6. Command to run the application
# Note: We bind to 0.0.0.0 to ensure external access in containers
CMD ["python", "app.py"]