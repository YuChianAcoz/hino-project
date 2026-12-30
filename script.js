$(document).ready(function () {

  var data = {};

  /* ---------------- 年度及次數設定 ---------------- */

  // 由資料自動判斷最新有效年度
  var latestYear = "";

  // 紀錄最新年度的最新一次
  var latestRound = "";
  // toDo:未來若不只四次可新增
  var roundNames = {
    "1": "一",
    "2": "二",
    "3": "三",
    "4": "四"
  };

  /* ---------------- 安全工具函式 ---------------- */

  function safeHttpUrl(u) {
    try {
      if (!u) return "";
      if (/^(?:\.{0,2}\/|assets\/)/.test(u)) return u;

      var url = new URL(u, location.origin);

      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function safeTel(u) {
    if (!u) return "";
    return /^tel:[0-9+\-*#\s]+$/.test(u) ? u : "";
  }

  function setSafeHref($el, raw) {
    var v = "";

    if (typeof raw === "string" && raw.startsWith("tel:")) {
      v = safeTel(raw);
    } else {
      v = safeHttpUrl(raw);
    }

    if (!v) {
      $el.attr("href", "#")
         .attr("rel", "nofollow noopener noreferrer");
    } else {
      $el.attr("href", v)
         .attr("rel", "noopener noreferrer");
    }
  }

  function appendSafe($parent, $child) {
    if (!$parent || !$child) return;

    var parentEl = $parent[0] || $parent;
    var childEl = $child[0] || $child;

    if (
      parentEl &&
      childEl &&
      parentEl.appendChild &&
      childEl.nodeType === 1
    ) {
      parentEl.appendChild(childEl);
    }
  }

  function divWithText(cls, txt) {
    var $d = $("<div>");

    if (cls) $d.addClass(cls);

    $d.text(typeof txt === "string" ? txt : (txt || ""));

    return $d;
  }

  function isSafeYear(y) {
    return typeof y === "string" && /^\d{4}$/.test(y);
  }

  //【修改】原本 isSafeQuarter 改為 isSafeRound
  // 僅允許正整數，例如 "1"、"2"、"3"
  function isSafeRound(round) {
    return typeof round === "string" &&
      /^[1-9]\d*$/.test(round) &&
      Number.isSafeInteger(Number(round));
  }

  //【新增】確認是否為有效的人員資料
  // 避免 null、空物件或空白姓名造成畫面異常
  function isValidPerson(person) {
    return person &&
      typeof person.name === "string" &&
      person.name.trim().length > 0;
  }

  /* ---------------- 資料處理 ---------------- */

  // 取得指定年度所有有效的活動次數
  function getValidRounds(year) {

    // 驗證年度
    if (!isSafeYear(year) || !data[year]) {
      return [];
    }

    return Object.keys(data[year])
      .filter(function (round) {

        // 必須符合以下條件
        // 1. 次數為正整數
        // 2. 人員資料為陣列
        // 3. 至少有一筆有效人員資料
        return isSafeRound(round) &&
          Array.isArray(data[year][round]) &&
          data[year][round].some(isValidPerson);

      })
      .sort(function (a, b) {

        // 依照次數由小到大排序
        // 避免出現 1、10、2、3 的排序問題
        return Number(a) - Number(b);

      });
  }

  // 取得所有有效年度
  function getValidYears() {

    return Object.keys(data)
      .filter(function (year) {

        // 排除沒有任何有效人員資料的年度
        return isSafeYear(year) &&
          getValidRounds(year).length > 0;

      })
      .sort(function (a, b) {

        // 年度由新到舊排序
        return Number(b) - Number(a);

      });
  }

  /* ---------------- 讀取 JSON ---------------- */
  $.getJSON("data.json", function (json) {

    data = (json && json["微笑大使"]) || {};

    // 取得所有有效年度
    var validYears = getValidYears();

    // 沒有資料時的處理
    if (validYears.length === 0) {

      $("#seasonSelector").empty();

      var $empty = $("<div>")
        .addClass("empty")
        .text("目前沒有資料");

      appendSafe($("#ambassadorGrid").empty(), $empty);

      return;
    }
    
    // 例如系統時間為 2027 年但 JSON 只有 2026 年及 2025 年 則 latestYear = "2026"
    latestYear = validYears[0];
    var validRounds = getValidRounds(latestYear);
    latestRound = validRounds[validRounds.length - 1];

    populateYearSelector();
    populateRoundSelector(latestYear, latestRound);

    $("#current").on("click", function (e) {

      e.preventDefault();

      populateRoundSelector(latestYear, latestRound);

    });

  }).fail(function () {
    $("#seasonSelector").empty();

    var $error = $("<div>")
      .addClass("empty")
      .text("資料載入失敗，請稍後再試。");

    appendSafe($("#ambassadorGrid").empty(), $error);

  });

  /* ---------------- UI 行為 ---------------- */

  function populateYearSelector() {

    var $menu = $("#customSelectorMenu").empty();

    var years = getValidYears();

    years.forEach(function (year) {
      // 依照系統實際年度判斷歷屆得獎者
     if (year === new Date().getFullYear().toString()) return;

      var safeYear = isSafeYear(year) ? year : null;

      if (!safeYear) return;

      var $li = $("<li>");

      $li.text(safeYear + " 微笑大使");

      $li.on("click", function () {
        var firstRound = getValidRounds(safeYear)[0];
        populateRoundSelector(safeYear, firstRound);

        $menu.hide();
      });

      appendSafe($menu, $li);

    });

    // 保留原本服務英雄功能
    var $hero = $("<li>")
      .text("服務英雄")
      .on("click", function () {

        var w = window.open(
          "https://www.hino.com.tw/hinohero",
          "_blank",
          "noopener,noreferrer"
        );

        if (w) w.opener = null;

        $menu.hide();

      });

    appendSafe($menu, $hero);
  }


  $("#customSelectorBtn").on("click", function (e) {

    e.stopPropagation();

    $("#customSelectorMenu").toggle();

  });

  $(document).on("click", function () {

    $("#customSelectorMenu").hide();

  });

  /* ---------------- 活動次數下拉選單 ---------------- */

  function populateRoundSelector(year, preselectRound) {

    var $roundSelector = $("#seasonSelector").empty();

    var selectEl = $roundSelector[0];

    var safeYear = isSafeYear(year) ? year : "";


    var validRounds = getValidRounds(safeYear);

    if (validRounds.length === 0) {

      updateContent(safeYear, null);

      return;
    }

    var selectedRound = validRounds.includes(preselectRound)
      ? preselectRound
      : validRounds[validRounds.length - 1];

    validRounds.forEach(function (round) {

      if (!isSafeRound(round)) return;

      var opt = document.createElement("option");

      opt.value = round;

      var roundText = roundNames[round] || round;

      var label = safeYear + "年第" +
        roundText + "次微笑大使";

      opt.textContent = label;

      if (round === selectedRound) {
        opt.selected = true;
      }

      if (typeof selectEl.add === "function") {
        selectEl.add(opt);
      } else {
        selectEl.appendChild(opt);
      }

    });

    $roundSelector.val(selectedRound);

    updateContent(safeYear, selectedRound);


    $roundSelector
      .off("change.smile")
      .on("change.smile", function () {

        var v = $(this).val();

        if (isSafeRound(v) && validRounds.includes(v)) {

          updateContent(safeYear, v);

        }

      });
  }

  /* ---------------- 更新微笑大使畫面 ---------------- */

  function updateContent(year, round) {

    var $breadcrumb = $("#breadcrumb").empty();

    var $grid = $("#ambassadorGrid").empty();

    $breadcrumb[0].appendChild(
      document.createTextNode("微笑大使 › ")
    );

    var $hl = $("<span>").addClass("highlight");
    if (year === latestYear) {

      $hl.text("當年度得獎者");

    } else {

      var safeYear = isSafeYear(year) ? year : "";

      $hl.text("歷屆得獎者 › " + safeYear);

    }

    appendSafe($breadcrumb, $hl);

    var rendered = 0;

    var list = (
      isSafeYear(year) &&
      isSafeRound(round) &&
      data[year] &&
      Array.isArray(data[year][round])
    ) ? data[year][round] : [];

    list.forEach(function (person) {

      if (!isValidPerson(person)) return;

      var $card = $("<div>").addClass("card");

      var $img = $("<img>");

      var photo = safeHttpUrl(person.photo);

      if (photo) {
        $img.attr("src", photo);
      }

      $img.attr(
        "alt",
        typeof person.name === "string" ? person.name : ""
      );

      appendSafe($card, $img);

      var $infoRow = $("<div>").addClass("info-row");

      var $name = divWithText(
        "name",
        typeof person.name === "string" ? person.name : ""
      );

      var $dept = divWithText(
        "dept",
        typeof person.dept === "string" ? person.dept : ""
      );

      appendSafe($infoRow, $name);

      appendSafe($infoRow, $dept);

      appendSafe($card, $infoRow);

      $card.on("click", function () {

        openModal(person);

      });

      appendSafe($grid, $card);

      rendered++;

    });

    // 沒有資料時顯示提示
    if (rendered === 0) {

      var $empty = $("<div>")
        .addClass("empty")
        .text("目前沒有資料");

      appendSafe($grid, $empty);

    }
  }

  /* ---------------- 人員詳細資訊 Modal ---------------- */

  function openModal(person) {

    var photo = safeHttpUrl(person.photo);

    if (photo) {
      $("#modal-photo").attr("src", photo);
    } else {
      $("#modal-photo").removeAttr("src");
    }

    $("#modal-intro").text(
      person.intro || "尚無介紹"
    );

    $("#modal-promise").text(
      person.promise || "尚無介紹"
    );

    $("#modal-recommend").text(
      person.recommend || "尚無介紹"
    );

    $("#modal-intro-name").text(
      person.name || ""
    );

    $("#modal-intro-dept").text(
      person.dept || ""
    );

    setSafeHref($("#modal-line"), person.line || "#");
    setSafeHref($("#modal-fb"), person.fb || "#");
    setSafeHref($("#modal-phone"), person.phone || "#");

    $("#modal").removeClass("hidden");
  }

  window.closeModal = function () {

    $("#modal").addClass("hidden");

  };

});
