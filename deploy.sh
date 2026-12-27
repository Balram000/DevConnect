#!/bin/bash

echo "Building and starting CodeMandli..."

# Build and start with Docker Compose
docker-compose down
docker-compose build
docker-compose up -d

echo "CodeMandli is now running!"
echo "Frontend: http://localhost"
echo "Backend: http://localhost:5000"
echo "MongoDB: mongodb://localhost:27017"
echo "Redis: redis://localhost:6379"
