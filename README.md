# 保護犬・保護猫譲渡会検索サービス

## 概要

関東エリアの保護犬・保護猫の譲渡会を検索・登録できるWebアプリケーションです。

フロントエンドはHTML/CSS/JavaScriptのみで構成し、Amazon S3 + Amazon CloudFrontで配信しています。
データの取得・登録は、ブラウザ上で実行されるJavaScriptがAmazon API Gatewayを直接呼び出し、AWS Lambda + Amazon DynamoDBで処理します。

---

## 作成目的

* AWSのサーバーレス構成（API Gateway + Lambda + DynamoDB）を実際に構築・動作させる
* 静的Webサイトとバックエンドを分離した構成を手を動かして理解する
* ポートフォリオとして、設計・実装・デプロイの流れを一通り経験した成果物を作成する
* CloudWatch LogsやIAM権限など、運用・セキュリティ面の基礎を理解する

---

## 公開URL

https://dr0qneai3nlo3.cloudfront.net

---

## 主な機能

| 機能     | 説明                            |
| ------ | ----------------------------- |
| 譲渡会検索  | 都道府県・動物種別・開催日で絞り込み検索          |
| 検索結果一覧 | 条件に一致したイベントを一覧表示              |
| イベント詳細 | IDに応じたイベント詳細を表示               |
| イベント登録 | 簡易パスワード認証付きの登録フォームから新規イベントを追加 |

---

## 技術スタック

### フロントエンド

* HTML
* CSS
* JavaScript

### インフラ・バックエンド

* Amazon S3（静的ファイルホスティング）
* Amazon CloudFront（CDN配信）
* Amazon API Gateway（HTTP API）
* AWS Lambda（Node.js 24.x）
* Amazon DynamoDB
* Amazon CloudWatch Logs（Lambdaの実行ログ確認）

---

## アーキテクチャ

静的ファイルの配信とAPIへのリクエストは独立しています。

S3からAPI Gatewayにリクエストが流れるわけではなく、**ブラウザ上で実行されるJavaScriptがAPI Gatewayを直接呼び出します**。

```text
【静的ファイル配信】

ユーザーのブラウザ
  ↓ HTML / CSS / JavaScript を取得
Amazon CloudFront
  ↓
Amazon S3
  - index.html
  - result.html
  - detail.html
  - register.html
  - script.js
  - style.css


【APIリクエスト】

ブラウザ上のJavaScript
  ↓ fetch API
Amazon API Gateway
  ↓
AWS Lambda（getAdoptionEvents）
  ↓
Amazon DynamoDB（adoption-events）


【ログ確認】

AWS Lambda
  ↓
Amazon CloudWatch Logs
```

---

## AWSリソース

| 種類          | 名前・値                                                                 |
| ----------- | -------------------------------------------------------------------- |
| S3バケット      | `adoption-event-search-tricocosunny`                                 |
| CloudFront  | `dr0qneai3nlo3.cloudfront.net`                                       |
| API Gateway | `adoption-events-api`                                                |
| APIエンドポイント  | `https://ksfe4ve9u6.execute-api.ap-northeast-1.amazonaws.com/events` |
| Lambda      | `getAdoptionEvents`                                                  |
| DynamoDB    | `adoption-events`                                                    |
| リージョン       | `ap-northeast-1`（東京）                                                 |

※ 登録APIも同一エンドポイントで処理しているため、本番運用では認証・認可の強化が必要です。

---

## ファイル構成

```text
adoption-event-search/
├── index.html      # 検索フォーム（都道府県・動物種別・開催日）
├── result.html     # 検索結果一覧
├── detail.html     # イベント詳細
├── register.html   # イベント登録フォーム（簡易パスワード認証付き）
├── script.js       # API呼び出し・検索・登録・詳細表示のロジック
├── style.css       # スタイル
└── lambda.mjs      # Lambda関数のコード（管理用、S3にはアップロードしない）
```

---

## API仕様

### GET /events

