# ExCourt

## Dev

- start service only once:

```shell
docker-compose -f docker-compose.dev.yaml up -d
```

- generate typescript types for miniapp development

```shell
# example
npm install openapi-typescript
npx openapi-typescript schema/v1/openapi.yaml --output ./miniapp/utils/api-types.ts
```
