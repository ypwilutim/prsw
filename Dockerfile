FROM node:20-alpine

WORKDIR /app

# Install dependencies for native modules (sharp, bcryptjs)
RUN apk add --no-cache python3 make g++ vips-dev

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY src ./src
COPY public.html login.html register.html media.html admin.html index.html config.js ./

# Create uploads directory
RUN mkdir -p uploads

# Expose port
EXPOSE 3000

# Start application
CMD ["node", "src/server.js"]