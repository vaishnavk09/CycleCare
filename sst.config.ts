/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "mycyclecare",
      removal: input?.stage === "production" ? "retain" : "remove",
      home: "aws",
    };
  },
  async run() {
    // Create DynamoDB Tables
    const usersTable = new sst.aws.Dynamo("Users", {
      fields: {
        id: "string",
        email: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        EmailIndex: { hashKey: "email" }
      }
    });

    const cyclesTable = new sst.aws.Dynamo("Cycles", {
      fields: {
        id: "string",
        userId: "string",
        startDate: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        UserIndex: { hashKey: "userId", rangeKey: "startDate" }
      }
    });

    const moodsTable = new sst.aws.Dynamo("Moods", {
      fields: {
        id: "string",
        userId: "string",
        date: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        UserIndex: { hashKey: "userId", rangeKey: "date" }
      }
    });

    // S3 Bucket for media upload
    const mediaBucket = new sst.aws.Bucket("MediaBucket");

    // Express Backend Service on Lambda
    const api = new sst.aws.Function("ExpressApi", {
      handler: "server/lambda.handler",
      link: [usersTable, cyclesTable, moodsTable, mediaBucket],
      environment: {
        USE_DYNAMODB: "true",
        JWT_SECRET: process.env.JWT_SECRET || "prod-secret-please-change-in-production-stage",
        DYNAMODB_USERS_TABLE: usersTable.name,
        DYNAMODB_CYCLES_TABLE: cyclesTable.name,
        DYNAMODB_MOODS_TABLE: moodsTable.name,
        S3_BUCKET_NAME: mediaBucket.name,
      },
      url: true, // Enable function URL
    });

    // React Static Frontend on S3/CloudFront
    const site = new sst.aws.StaticSite("ViteSite", {
      path: ".",
      build: {
        command: "npm run build",
        output: "dist",
      },
      environment: {
        VITE_API_URL: api.url,
      },
    });

    return {
      apiUrl: api.url,
      siteUrl: site.url,
    };
  },
});
