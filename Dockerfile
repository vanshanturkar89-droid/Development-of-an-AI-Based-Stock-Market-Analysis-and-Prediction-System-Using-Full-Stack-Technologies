FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn
COPY . .
RUN mkdir -p /data/models

EXPOSE 5000
CMD ["sh", "-c", "gunicorn -b 0.0.0.0:5000 --timeout 120 'run:app'"]
