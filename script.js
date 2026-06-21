const events = [
    {
        id: 1,
        name: "東京わんにゃん譲渡会",
        prefecture: "東京都",
        animal: "両方",
        date: "2026-07-01",
        location: "豊洲公園"
    },
    {
        id: 2,
        name: "保護犬譲渡会 in 世田谷",
        prefecture: "東京都",
        animal: "犬",
        date: "2026-07-10",
        location: "世田谷区民会館"
    },
    {
        id: 3,
        name: "横浜ねこ譲渡会",
        prefecture: "神奈川県",
        animal: "猫",
        date: "2026-07-05",
        location: "横浜市民ホール"
    },
    {
        id: 4,
        name: "大阪保護犬譲渡会",
        prefecture: "大阪府",
        animal: "犬",
        date: "2026-07-12",
        location: "大阪城公園"
    },
    {
        id: 5,
        name: "千葉わんにゃんフェア",
        prefecture: "千葉県",
        animal: "両方",
        date: "2026-07-20",
        location: "幕張メッセ"
    }
];

function displayEvents() {
    const eventList = document.getElementById("eventList");

    if (!eventList) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const prefecture = params.get("prefecture");
    const animal = params.get("animal");

    const filteredEvents = events.filter(event => {
        const matchPrefecture = event.prefecture === prefecture;
        const matchAnimal = animal === "両方" || event.animal === animal || event.animal === "両方";

        return matchPrefecture && matchAnimal;
    });

    let html = "";

    for (const event of filteredEvents) {
        html += `
    <div>
        <h2>${event.name}</h2>
        <p>日時：${event.date}</p>
        <p>場所：${event.location}</p>
        <p>対象：${event.animal}</p>
        <a class="button" href="detail.html?id=${event.id}">
            詳細を見る
        </a>
    </div>
`;
    }

    if (filteredEvents.length === 0) {
        html = "<p>該当する譲渡会はありません。</p>";
    }

    eventList.innerHTML = html;

    const resultCount = document.getElementById("resultCount");

if (resultCount) {
    resultCount.textContent = `検索結果：${filteredEvents.length}件`;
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

function displayEventDetail() {
    const eventDetail = document.getElementById("eventDetail");

    if (!eventDetail) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get("id"));

    const event = events.find(event => event.id === id);

    if (!event) {
        eventDetail.innerHTML = "<p>譲渡会情報が見つかりません。</p>";
        return;
    }

    eventDetail.innerHTML = `
        <h1>${event.name}</h1>

        <h2>開催日時</h2>
        <p>${event.date} 10:00〜16:00</p>

        <h2>場所</h2>
        <p>${event.location}</p>

        <h2>対象</h2>
        <p>${event.animal}</p>

        <h2>主催団体</h2>
        <p>〇〇保護団体</p>

        <h2>イベント詳細</h2>
        <p>保護犬・保護猫との面会会です。譲渡希望者向け相談会も実施します。</p>
    `;
}

displayEventDetail();