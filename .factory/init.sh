#!/bin/bash
set -e

echo "=== Factory Initialization ==="
echo "Working directory: $(pwd)"
echo "Repository: devplan/aginear"

# Check Node.js and pnpm
echo "Checking Node.js..."
node --version

echo "Checking pnpm..."
pnpm --version || (echo "Installing pnpm..." && npm install -g pnpm)

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  pnpm install
fi

# Build core first (required for other packages)
echo "Building @devplan/core..."
pnpm --filter @devplan/core build

# Build all packages
echo "Building all packages..."
pnpm -r build

echo "=== Initialization Complete ==="
echo "Ready to run missions."
