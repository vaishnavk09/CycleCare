const { CloudWatchLogsClient, DescribeLogStreamsCommand, GetLogEventsCommand } = require('@aws-sdk/client-cloudwatch-logs');
const dotenv = require('dotenv');
const path = require('path');
// Load environment variables from the root .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const client = new CloudWatchLogsClient({
  region: process.env.AWS_DEFAULT_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

const logGroupNamePrefix = '/aws/lambda/mycyclecare';

async function main() {
  try {
    const { DescribeLogGroupsCommand } = require('@aws-sdk/client-cloudwatch-logs');
    const groupsRes = await client.send(new DescribeLogGroupsCommand({
      logGroupNamePrefix
    }));
    
    console.log('Available log groups:');
    groupsRes.logGroups.forEach(g => console.log(' - ' + g.logGroupName));

    if (groupsRes.logGroups.length === 0) {
      console.log('No log groups found matching prefix.');
      return;
    }

    const logGroupName = groupsRes.logGroups[0].logGroupName;
    console.log(`Using log group: ${logGroupName}`);

    const streamsRes = await client.send(new DescribeLogStreamsCommand({
      logGroupName,
      orderBy: 'LastEventTime',
      descending: true,
      limit: 1
    }));
    
    if (!streamsRes.logStreams || streamsRes.logStreams.length === 0) {
      console.log('No log streams found.');
      return;
    }
    
    const streamName = streamsRes.logStreams[0].logStreamName;
    console.log(`Reading stream: ${streamName}`);
    
    const eventsRes = await client.send(new GetLogEventsCommand({
      logGroupName,
      logStreamName: streamName,
      limit: 50,
      startFromHead: false
    }));
    
    eventsRes.events.forEach(event => {
      console.log(`[${new Date(event.timestamp).toISOString()}] ${event.message.trim()}`);
    });
  } catch (error) {
    console.error('Error fetching logs:', error);
  }
}

main();