譲渡会イベントの検索、またはID指定による1件取得を行います。

#### クエリパラメータ

| パラメータ      | 型      | 説明                           |
| ---------- | ------ | ---------------------------- |
| id         | Number | 指定した場合、`GetItemCommand`で1件取得 |
| prefecture | String | 都道府県で絞り込み                    |
| animal     | String | 動物種別で絞り込み。`両方`指定時は絞り込まない     |
| date       | String | 開催日で絞り込み。完全一致。未指定時は全件対象      |

#### 処理内容

* `id` 指定がある場合：`GetItemCommand`で1件取得して返す
* `id` 指定がない場合：DynamoDBを `Scan` し、`prefecture` / `animal` / `date` でフィルタリングする

> v1時点の実装では全件Scanのため、大量データには向いていません。

---

### POST /events

新規イベントの登録を行います。

#### リクエストボディ（JSON）

| フィールド       | 型      | 必須 | 説明              |
| ----------- | ------ | -- | --------------- |
| password    | String | 必須 | 登録パスワード         |
| name        | String | 必須 | イベント名           |
| prefecture  | String | 必須 | 都道府県            |
| animal      | String | 必須 | 犬 / 猫 / 両方      |
| date        | String | 必須 | 開催日（YYYY-MM-DD） |
| location    | String | 必須 | 開催場所            |
| organizer   | String | 任意 | 主催団体            |
| description | String | 任意 | イベント詳細          |
| startTime   | String | 任意 | 開始時間（HH:MM）     |
| endTime     | String | 任意 | 終了時間（HH:MM）     |

#### 処理内容

1. リクエスト内のパスワードをLambda環境変数 `REGISTER_PASSWORD` と照合
2. パスワードが一致した場合、`PutItemCommand`でDynamoDBに登録
3. `id` は `Date.now()` で生成

---

### OPTIONS /events

CORSプリフライトリクエストに対応します。
ブラウザが `POST` リクエストなどを送信する前に、自動で送信する確認用リクエストです。

---

## CORSについて

許可オリジンはCloudFrontドメイン（`https://dr0qneai3nlo3.cloudfront.net`）のみに限定しています。

ただし、**CORSはブラウザからのアクセス制御であり、APIそのものの認証・認可ではありません**。
APIエンドポイントのURLを直接呼び出すこと自体は制限されていないため、本番運用ではAmazon Cognito等による認証・認可が必要です。

---

## DynamoDB設計

テーブル名：`adoption-events`

| フィールド       | 型                 | 説明                     |
| ----------- | ----------------- | ---------------------- |
| id          | Number（パーティションキー） | イベントID。`Date.now()`で生成 |
| name        | String            | イベント名                  |
| prefecture  | String            | 都道府県                   |
| animal      | String            | 犬 / 猫 / 両方             |
| date        | String            | 開催日（YYYY-MM-DD）        |
| location    | String            | 開催場所                   |
| organizer   | String            | 主催団体（任意）               |
| description | String            | イベント詳細（任意）             |
| startTime   | String            | 開始時間（HH:MM）（任意）        |
| endTime     | String            | 終了時間（HH:MM）（任意）        |

v1時点ではデータ件数が少ないため、検索処理でDynamoDB `Scan`を利用しています。

大量データには向かないため、将来的には `prefecture` / `animal` / `date` などの検索条件に応じたGSI設計を検討します。

---

## 工夫した点

### 静的サイトとAPIの分離

フロントエンドはS3 + CloudFrontで配信し、データ取得・登録処理はAPI Gateway + Lambda + DynamoDBで実装しています。

画面表示部分とデータ処理部分を分離することで、静的ファイルの配信とバックエンド処理を独立して管理できる構成にしています。

---

### クエリパラメータによる状態管理

検索条件（都道府県・動物種別・開催日）とイベントIDをURLのクエリパラメータで管理しています。

これにより、検索結果ページから詳細ページに遷移した後も、「検索結果へ戻る」ボタンで元の検索条件を保持した状態に戻れるようにしています。

