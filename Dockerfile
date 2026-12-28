FROM mcr.microsoft.com/dotnet/sdk:10.0-noble AS decoder
WORKDIR /src
# Build the full solution so the version-specific decoder modules are included.
ADD --checksum=sha256:c009bbcbb259ea8c71411de998ff903a4e7bc0f0e03e98339e6bbeed32cd4dff https://codeload.github.com/TrinityCore/WowPacketParser/tar.gz/ba4741b85cc5eea440e0c7662caea80418241cda /tmp/wpp.tar.gz
RUN tar -xzf /tmp/wpp.tar.gz --strip-components=1 && \
    dotnet build -c Release -m:3 --verbosity quiet && \
    test -x WowPacketParser/bin/Release/WowPacketParser

FROM mcr.microsoft.com/dotnet/runtime:10.0-noble
ENV PATH="/opt/venv/bin:$PATH" \
    PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    WPP_STATE_DIR=/var/lib/wpp WPP_MODE=private
WORKDIR /opt/explorer
RUN apt-get update && apt-get install -y --no-install-recommends python3-venv 7zip unar && \
    rm -rf /var/lib/apt/lists/* && python3 -m venv /opt/venv && \
    install -d -o app -g app -m 0700 /var/lib/wpp /captures
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --from=decoder /src/WowPacketParser/bin/Release/ /opt/wpp/
COPY --from=decoder /src/COPYING /opt/wpp/COPYING
COPY . .
USER app
EXPOSE 8000
CMD ["python", "docker_start.py"]
