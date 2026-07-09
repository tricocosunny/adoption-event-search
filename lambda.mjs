import { DynamoDBClient, ScanCommand, GetItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { unmarshall, marshall } from "@aws-sdk/util-dynamodb";

const client = new DynamoDBClient({ region: "ap-northeast-1" });
const PASSWORD = process.env.REGISTER_PASSWORD;

export const handler = async (event) => {
  const method = event.requestContext?.http?.method || "GET";

  // OPTIONSはプリフライトリクエストへの対応
  if (method === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "https://dr0qneai3nlo3.cloudfront.net",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: ""
    };
  }

  // POST: イベント登録
  if (method === "POST") {
    const body = JSON.parse(event.body || "{}");
    const { password, name, prefecture, animal, date, location, organizer, description, startTime, endTime } = body;

    if (password !== PASSWORD) {
      return {
        statusCode: 401,
        headers: { "Access-Control-Allow-Origin": "https://dr0qneai3nlo3.cloudfront.net" },
        body: JSON.stringify({ message: "パスワードが違います。" })
      };
    }

    if (!name || !prefecture || !animal || !date || !location) {
      return {
        statusCode: 400,
        headers: { "Access-Control-Allow-Origin": "https://dr0qneai3nlo3.cloudfront.net" },
        body: JSON.stringify({ message: "すべての項目を入力してください。" })
      };
    }

    const id = Date.now();
    const command = new PutItemCommand({
      TableName: "adoption-events",
      Item: marshall({ id, name, prefecture, animal, date, startTime, endTime, location, organizer, description })
    });
    await client.send(command);

    return {
      statusCode: 200,
      headers: { "Access-Control-Allow-Origin": "https://dr0qneai3nlo3.cloudfront.net" },
      body: JSON.stringify({ message: "登録完了しました。" })
    };
  }

  // GET: イベント取得
  const params = event.queryStringParameters || {};
  const { prefecture, animal, date, id } = params;

  // id指定のときは1件取得
  if (id) {
    const command = new GetItemCommand({
      TableName: "adoption-events",
      Key: { id: { N: String(id) } }
    });
    const result = await client.send(command);
    const item = result.Item ? [unmarshall(result.Item)] : [];

    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "https://dr0qneai3nlo3.cloudfront.net",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(item)
    };
  }

  // 通常の検索
  const command = new ScanCommand({ TableName: "adoption-events" });
  const result = await client.send(command);
  let items = result.Items.map(item => unmarshall(item));

  if (prefecture) items = items.filter(e => e.prefecture === prefecture);
  if (animal && animal !== "両方") items = items.filter(e => e.animal === animal || e.animal === "両方");
  if (date) items = items.filter(e => e.date === date);

  return {
    statusCode: 200,
    headers: {
      "Access-Control-Allow-Origin": "https://dr0qneai3nlo3.cloudfront.net",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(items)
  };
};
