#!/bin/bash
docker run -d --name surrealdb -p 8000:8000 -v $(pwd)/mydata:/mydata surrealdb/surrealdb:latest start --user root --pass root file:/mydata/surreal.db