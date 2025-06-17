.PHONY: schema docker-service go-dev-log mysql-cli
TIMESTAMP=$(shell date +%Y%m%d-%H%M%S)
V1_SCHEMA_DIR=schema/v1


schema:
	go tool oapi-codegen -config $(V1_SCHEMA_DIR)/types.cfg.yaml $(V1_SCHEMA_DIR)/openapi.yaml
	go tool oapi-codegen -config $(V1_SCHEMA_DIR)/server.cfg.yaml $(V1_SCHEMA_DIR)/openapi.yaml

docker-service:
	@docker-compose -f docker-compose.dev.yaml up -d

go-dev-log:
	@docker logs -f go-dev

# 仅本地测试密码
mysql-cli:
	@docker exec -it mysql-dev mysql -u admin -P 3307 -p2252707