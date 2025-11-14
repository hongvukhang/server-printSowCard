# Dockerfile
FROM mcr.microsoft.com/playwright:v1.55.0-noble

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# RUN apt-get update && apt-get install -y fontconfig && rm -rf /var/lib/apt/lists/*

RUN apt-get -o Acquire::Check-Valid-Until=false -o Acquire::Check-Date=false update \
    && apt-get install -y --no-install-recommends fontconfig \
    && rm -rf /var/lib/apt/lists/*



# Copy font từ project vào container
COPY fonts/VN-Times /usr/share/fonts/truetype/vn-times/
RUN fc-cache -fv


ENV PLAYWRIGHT_BROWSERS_PATH=0

# Install dependencies
RUN npm install

RUN npx playwright install chromium


# Copy app code
COPY . .

# Expose port
EXPOSE 5000

# Start server
CMD ["node", "index.js"]
