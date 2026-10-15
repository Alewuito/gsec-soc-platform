FROM python:3.12-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --create-home --uid 10001 loader \
 && mkdir /data && chown loader:loader /data

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY ocsf.py run.py mappings.yaml ./

USER loader
ENTRYPOINT ["python", "/app/run.py"]
CMD ["load"]
