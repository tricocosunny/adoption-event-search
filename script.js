const API_ENDPOINT = "https://ksfe4ve9u6.execute-api.ap-northeast-1.amazonaws.com/events";

async function displayEvents() {
    const eventList = document.getElementById("eventList");

    if (!eventList) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const prefecture = params.get("prefecture");
    const animal = params.get("animal");
    const date = params.get("date");

    const query = new URLSearchParams();
    if (prefecture) query.set("prefecture", prefecture);
    if (animal) query.set("animal", animal);
    if (date) query.set("date", date);

    const response = await fetch(`${API_ENDPOINT}?${query.toString()}`);
    const items = await response.json();

    let html = "";

    for (const event of items) {
        html += `
    <div>
        <h2>${event.name}</h2>
        <p>日時：${event.date}</p>
        <p>場所：${event.location}</p>
        <p>対象：${event.animal}</p>
        <a class="button" href="detail.html?id=${event.id}&prefecture=${prefecture}&animal=${animal}&date=${date}">
            詳細を見る
        </a>
    </div>
`;
    }

    if (items.length === 0) {
        html = "<p>該当する譲渡会はありません。</p>";
    }

    eventList.innerHTML = html;

    const resultCount = document.getElementById("resultCount");
    if (resultCount) {
        resultCount.textContent = `検索結果：${items.length}件`;
    }
}

displayEvents();

function searchEvents() {
    const prefecture = document.getElementById("prefecture").value;
    const animal = document.getElementById("animal").value;
    const date = document.getElementById("date").value;

    const url = `result.html?prefecture=${prefecture}&animal=${animal}&date=${date}`;

    window.location.href = url;
}

function showSearchCondition() {
    const params = new URLSearchParams(window.location.search);

    const prefecture = params.get("prefecture");
    const animal = params.get("animal");
    const date = params.get("date");

    const conditionArea = document.getElementById("searchCondition");

    if (conditionArea) {
        conditionArea.innerHTML = `
            <p>検索条件：</p>
            <p>都道府県：${prefecture}</p>
            <p>動物種別：${animal}</p>
            <p>開催日：${date}</p>
        `;
    }
}

showSearchCondition();

async function displayEventDetail() {
    const eventDetail = document.getElementById("eventDetail");

    if (!eventDetail) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const prefecture = params.get("prefecture");
    const animal = params.get("animal");
    const date = params.get("date");

    // 検索結果へ戻るリンクに検索条件を復元
    const backLink = document.getElementById("backToResult");
    if (backLink) {
        const query = new URLSearchParams();
        if (prefecture) query.set("prefecture", prefecture);
        if (animal) query.set("animal", animal);
        if (date) query.set("date", date);
        backLink.href = `result.html?${query.toString()}`;
    }

    const response = await fetch(`${API_ENDPOINT}?id=${id}`);
    const items = await response.json();
    const event = items[0];

    if (!event) {
        eventDetail.innerHTML = "<p>譲渡会情報が見つかりません。</p>";
        return;
    }

    eventDetail.innerHTML = `
        <h1>${event.name}</h1>

        <h2>開催日時</h2>
        <p>${event.date}${event.startTime ? ' ' + event.startTime : ''}${event.endTime ? '〜' + event.endTime : ''}</p>

        <h2>場所</h2>
        <p>${event.location}</p>

        <h2>対象</h2>
        <p>${event.animal}</p>

        <h2>主催団体</h2>
        <p>${event.organizer || '未設定'}</p>

        <h2>イベント詳細</h2>
        <p>${event.description || '未設定'}</p>
    `;
}

displayEventDetail();

async function registerEvent() {
    const password = document.getElementById("password").value;
    const name = document.getElementById("name").value;
    const prefecture = document.getElementById("prefecture").value;
    const animal = document.getElementById("animal").value;
    const date = document.getElementById("date").value;
    const location = document.getElementById("location").value;
    const organizer = document.getElementById("organizer").value;
    const description = document.getElementById("description").value;
    const startTime = document.getElementById("startTime").value;
    const endTime = document.getElementById("endTime").value;
    const message = document.getElementById("message");

    if (!password || !name || !date || !location) {
        message.textContent = "すべての項目を入力してください。";
        message.style.color = "red";
        return;
    }

    const response = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, name, prefecture, animal, date, startTime, endTime, location, organizer, description })
    });

    const result = await response.json();

    if (response.ok) {
        message.textContent = "登録が完了しました。";
        message.style.color = "green";
        document.getElementById("registerForm").reset();
    } else {
        message.textContent = result.message || "エラーが発生しました。";
        message.style.color = "red";
    }
}
