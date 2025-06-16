.PHONY: schema docker-service
TIMESTAMP=$(shell date +%Y%m%d-%H%M%S)
V1_SCHEMA_DIR=schema/v1


schema:
	go tool oapi-codegen -config $(V1_SCHEMA_DIR)/types.cfg.yaml $(V1_SCHEMA_DIR)/openapi.yaml
	go tool oapi-codegen -config $(V1_SCHEMA_DIR)/server.cfg.yaml $(V1_SCHEMA_DIR)/openapi.yaml

docker-service:
	@docker-compose -f docker-compose.dev.yaml up -d