---

### 1つのLambdaでGET / POST / OPTIONSを処理

v1では構成をシンプルにするため、1つのLambda関数内でHTTPメソッドごとに処理を分岐しています。

* GET：検索・詳細取得
* POST：イベント登録
* OPTIONS：CORSプリフライト対応

ただし、機能が増える場合は、検索用・登録用などにLambda関数を分割することも検討します。

---

### CloudWatch Logsによる基本的な動作確認

Lambdaの実行ロールにCloudWatch Logsへの書き込み権限を付与し、実行ログをCloudWatch Logsで確認できるようにしています。

API呼び出し時のエラー調査では、ブラウザの開発者ツール、API Gatewayのレスポンス、LambdaのCloudWatch Logsを組み合わせて確認します。

---

## セキュリティ上の考慮

### v1時点での対応

* IAMユーザー（`adoption-event-dev`）を作成し、rootユーザーでの操作を最小化
* 登録機能はパスワード認証で保護
* 登録パスワードはコードに直接書かず、Lambda環境変数 `REGISTER_PASSWORD` で管理
* CORSの許可オリジンをCloudFrontドメインのみに限定

### v1時点での未対応・制約

* CORSはブラウザ制御のため、APIエンドポイントへの直接アクセスは制限されていない
* IAMユーザーには開発のため広めの権限を付与しており、最小権限への整理が必要
* 登録機能は簡易パスワード認証であり、本番向けの認証方式ではない
* CloudFront OACによるS3直接公開の制限は未対応

---

## CloudWatch Logsでの確認

Lambdaの実行ログはCloudWatch Logsで確認できます。

エラー発生時は以下の順で確認します。

1. ブラウザの開発者ツール（Console / Networkタブ）でCORSエラーやネットワークエラーを確認
2. API Gatewayのレスポンスステータス（4xx / 5xx）を確認
3. CloudWatch LogsでLambda関数 `getAdoptionEvents` のログストリームを開く
4. `ERROR` や例外メッセージを確認する
5. DynamoDBへのアクセス権限、リクエストパラメータ、Lambda内の処理分岐を確認する

---

## 学んだこと

* CloudFrontとS3は静的ファイル配信を担当し、API処理はブラウザ上のJavaScriptからAPI Gatewayを呼び出す構成になること
* LambdaからDynamoDBにアクセスするには、Lambda実行ロールに適切なIAM権限が必要なこと
* CORSはブラウザからのアクセス制御であり、API自体の認証・認可ではないこと
* DynamoDB Scanは小規模データでは実装しやすいが、大量データではGSI設計が必要になること
* CloudWatch Logsを使ってLambdaの実行結果やエラーを確認できること
* 1つのLambdaで複数メソッドを処理する構成はシンプルだが、機能が増えると責務分離を検討する必要があること

---

## 現在の制約

* 検索処理ではDynamoDB `Scan`を利用しているため、大量データには向いていない
* 登録機能は簡易パスワード認証のため、本番向けの認証方式ではない
* CORSはブラウザ制御であり、APIそのものの認証・認可ではない
* イベントIDは `Date.now()` で生成しているため、将来的にはUUIDやULIDなどへの変更を検討する
* 開発用IAMユーザーには広めの権限を付与しているため、今後は最小権限に整理する必要がある
* 1つのLambda関数でGET / POST / OPTIONSを処理しているため、機能が増えた場合は責務ごとの分割を検討する
* CloudFront OACによるS3直接公開制限は未対応
* イベントの編集・削除機能は未実装

---

## 今後の改善予定

1. AWS構成図の作成
2. API仕様書の作成
3. Runbookの作成
4. AWS Budgetsによるコストアラート設定
5. IAM権限の最小化
6. CloudFront OACによるS3直接公開の制限
7. CloudWatch Alarmの設定
8. Amazon Cognitoを使った管理者認証
9. イベント編集・削除機能
10. GitHub ActionsによるCI/CD整備
