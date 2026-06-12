const serverlessExpress = require('@vendia/serverless-express');
const app = require('./index');

const serverlessExpressHandler = serverlessExpress({ app });

exports.handler = async (event, context) => {
  return serverlessExpressHandler(event, context);
};
