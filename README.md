# ExCourt

## Dev

- start service only once:

```shell
docker-compose -f docker-compose.dev.yaml up -d
```

- generate typescript types for miniapp development

```shell
npm install -g openapi-typescript
openapi-typescript schema/v1/openapi.yaml --output ./miniapp_pages/api-types.ts
```
