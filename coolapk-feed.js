// Coolapk feed ads: filter only the confirmed sponsorCard template.
// Verified endpoint: /v6/page/dataList (2026-12-22 HAR).
(function () {
    var result = {};
    try {
        if ($response.status === 200 && typeof $response.body === "string" && $response.body) {
            var payload = JSON.parse($response.body);
            if (payload && Array.isArray(payload.data)) {
                var original = payload.data;
                var filtered = original.filter(function (item) {
                    return !(item && item.entityType === "card" &&
                        item.entityTemplate === "sponsorCard");
                });
                var removed = original.length - filtered.length;
                if (removed > 0) {
                    payload.data = filtered;
                    result.body = JSON.stringify(payload);
                    console.log("[Coolapk] Removed " + removed + " sponsorCard(s)");
                }
            }
        }
    } catch (error) {
        console.log("[Coolapk] Response unchanged: " + error.name);
    }
    $done(result);
})();
