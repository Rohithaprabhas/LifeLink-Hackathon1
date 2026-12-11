#!/usr/bin/env bash
set -e

cd frontend
npm ci
npm run build

cd ../backend
python -m pip install -r requirements.txt