// Coolapk ad removal for Surge.
// Original sponsorCard rule verified with the 2026-12-22 HAR.
// Additional endpoint coverage and ad identifiers informed by Yi-r8/Surge
// (Kuan.sgmodule, 2026-11-19-v8) and its credited upstream projects.
// Additional rules require device-level regression testing.
(function () {
    var result = {};
    var changes = 0;
    function record(value) {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }
    function knownId(item, ids) {
        return record(item) && ids.indexOf(String(item.entityId)) !== -1;
    }
    function confirmedSponsor(item) {
        return record(item) && item.entityType === "card" &&
            item.entityTemplate === "sponsorCard";
    }
    function sponsor(item) {
        return confirmedSponsor(item) ||
            (record(item) && item.entityTemplate === "sponsorCard");
    }
    function filter(parent, key, reject, edit) {
        if (!record(parent) || !Array.isArray(parent[key])) return;
        var list = parent[key];
        var filtered = list.filter(function (item) { return !reject(item); });
        changes += list.length - filtered.length;
        if (edit) filtered.forEach(function (item) {
            if (record(item)) edit(item);
        });
        if (filtered.length !== list.length) parent[key] = filtered;
    }
    function matchesTitle(item, title) {
        return record(item) && item.title === title;
    }
    function textLink(item) {
        return record(item) && item.entityType === "textLink";
    }
    function noId(item) {
        return !record(item) || item.id == null;
    }
    function adReply(item) {
        return noId(item) || item.entityType === "card";
    }

    try {
        if ($response.status === 200 && typeof $response.body === "string" && $response.body) {
            var payload = JSON.parse($response.body);
            var match = /^https:\/\/api\.coolapk\.com\/v6\/(main\/init|main\/indexV8|page\/dataList|account\/loadConfig|feed\/detail|feed\/replyList)(?:\?([^#]*))?(?:#.*)?$/.exec($request.url);
            if (record(payload) && match) {
                var route = match[1];
                if (route === "main/init") {
                    if (Array.isArray(payload.data)) {
                        payload.data.forEach(function (item) {
                            if (!record(item) || !record(item.extraDataArr)) return;
                            Object.keys(item.extraDataArr).forEach(function (key) {
                                if (/^(?:--SplashAd|SplashAd|Ad\.)/.test(key)) {
                                    delete item.extraDataArr[key];
                                    changes++;
                                }
                            });
                        });
                    }
                    filter(payload, "data", function (item) {
                        return knownId(item, ["944","945","24455","36839","1635"]) ||
                            matchesTitle(item, "关注");
                    }, function (item) {
                        filter(item, "entities", function (child) {
                            return knownId(child, ["1635","2261","1633","413","417","1754","1966","2274","1170","1175","1190","2258"]) ||
                                matchesTitle(child, "关注");
                        });
                    });
                } else if (route === "main/indexV8") {
                    filter(payload, "data", function (item) {
                        return sponsor(item) || knownId(item, ["32557","29349","28621"]) ||
                            (record(item) && typeof item.title === "string" && /值得买|红包/.test(item.title));
                    });
                } else if (route === "page/dataList") {
                    filter(payload, "data", function (item) {
                        // Keep original confirmed sponsorCard match; also cover upstream ads.
                        return sponsor(item) ||
                            matchesTitle(item, "话题热议") ||
                            knownId(item, ["36104","24309","12889","21063","35730","35846","28374","28375","27332","20090","28773","29343","21106"]);
                    }, function (item) {
                        filter(item, "entities", function (child) {
                            return sponsor(child) || matchesTitle(child, "睡个好觉需要什么？");
                        });
                    });
                } else if (route === "account/loadConfig" &&
                    /(?:^|&)key=my_page_card_config(?:&|$)/.test(match[2] || "")) {
                    filter(payload, "data", function (item) {
                        return textLink(item) || knownId(item, ["1001","1003","1004","1005"]);
                    }, function (item) {
                        filter(item, "entities", textLink);
                    });
                } else if (route === "feed/detail" && record(payload.data)) {
                    ["include_goods", "include_goods_ids", "detailSponsorCard"].forEach(function (key) {
                        // These dedicated slots may be arrays or other non-null values.
                        if (Object.prototype.hasOwnProperty.call(payload.data, key) &&
                            (!Array.isArray(payload.data[key]) || payload.data[key].length)) {
                            payload.data[key] = [];
                            changes++;
                        }
                    });
                    filter(payload.data, "hotReplyRows", noId);
                    filter(payload.data, "topReplyRows", noId);
                } else if (route === "feed/replyList") {
                    filter(payload, "data", adReply, function (item) {
                        filter(item, "replyRows", adReply);
                    });
                }
                if (changes > 0) {
                    result.body = JSON.stringify(payload);
                    console.log("[Coolapk] " + route + ": removed/cleared " + changes + " item(s)");
                }
            }
        }
    } catch (error) {
        result = {};
        console.log("[Coolapk] Response unchanged: " + error.name);
    }
    $done(result);
})();
